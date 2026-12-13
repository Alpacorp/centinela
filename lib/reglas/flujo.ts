// Estados, vía urgente y separación de funciones (doc 03, secciones 6 y 7).
// Cada acción devuelve el objeto nuevo y la decisión que se inserta en `decisiones`; nada se borra.
import { pesos } from "./numeros";
import type { Parametros } from "./tipos";

export type Rol = "coordinadora" | "operador" | "contratista" | "revisor" | "control_interno" | "pagos" | "publico";

export interface Usuario {
  id: string;
  rol: Rol;
}

export type EstadoFlujo = "Cargada" | "En revisión" | "Retenida" | "Para pago" | "Pagada" | "Pagada con observación" | "Rechazada";

export interface ViaUrgente {
  activadaPor: string;
  justificacion: string;
  activadaEn: string;
  revisadaPor: string | null;
  revisadaEn: string | null;
  resultado: "confirmada" | "rechazada" | null;
  nota: string | null;
}

export interface FacturaFlujo {
  id: string;
  estado: EstadoFlujo;
  /** El semáforo no cambia con la vía urgente: la urgencia no borra la alerta. */
  semaforo: "Verde" | "Ámbar" | "Rojo";
  cargadaPor: string;
  viaUrgente: ViaUrgente | null;
  recobroPendiente: boolean;
  /** Lo que se giró al registrar el pago. Menos que lo facturado si la entrega fue parcial (nota crédito pendiente). */
  girado?: number;
}

export interface Decision {
  /** "movimiento": entrada o salida del fondo. "reparto": cambio de porcentaje entre rubros. */
  objeto: "factura" | "asignacion" | "movimiento" | "reparto" | "proveedor";
  id: string;
  accion: string;
  nota: string;
  quien: string;
  cuando: string;
}

export type Resultado<T> = { ok: true; valor: T; decision: Decision } | { ok: false; error: string };

const falla = (error: string): { ok: false; error: string } => ({ ok: false, error });

/** Marca que se muestra junto al estado. */
export function marcaViaUrgente(f: FacturaFlujo): string | null {
  if (!f.viaUrgente) return null;
  if (f.viaUrgente.resultado === "confirmada") return "Vía urgente confirmada";
  if (f.viaUrgente.resultado === "rechazada") return "Vía urgente rechazada";
  return "Vía urgente";
}

export function activarViaUrgente(f: FacturaFlujo, u: Usuario, justificacion: string, ahora: string): Resultado<FacturaFlujo> {
  if (u.rol !== "control_interno") return falla("Solo control interno activa la vía urgente.");
  if (u.id === f.cargadaPor) return falla("Separación de funciones: quien cargó la factura no activa su vía urgente.");
  if (f.estado !== "Retenida") return falla("La vía urgente solo aplica a una factura Retenida.");
  if (f.viaUrgente) return falla("Esta factura ya pasó por la vía urgente.");
  if (!justificacion.trim()) return falla("La justificación es obligatoria y se publica.");
  const viaUrgente: ViaUrgente = {
    activadaPor: u.id, justificacion: justificacion.trim(), activadaEn: ahora,
    revisadaPor: null, revisadaEn: null, resultado: null, nota: null,
  };
  return {
    ok: true,
    valor: { ...f, estado: "Para pago", viaUrgente },
    decision: { objeto: "factura", id: f.id, accion: "activar_via_urgente", nota: viaUrgente.justificacion, quien: u.id, cuando: ahora },
  };
}

export function revisarViaUrgente(
  f: FacturaFlujo, u: Usuario, resultado: "confirmada" | "rechazada", nota: string, ahora: string,
): Resultado<FacturaFlujo> {
  const v = f.viaUrgente;
  if (!v) return falla("La factura no tiene vía urgente.");
  if (v.resultado) return falla("La vía urgente ya se revisó.");
  if (u.rol !== "control_interno") return falla("Solo control interno revisa la vía urgente.");
  if (u.id === v.activadaPor) return falla("Separación de funciones: quien activó la vía urgente no la revisa.");
  const revisada: ViaUrgente = { ...v, revisadaPor: u.id, revisadaEn: ahora, resultado, nota };
  let nueva: FacturaFlujo = { ...f, viaUrgente: revisada };
  if (resultado === "rechazada") {
    if (f.estado === "Pagada") nueva = { ...nueva, estado: "Pagada con observación", recobroPendiente: true };
    else if (f.estado === "Para pago") nueva = { ...nueva, estado: "Retenida" };
  }
  return {
    ok: true, valor: nueva,
    decision: { objeto: "factura", id: f.id, accion: `revisar_via_urgente:${resultado}`, nota, quien: u.id, cuando: ahora },
  };
}

/** Hora límite para revisar la vía urgente. Vencida, pasa a la siguiente persona de control interno. */
export function venceViaUrgente(v: Pick<ViaUrgente, "activadaEn">, par: Pick<Parametros, "via_urgente_horas">): string {
  return new Date(Date.parse(v.activadaEn) + par.via_urgente_horas * 3_600_000).toISOString();
}

export function viaUrgenteVencida(f: FacturaFlujo, ahora: string, par: Pick<Parametros, "via_urgente_horas">): boolean {
  return !!f.viaUrgente && f.viaUrgente.resultado === null && Date.parse(ahora) > Date.parse(venceViaUrgente(f.viaUrgente, par));
}

/** Control interno decide una factura En revisión: la aprueba con nota o la rechaza. */
export function decidirFacturaEnRevision(f: FacturaFlujo, u: Usuario, accion: "aprobar" | "rechazar", nota: string, ahora: string): Resultado<FacturaFlujo> {
  if (u.rol !== "control_interno") return falla("Solo control interno revisa alertas.");
  if (u.id === f.cargadaPor) return falla("Separación de funciones: quien cargó la factura no la revisa.");
  if (f.estado !== "En revisión") return falla("La factura no está En revisión.");
  if (!nota.trim()) return falla(accion === "aprobar" ? "Aprobar una factura con alertas pide una nota." : "El rechazo pide una nota.");
  return {
    ok: true, valor: { ...f, estado: accion === "aprobar" ? "Para pago" : "Rechazada" },
    decision: { objeto: "factura", id: f.id, accion, nota, quien: u.id, cuando: ahora },
  };
}

/** Control interno rechaza una factura En revisión o Retenida. Una factura rechazada no consume cupo. */
export function rechazarFactura(f: FacturaFlujo, u: Usuario, nota: string, ahora: string): Resultado<FacturaFlujo> {
  if (u.rol !== "control_interno") return falla("Solo control interno rechaza facturas.");
  if (u.id === f.cargadaPor) return falla("Separación de funciones: quien cargó la factura no la revisa.");
  if (f.estado !== "En revisión" && f.estado !== "Retenida") return falla("Solo se rechaza una factura En revisión o Retenida.");
  if (!nota.trim()) return falla("El rechazo pide una nota.");
  return {
    ok: true, valor: { ...f, estado: "Rechazada" },
    decision: { objeto: "factura", id: f.id, accion: "rechazar", nota, quien: u.id, cuando: ahora },
  };
}

/** Pedir soporte o nota crédito: queda registrado y la factura sigue donde estaba. */
export function pedirSoporte(f: FacturaFlujo, u: Usuario, nota: string, ahora: string): Resultado<FacturaFlujo> {
  if (u.rol !== "control_interno") return falla("Solo control interno pide soporte.");
  if (u.id === f.cargadaPor) return falla("Separación de funciones: quien cargó la factura no la revisa.");
  if (f.estado !== "En revisión" && f.estado !== "Retenida") return falla("Solo se pide soporte de una factura En revisión o Retenida.");
  if (!nota.trim()) return falla("Di qué soporte hace falta.");
  return {
    ok: true, valor: f,
    decision: { objeto: "factura", id: f.id, accion: "pedir_soporte", nota, quien: u.id, cuando: ahora },
  };
}

/**
 * Liberar una factura Retenida pide dos firmas: quien revisa (control interno) y quien aprueba pagos.
 * La decisión queda a nombre de quien pone la segunda firma, que es quien la ejecuta; la nota guarda las dos.
 */
export function liberarRetenida(f: FacturaFlujo, revisa: Usuario, paga: Usuario, justificacion: string, ahora: string): Resultado<FacturaFlujo> {
  if (f.estado !== "Retenida") return falla("La factura no está Retenida.");
  if (revisa.rol !== "control_interno") return falla("La primera firma es de control interno.");
  if (paga.rol !== "pagos") return falla("La segunda firma es de quien aprueba pagos.");
  if (revisa.id === paga.id) return falla("Separación de funciones: las dos firmas son de personas distintas.");
  if (revisa.id === f.cargadaPor || paga.id === f.cargadaPor) return falla("Separación de funciones: quien cargó la factura no la libera.");
  if (!justificacion.trim()) return falla("Liberar una factura retenida pide justificación.");
  return {
    ok: true, valor: { ...f, estado: "Para pago" },
    decision: { objeto: "factura", id: f.id, accion: "liberar", nota: `${justificacion} (firmas: ${revisa.id}, ${paga.id})`, quien: paga.id, cuando: ahora },
  };
}

/**
 * Pagos registra el giro. `girado` es lo que sale del fondo (`valorAGirar`): con una entrega parcial es solo lo
 * recibido, y la diferencia con `facturado` queda en la nota como nota crédito pendiente. Nada llegó: no se gira.
 */
export function registrarPago(f: FacturaFlujo, u: Usuario, ahora: string, girado: number, facturado: number): Resultado<FacturaFlujo> {
  if (u.rol !== "pagos") return falla("Solo el ordenador del gasto registra pagos.");
  if (u.id === f.cargadaPor) return falla("Separación de funciones: quien cargó la factura no aprueba su pago.");
  if (f.estado !== "Para pago") return falla("Solo se paga una factura Para pago.");
  if (!Number.isInteger(girado) || !Number.isInteger(facturado) || girado > facturado) return falla("Lo girado no puede pasar de lo facturado.");
  if (girado <= 0) return falla("En terreno no se recibió nada: no hay qué girar. Pide la entrega o la nota crédito, o recházala.");
  const notaCredito = facturado - girado;
  return {
    ok: true, valor: { ...f, estado: "Pagada", girado },
    decision: {
      objeto: "factura", id: f.id, accion: "registrar_pago", quien: u.id, cuando: ahora,
      nota: notaCredito > 0 ? `Girado COP ${pesos(girado)}, solo lo recibido · nota crédito pendiente por COP ${pesos(notaCredito)}` : `Girado COP ${pesos(girado)}`,
    },
  };
}

export interface AsignacionFlujo {
  id: string;
  decision: "Aprobada" | "En revisión" | "Bloqueada" | "Rechazada";
  asignadaPor: string;
}

/** Control interno decide una asignación En revisión. Aprobada conserva el cupo; Rechazada lo libera. */
export function decidirAsignacionEnRevision(a: AsignacionFlujo, u: Usuario, accion: "aprobar" | "rechazar", nota: string, ahora: string): Resultado<AsignacionFlujo> {
  if (u.id === a.asignadaPor) return falla("Separación de funciones: quien asignó no decide la revisión.");
  if (u.rol !== "control_interno") return falla("Solo control interno decide una asignación En revisión.");
  if (a.decision !== "En revisión") return falla("La asignación no está En revisión.");
  return {
    ok: true, valor: { ...a, decision: accion === "aprobar" ? "Aprobada" : "Rechazada" },
    decision: { objeto: "asignacion", id: a.id, accion, nota, quien: u.id, cuando: ahora },
  };
}

/** Solo Aprobadas y En revisión reservan cupo. */
export function reservaCupo(decision: AsignacionFlujo["decision"]): boolean {
  return decision === "Aprobada" || decision === "En revisión";
}
