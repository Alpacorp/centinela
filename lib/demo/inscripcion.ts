// Inscripción de un proveedor solo con su NIT (docs/02 y docs/03 §7). Los datos salen de las fuentes oficiales por
// medio de Croma; para probar sin gastar créditos, la demo trae tres empresas ficticias con NIT 999…
import { alertasProveedor, limiteProveedor, semaforoProveedor, NOMBRES_ALERTA_PROVEEDOR, type AlertasProveedor, type Proveedor } from "@/lib/reglas";
import { ENDPOINTS } from "@/lib/croma/cliente";
import type { VerificacionProveedor } from "@/lib/croma/proveedor";
import { HOY_DEMO, parametros } from "./datos";
import type { DatosInscripcion } from "./eventos";

export type ConsultaNit = Omit<DatosInscripcion, "correo">;

/** Empresas ficticias para probar la inscripción: una limpia, una recién creada, una sin renovar y una que no está en el SECOP. */
export const EJEMPLOS_INSCRIPCION: (ConsultaNit & { pista: string })[] = [
  { nit: "999200001", nombre: "Ferretería y Suministros El Roble S.A.S.", pista: "Empresa con trayectoria, de la zona afectada",
    fechaMatricula: "2015-04-22", ultimoAnoRenovado: 2026, contratosPrevios: 12, sanciones: 0, ingresos: 900_000_000, ciiu: "4752",
    representanteServidor: false, rutActivo: true, beneficiariosFinales: true, zonaAfectada: true, origen: "ejemplo", sinDato: [], enSecop: true },
  { nit: "999200002", nombre: "Soluciones Rápidas del Sur S.A.S.", pista: "Creada tres semanas antes del sismo y sin contratos",
    fechaMatricula: "2026-07-20", ultimoAnoRenovado: 2026, contratosPrevios: 0, sanciones: 0, ingresos: 0, ciiu: "4690",
    representanteServidor: false, rutActivo: true, beneficiariosFinales: true, zonaAfectada: false, origen: "ejemplo", sinDato: [], enSecop: true },
  { nit: "999200003", nombre: "Distribuciones La Séptima Ltda.", pista: "Matrícula sin renovar desde 2024",
    fechaMatricula: "2012-09-03", ultimoAnoRenovado: 2024, contratosPrevios: 5, sanciones: 0, ingresos: 400_000_000, ciiu: "4631",
    representanteServidor: false, rutActivo: true, beneficiariosFinales: true, zonaAfectada: true, origen: "ejemplo", sinDato: [], enSecop: true },
  { nit: "999200004", nombre: "Comercializadora Nueva Era S.A.S.", pista: "No está registrada en el SECOP: no se puede inscribir",
    fechaMatricula: "2019-02-11", ultimoAnoRenovado: 2026, contratosPrevios: 0, sanciones: 0, ingresos: 250_000_000, ciiu: "4690",
    representanteServidor: false, rutActivo: true, beneficiariosFinales: true, zonaAfectada: true, origen: "ejemplo", sinDato: [], enSecop: false },
];

/**
 * Convierte la respuesta de las fuentes en los datos de la inscripción. Lo que una fuente no respondió nunca sale
 * en verde: se toma el valor que dispara la alerta y se anota en `sinDato` para que la pantalla lo diga.
 */
export function consultaDesdeFuentes(v: VerificacionProveedor): ConsultaNit | null {
  if (!v.nombre) return null; // sin registro en el RUES no hay a quién inscribir
  const sinDato: string[] = [];
  const perfilSecop = v.fuentes.find((f) => f.fuente === ENDPOINTS.perfilSecop.fuente);
  const o = <T,>(valor: T | null, porDefecto: T, que: string): T => {
    if (valor === null) { sinDato.push(que); return porDefecto; }
    return valor;
  };
  return {
    nit: v.nit, nombre: v.nombre,
    fechaMatricula: o(v.fechaMatricula, HOY_DEMO, "Fecha de matrícula (RUES)"),
    ultimoAnoRenovado: o(v.ultimoAnoRenovado, 0, "Año de renovación (RUES)"),
    contratosPrevios: o(v.contratosPrevios, 0, "Contratos públicos (SECOP)"),
    sanciones: o(v.sanciones, 0, "Sanciones (SECOP)"),
    ingresos: o(v.ingresos, 0, "Ingresos (RUES)"),
    ciiu: v.ciiu ?? "",
    // Estas fuentes todavía no se consultan en línea: quedan como dato pendiente y cuentan como alerta.
    representanteServidor: false, rutActivo: (sinDato.push("RUT y beneficiarios finales (DIAN)"), false), beneficiariosFinales: false,
    zonaAfectada: (sinDato.push("Sede en la zona afectada (RUES)"), false),
    origen: "croma", sinDato,
    // El requisito: tener perfil de proveedor en el SECOP. Si la fuente no respondió, no se da por cumplido.
    enSecop: perfilSecop?.estado === "ok" || (perfilSecop?.estado === "no_disponible" ? (sinDato.push("Registro en el SECOP: la fuente no respondió"), false) : false),
  };
}

const FUENTE: Record<keyof AlertasProveedor, string> = {
  recienCreado: "RUES", sinRenovar: "RUES", sinTrayectoria: "SECOP", sancionado: "SECOP", conflictoInteres: "SIGEP",
  tamanoAtipico: "RUES", sinRutOBeneficiarios: "DIAN",
};

/** Lo que el motor diría de este proveedor si se inscribe hoy: cada regla con su dato, el semáforo y el límite. */
export function evaluarInscripcion(c: ConsultaNit) {
  const p: Proveedor = { ...c, id: "nuevo", inscripcion: HOY_DEMO };
  const alertas = alertasProveedor(p, 0, parametros);
  const cop = (v: number) => `COP ${v.toLocaleString("es-CO")}`;
  const dato: Record<keyof AlertasProveedor, string> = {
    recienCreado: `Matrícula del ${c.fechaMatricula}`,
    sinRenovar: c.ultimoAnoRenovado ? `Renovada en ${c.ultimoAnoRenovado}` : "Sin año de renovación",
    sinTrayectoria: `${c.contratosPrevios} contratos públicos`,
    sancionado: `${c.sanciones} sanciones`,
    conflictoInteres: c.representanteServidor ? "El representante es servidor público" : "El representante no figura como servidor público",
    tamanoAtipico: c.ingresos ? `Ingresos de ${cop(c.ingresos)}: se mide al asignar` : "Sin ingresos reportados: se mide al asignar",
    sinRutOBeneficiarios: c.rutActivo && c.beneficiariosFinales ? "RUT activo y beneficiarios finales reportados" : "RUT o beneficiarios finales sin confirmar",
  };
  const reglas = (Object.keys(alertas) as (keyof AlertasProveedor)[]).map((a) => ({
    clave: a, regla: NOMBRES_ALERTA_PROVEEDOR[a], dato: dato[a], fuente: FUENTE[a], revisar: alertas[a],
  }));
  return { reglas, semaforo: semaforoProveedor(alertas, parametros), limite: limiteProveedor(p, parametros), tarde: p.inscripcion, cumpleRequisito: c.enSecop };
}

/** El estado de una inscripción, con palabra. */
export const estadoInscripcion = (semaforo: string) => (semaforo === "Verde" ? "Inscrito" : "Inscrito · revisar");
