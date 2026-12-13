// Cifras de los tableros (lienzo: Control del gasto y Tablero ciudadano), calculadas con lo que ya dio el motor.
// Es presentación: no hay reglas nuevas aquí.
import type { Rol } from "@/lib/reglas";
import type { Calculo, EstadoDemo, FacturaDemo } from "./eventos";
import { nombreProveedor, parametros } from "./datos";
import { NOMBRES_ALERTA_FACTURA, venceViaUrgente, type AlertaFactura } from "@/lib/reglas";

const PAGADA = new Set(["Pagada", "Pagada con observación"]);
export const esPagada = (f: FacturaDemo) => PAGADA.has(f.flujo.estado);

const SIN_DECIDIR = new Set(["En revisión", "Retenida"]);

/**
 * Valor de lo recibido en terreno (cantidad recibida × precio unitario).
 * No cuenta una factura rechazada ni una repetida que nadie ha liberado: esa entrega ya está en la factura original.
 */
export const entregado = (f: FacturaDemo) => {
  if (!f.recibido || f.flujo.estado === "Rechazada") return 0;
  if (f.evaluacion.alertas.repetida && SIN_DECIDIR.has(f.flujo.estado)) return 0;
  return (f.cantidadRecibida ?? f.cantidad) * f.precioUnitario;
};

export function cifras(d: Calculo) {
  const disponible = d.cuadre.total.tope;
  const comprometido = d.cuadre.total.comprometido;
  const conActa = d.facturas.reduce((s, f) => s + entregado(f), 0);
  const girado = d.facturas.filter(esPagada).reduce((s, f) => s + f.evaluacion.valor, 0);
  return { disponible, comprometido, conActa, girado };
}

export interface BarraRubro {
  nombre: string;
  tope: number;
  comprometido: number;
  girado: number;
  conActaPorPagar: number;
  sinEntregar: number;
  /** Lo comprometido o entregado pasa del tope. */
  sobreTope: boolean;
  estado: string;
}

export function barrasRubro(d: Calculo): BarraRubro[] {
  return d.cuadre.filas.map((r) => {
    const fr = d.facturas.filter((f) => f.rubro === r.nombre);
    const girado = fr.filter(esPagada).reduce((s, f) => s + f.evaluacion.valor, 0);
    const acta = fr.reduce((s, f) => s + entregado(f), 0);
    const conActaPorPagar = Math.max(0, acta - girado);
    const sinEntregar = Math.max(0, r.comprometido - girado - conActaPorPagar);
    return {
      nombre: r.nombre, tope: r.tope, comprometido: r.comprometido, girado, conActaPorPagar, sinEntregar,
      sobreTope: r.comprometido > r.tope || girado + conActaPorPagar > r.tope, estado: r.estado,
    };
  });
}

/** La alerta que más pesa en una factura, con su nombre corto. */
export function alertaPrincipal(f: FacturaDemo): string {
  const p = f.evaluacion.puntos as Partial<Record<AlertaFactura, number>>;
  const top = (Object.keys(p) as AlertaFactura[]).filter((k) => (p[k] ?? 0) > 0).sort((a, b) => (p[b] ?? 0) - (p[a] ?? 0))[0];
  return top ? NOMBRES_ALERTA_FACTURA[top] : "Sin alertas";
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export interface FilaPendiente {
  clave: string;
  orden: number;
  /** Palabra del semáforo o del estado: siempre visible. */
  nivel: string;
  puntaje?: number;
  titulo: string;
  detalle: string;
  valor: number;
  firmas: string;
  plazo: string;
  enlace: string;
  accion: string;
}

/** Horas que faltan hasta `fin`, en texto corto. */
export function faltan(fin: string, ahora: number | null): string {
  if (ahora === null) return "…";
  const ms = Date.parse(fin) - ahora;
  if (ms <= 0) return "Vencido";
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  return h > 0 ? `${h} h ${String(m).padStart(2, "0")}` : `${m} min`;
}

function cuandoCargada(g: EstadoDemo, id: string): string | null {
  return g.decisiones.find((x) => x.objeto === "factura" && x.id === id && x.accion === "cargar")?.cuando ?? null;
}

/** Bandeja de control interno: vía urgente por revisar, retenidas y en revisión, y asignaciones En revisión. Por riesgo. */
export function pendientesControl(d: Calculo, g: EstadoDemo, usuarioId: string | undefined, ahora: number | null = null): FilaPendiente[] {
  const filas: FilaPendiente[] = [];
  for (const f of d.facturas) {
    const v = f.flujo.viaUrgente;
    if (v && !v.resultado) {
      const propia = v.activadaPor === usuarioId;
      filas.push({
        clave: `${f.id}-vu`, orden: 0, nivel: "Vía urgente", titulo: "Vía urgente por revisar",
        detalle: `${f.id} · ${nombreProveedor(f.proveedor)} · «${v.justificacion}»${propia ? " · la activaste tú: la revisa otra persona" : ""}`,
        valor: f.evaluacion.valor, firmas: "1 ahora, 1 después", plazo: faltan(venceViaUrgente(v, parametros), ahora),
        enlace: `/facturas/${f.id}`, accion: propia ? "Ver" : "Revisar",
      });
    }
    if (f.flujo.estado === "Retenida" || f.flujo.estado === "En revisión") {
      const retenida = f.flujo.estado === "Retenida";
      const firma1 = g.liberaciones.some((l) => l.factura === f.id);
      const cargada = cuandoCargada(g, f.id);
      filas.push({
        clave: f.id, orden: (retenida ? 1000 : 3000) - f.evaluacion.puntaje, nivel: f.evaluacion.semaforo, puntaje: f.evaluacion.puntaje,
        titulo: capital(alertaPrincipal(f)),
        detalle: `${f.id} · ${nombreProveedor(f.proveedor)} · ${f.rubro} · ${retenida ? "pago retenido" : "en revisión"}`,
        valor: f.evaluacion.valor, firmas: retenida ? (firma1 ? "1 de 2" : "0 de 2") : "1 firma",
        plazo: cargada ? faltan(new Date(Date.parse(cargada) + parametros.bandeja_horas * 3_600_000).toISOString(), ahora) : "—",
        enlace: `/facturas/${f.id}`, accion: "Abrir expediente",
      });
    }
  }
  for (const a of d.asignaciones) {
    if (a.decisionActual !== "En revisión") continue;
    filas.push({
      clave: a.id, orden: 2000, nivel: "En revisión", titulo: "Asignación a proveedor en rojo",
      detalle: `${a.id} · ${nombreProveedor(a.proveedor)} · ${a.rubro}, ${a.municipio}`,
      valor: a.monto, firmas: "1 firma", plazo: "—", enlace: `/asignaciones/${a.id}`, accion: "Decidir",
    });
  }
  return filas.sort((x, y) => x.orden - y.orden);
}

export function pendientesCoordinadora(d: Calculo): FilaPendiente[] {
  const holgado = [...d.cuadre.filas].filter((r) => r.estado === "Abierto").sort((a, b) => b.saldo - a.saldo)[0];
  const filas: FilaPendiente[] = d.cuadre.filas
    .filter((r) => r.estado !== "Abierto")
    .map((r) => ({
      clave: r.nombre, orden: r.estado === "Abierto" ? 9 : r.comprometido >= r.tope ? 0 : 1, nivel: r.estado,
      titulo: `${r.nombre} al ${r.tope ? Math.round((r.comprometido * 100) / r.tope) : 0} % del tope`,
      detalle: `Comprometido de un tope de COP ${r.tope.toLocaleString("es-CO")} · ${holgado ? `reasignación posible desde ${holgado.nombre} (saldo COP ${holgado.saldo.toLocaleString("es-CO")})` : "sin rubros con saldo"}`,
      valor: r.comprometido, firmas: "1 ahora, 1 después", plazo: "Hoy", enlace: "/presupuesto/repartos", accion: "Reasignar",
    }));
  for (const a of d.asignaciones) {
    if (a.decisionActual !== "En revisión") continue;
    filas.push({
      clave: a.id, orden: 5, nivel: "En revisión", titulo: "Esperando a control interno",
      detalle: `${a.id} · ${nombreProveedor(a.proveedor)} · ${a.rubro} · proveedor en rojo`,
      valor: a.monto, firmas: "La decide control interno", plazo: "—", enlace: `/asignaciones/${a.id}`, accion: "Ver",
    });
  }
  return filas.sort((x, y) => x.orden - y.orden);
}

export function pendientesPagos(d: Calculo, g: EstadoDemo): FilaPendiente[] {
  const filas: FilaPendiente[] = g.liberaciones.map((l) => {
    const f = d.facturas.find((x) => x.id === l.factura)!;
    return {
      clave: `${f.id}-f2`, orden: 0, nivel: f.evaluacion.semaforo, puntaje: f.evaluacion.puntaje, titulo: "Falta tu firma para liberar",
      detalle: `${f.id} · ${nombreProveedor(f.proveedor)} · «${l.justificacion}»`, valor: f.evaluacion.valor, firmas: "1 de 2",
      plazo: "—", enlace: `/facturas/${f.id}`, accion: "Firmar (2 de 2)",
    };
  });
  for (const f of d.facturas) {
    if (f.flujo.estado !== "Para pago") continue;
    filas.push({
      clave: f.id, orden: f.flujo.viaUrgente ? 1 : 2, nivel: "Para pago", titulo: f.flujo.viaUrgente ? "Para pago por vía urgente" : "Lista para pagar",
      detalle: `${f.id} · ${nombreProveedor(f.proveedor)} · ${f.rubro}`, valor: f.evaluacion.valor, firmas: "Tu firma",
      plazo: "—", enlace: `/facturas/${f.id}`, accion: "Registrar pago",
    });
  }
  return filas.sort((x, y) => x.orden - y.orden);
}

export function cuantosPendientes(rol: Rol | undefined, d: Calculo, g: EstadoDemo, usuarioId?: string): number | null {
  if (rol === "control_interno") return pendientesControl(d, g, usuarioId).length;
  if (rol === "coordinadora") return pendientesCoordinadora(d).length;
  if (rol === "pagos") return pendientesPagos(d, g).length;
  return null;
}
