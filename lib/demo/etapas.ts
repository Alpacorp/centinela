// Etapas de una factura, de la carga al pago, y a quién le toca ahora.
// Es presentación: lee el resultado que ya dio el motor (lib/reglas) y el estado del flujo. No decide nada.
import type { FacturaDemo } from "./estado";

export type EstadoEtapa = "hecha" | "actual" | "alerta" | "frenada" | "pendiente";
export interface Etapa { nombre: string; detalle: string; estado: EstadoEtapa; ayuda: string }

export function etapasFactura(f: FacturaDemo, conPrimeraFirma: boolean): Etapa[] {
  const ev = f.evaluacion;
  const est = f.flujo.estado;
  const decidida = est === "Para pago" || est === "Pagada";
  const alertas = Object.values(ev.alertas).filter(Boolean).length;
  return [
    { nombre: "Cargada", detalle: f.fecha, estado: "hecha", ayuda: "El contratista subió la factura a Centinela. Desde aquí queda guardada y no se puede cambiar." },
    { nombre: "DIAN", detalle: ev.alertas.noExisteDian ? "No existe" : "Existe", estado: ev.alertas.noExisteDian ? "frenada" : "hecha",
      ayuda: "Centinela pregunta a la DIAN si la factura electrónica existe, con su código CUFE. Si no existe, se frena." },
    { nombre: "Revisión automática", detalle: alertas === 0 ? "Sin alertas" : `${alertas} ${alertas === 1 ? "alerta" : "alertas"} · ${ev.puntaje} puntos`,
      estado: ev.semaforo === "Rojo" ? "frenada" : ev.semaforo === "Ámbar" ? "alerta" : "hecha",
      ayuda: "Centinela revisa sola la factura: si está repetida, si el precio se pasa de la referencia, si el proveedor tiene alertas, si cuadra con lo asignado. Cada alerta suma puntos; con muchos puntos la factura queda retenida." },
    { nombre: "Entrega", detalle: !f.recibido ? "Sin constancia" : ev.alertas.entregaParcial ? "Parcial" : "Completa", estado: !f.recibido || ev.alertas.entregaParcial ? "alerta" : "hecha",
      ayuda: "El revisor en terreno confirma cuánto llegó de verdad. Sin esa constancia, o si llegó menos, la factura no pasa sola a pago." },
    { nombre: "Decisión", detalle: est === "Rechazada" ? "Rechazada" : decidida ? (ev.puntaje === 0 ? "Pasó sola" : "Liberada") : est === "Retenida" ? (conPrimeraFirma ? "1 de 2 firmas" : "0 de 2 firmas") : "En revisión",
      estado: est === "Rechazada" ? "frenada" : decidida ? "hecha" : "actual",
      ayuda: "Si hubo alertas, una persona decide. Una factura retenida necesita dos firmas de personas distintas: control interno y pagos." },
    { nombre: "Pago", detalle: est === "Pagada" ? "Pagada" : est === "Para pago" ? "Por pagar" : "—", estado: est === "Pagada" ? "hecha" : est === "Para pago" ? "actual" : "pendiente",
      ayuda: "Pagos registra el giro al proveedor. Solo llega aquí lo que pasó la revisión o fue liberado con sus firmas." },
  ];
}

/** Quién tiene que actuar ahora sobre la factura, o null si ya no hay nada que decidir. */
export function leTocaFactura(f: FacturaDemo, conPrimeraFirma: boolean): string | null {
  const est = f.flujo.estado;
  return est === "Retenida" ? (conPrimeraFirma ? "Pagos, con la segunda firma" : "control interno, con la primera firma")
    : est === "En revisión" ? "control interno" : est === "Para pago" ? "Pagos, para registrar el giro" : null;
}

/** La etapa en la que la factura está esperando; si ya no espera nada, la última que cerró (rechazo o pago). */
export function etapaEnCurso(etapas: Etapa[]): { etapa: Etapa; paso: number } {
  let i = etapas.findIndex((e) => e.estado === "actual");
  if (i < 0) i = etapas.findIndex((e) => e.nombre === "Decisión" && e.estado === "frenada");
  if (i < 0) i = etapas.length - 1;
  return { etapa: etapas[i], paso: i + 1 };
}
