// De las respuestas de Croma a lo que piden las reglas del proveedor (doc 03, sección 2).
// Solo datos de la empresa: aquí no se consulta ni se devuelve a ninguna persona natural.
import { alertasProveedor, type AlertasProveedor } from "@/lib/reglas/proveedor";
import { esFechaIso } from "@/lib/reglas/numeros";
import type { Parametros, Proveedor } from "@/lib/reglas/tipos";
import { ENDPOINTS, ErrorCroma, type ClienteCroma, type RespuestaCroma, type TipoErrorCroma } from "./cliente";

// Lo que Centinela lee de cada respuesta (el resto de campos se ignora).
export interface RuesCroma {
  found: boolean;
  entity: null | {
    name: string | null; registration_date: string | null; last_renewed_year: string | null; registration_status: string | null;
    primary_activity: { code: string | null; description: string | null } | null;
  };
  financials?: { year: string | null; ordinary_revenue: number | null }[];
}
export interface PerfilSecopCroma {
  found: boolean;
  as_contractor?: { contracts: number; sanctions: number; first_contract_date: string | null; last_contract_date: string | null };
}
export interface SancionesSecopCroma {
  total: number;
}

export type EstadoFuente = "ok" | "sin_registro" | "no_disponible";
export interface FuenteConsultada {
  fuente: string;
  estado: EstadoFuente;
  asOf: string | null;
  consultadoEn: string | null;
  deCache: boolean;
  /** Por qué no está disponible, en palabras para la pantalla. */
  nota: string | null;
}

export interface VerificacionProveedor {
  nit: string;
  nombre: string | null;
  estadoMatricula: string | null;
  fechaMatricula: string | null;
  ultimoAnoRenovado: number | null;
  ciiu: string | null;
  actividad: string | null;
  ingresos: number | null;
  anoIngresos: number | null;
  contratosPrevios: number | null;
  sanciones: number | null;
  /** true = la regla se dispara, false = no, null = la fuente no dio el dato. */
  alertas: Record<AlertaVerificable, boolean | null>;
  /** Avisos que no suman al semáforo (doc 03: [nueva]). */
  avisos: string[];
  fuentes: FuenteConsultada[];
  creditos: number;
}

export const ALERTAS_VERIFICABLES = ["recienCreado", "sinRenovar", "sinTrayectoria", "sancionado"] as const;
export type AlertaVerificable = (typeof ALERTAS_VERIFICABLES)[number];

/** NIT sin dígito de verificación: de 6 a 15 números. */
export const nitValido = (nit: unknown): nit is string => typeof nit === "string" && /^\d{6,15}$/.test(nit);
/** Los NIT de la demo empiezan por 999 y no existen en ningún registro: no se consultan. */
export const nitFicticio = (nit: string) => nit.startsWith("999");

const entero = (v: unknown): number | null => (typeof v === "number" && Number.isSafeInteger(v) && v >= 0 ? v : null);
const anoDe = (v: unknown): number | null => (typeof v === "string" && /^\d{4}$/.test(v) ? Number(v) : null);

/** Ingresos ordinarios del último año reportado en el RUES. */
export function ingresosRecientes(rues: RuesCroma | null): { ingresos: number | null; ano: number | null } {
  const conAno = (rues?.financials ?? [])
    .map((f) => ({ ano: anoDe(f.year), ingresos: f.ordinary_revenue }))
    .filter((f): f is { ano: number; ingresos: number | null } => f.ano !== null)
    .sort((a, b) => b.ano - a.ano);
  const ultimo = conAno[0];
  if (!ultimo) return { ingresos: null, ano: null };
  return { ingresos: typeof ultimo.ingresos === "number" ? Math.round(ultimo.ingresos) : null, ano: ultimo.ano };
}

export interface Respuestas {
  rues: RuesCroma | null;
  perfil: PerfilSecopCroma | null;
  sanciones: SancionesSecopCroma | null;
}

/** Junta las tres respuestas en los datos que usan las reglas. Lo que una fuente no dio queda en null, no en cero. */
export function normalizarProveedor(nit: string, r: Respuestas, par: Parametros): Omit<VerificacionProveedor, "fuentes" | "creditos"> {
  const e = r.rues?.found ? r.rues.entity : null;
  const fechaMatricula = e && esFechaIso(e.registration_date) ? e.registration_date : null;
  const ultimoAnoRenovado = e ? anoDe(e.last_renewed_year) : null;
  const { ingresos, ano } = ingresosRecientes(r.rues?.found ? r.rues : null);
  const contratosPrevios = r.perfil ? (r.perfil.found ? entero(r.perfil.as_contractor?.contracts) : 0) : null;
  const sancionesPerfil = r.perfil?.found ? entero(r.perfil.as_contractor?.sanctions) : null;
  const sancionesBusqueda = r.sanciones ? entero(r.sanciones.total) : null;
  const sanciones = sancionesPerfil === null && sancionesBusqueda === null ? null : Math.max(sancionesPerfil ?? 0, sancionesBusqueda ?? 0);

  // Las alertas salen de la misma función del motor. A lo que falta se le pone un valor que no dispara nada
  // y luego se marca como «sin dato», para no dar por bueno lo que no se pudo revisar.
  const base: Proveedor = {
    id: nit, nit, fechaMatricula: fechaMatricula ?? "1900-01-01", ultimoAnoRenovado: ultimoAnoRenovado ?? 9999,
    contratosPrevios: contratosPrevios ?? 1, sanciones: sanciones ?? 0, representanteServidor: false, ingresos: ingresos ?? 0,
    ciiu: e?.primary_activity?.code ?? "", rutActivo: true, beneficiariosFinales: true, inscripcion: par.fecha_emergencia, zonaAfectada: false,
  };
  const a: AlertasProveedor = alertasProveedor(base, 0, par);
  const alertas: Record<AlertaVerificable, boolean | null> = {
    recienCreado: fechaMatricula === null ? null : a.recienCreado,
    sinRenovar: ultimoAnoRenovado === null ? null : a.sinRenovar,
    sinTrayectoria: contratosPrevios === null ? null : a.sinTrayectoria,
    sancionado: sanciones === null ? null : a.sancionado,
  };
  const avisos: string[] = [];
  if (e && ingresos === null) avisos.push("Sin datos financieros en el RUES: no se puede comparar el tamaño del contrato. Revisar.");
  if (e?.registration_status && !/activ/i.test(e.registration_status)) avisos.push(`Matrícula en estado «${e.registration_status}». Revisar.`);
  return {
    nit, nombre: e?.name ?? null, estadoMatricula: e?.registration_status ?? null, fechaMatricula, ultimoAnoRenovado,
    ciiu: e?.primary_activity?.code ?? null, actividad: e?.primary_activity?.description ?? null,
    ingresos, anoIngresos: ano, contratosPrevios, sanciones, alertas, avisos,
  };
}

const NOTA: Partial<Record<TipoErrorCroma, string>> = {
  fuente: "La fuente no respondió", red: "Sin conexión con Croma", limite: "Límite de consultas alcanzado",
  tope: "Tope de créditos de la demostración", en_cola: "La consulta no terminó a tiempo", sin_llave: "Croma no está configurado",
  llave: "Llave del servidor rechazada", parametro: "La fuente no aceptó el NIT",
};

/** Consulta RUES, perfil SECOP y sanciones SECOP para un NIT. Si una fuente falla, las otras siguen. */
export async function verificarProveedor(cliente: ClienteCroma, nit: string, par: Parametros, opciones: { refrescar?: boolean } = {}): Promise<VerificacionProveedor> {
  if (!nitValido(nit)) throw new ErrorCroma("parametro");
  let creditos = 0;
  async function pedir<T>(endpoint: "rues" | "perfilSecop" | "sancionesSecop", cuerpo: Record<string, unknown>, hay: (d: T) => boolean): Promise<{ datos: T | null; fuente: FuenteConsultada }> {
    const fuente = ENDPOINTS[endpoint].fuente;
    try {
      const r: RespuestaCroma<T> = await cliente.consultar<T>(endpoint, cuerpo, opciones);
      creditos += r.creditos;
      return { datos: r.datos, fuente: { fuente, estado: hay(r.datos) ? "ok" : "sin_registro", asOf: r.asOf, consultadoEn: r.consultadoEn, deCache: r.deCache, nota: null } };
    } catch (e) {
      if (!(e instanceof ErrorCroma)) throw e;
      // Sin llave o con la llave mala no hay nada que mostrar: se informa arriba, no fuente por fuente.
      if (e.tipo === "sin_llave" || e.tipo === "llave") throw e;
      return { datos: null, fuente: { fuente, estado: "no_disponible", asOf: null, consultadoEn: null, deCache: false, nota: NOTA[e.tipo] ?? "No disponible" } };
    }
  }
  // Las tres a la vez; las fuentes se listan siempre en el mismo orden, responda quien responda primero.
  const [rues, perfil, sanciones] = await Promise.all([
    pedir<RuesCroma>("rues", { document_number: nit }, (d) => d.found),
    pedir<PerfilSecopCroma>("perfilSecop", { document: nit, per_section: 1 }, (d) => d.found),
    pedir<SancionesSecopCroma>("sancionesSecop", { provider_document: nit, per_page: 1 }, () => true),
  ]);
  return {
    ...normalizarProveedor(nit, { rues: rues.datos, perfil: perfil.datos, sanciones: sanciones.datos }, par),
    fuentes: [rues.fuente, perfil.fuente, sanciones.fuente], creditos,
  };
}

/** Créditos que cuesta verificar un NIT que no está en caché. */
export const COSTO_VERIFICACION = ENDPOINTS.rues.creditos + ENDPOINTS.perfilSecop.creditos + ENDPOINTS.sancionesSecop.creditos;
