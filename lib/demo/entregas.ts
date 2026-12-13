// Historial del revisor en terreno: en qué quedó cada entrega confirmada y qué fotos se consultan.
// Es presentación: el estado sale de lo que ya calculó el motor (entrega parcial) y del estado de la factura.
import type { FacturaDemo } from "./estado";

export type EstadoEntrega = "Completa" | "En seguimiento" | "Con novedad";

/**
 * Completa: llegó todo lo esperado.
 * En seguimiento: llegó menos y la factura sigue en revisión o retenida (alguien la está revisando).
 * Con novedad: llegó menos y la factura ya se decidió; la novedad queda en el historial.
 * null: todavía no hay constancia de entrega.
 */
export function estadoEntrega(f: Pick<FacturaDemo, "recibido" | "cantidad" | "cantidadRecibida"> & { evaluacion: { alertas: { entregaParcial?: boolean } }; flujo: { estado: string } }): EstadoEntrega | null {
  if (!f.recibido) return null;
  const falto = Boolean(f.evaluacion.alertas.entregaParcial) || (f.cantidadRecibida ?? f.cantidad) < f.cantidad;
  if (!falto) return "Completa";
  return f.flujo.estado === "En revisión" || f.flujo.estado === "Retenida" ? "En seguimiento" : "Con novedad";
}

/**
 * Lo que el revisor espera antes de contar (doc 03, §3: la asignación puede llevar ítem y cantidad, como la orden de compra).
 * Sale de la orden, no de la factura: si viniera de la factura, el revisor solo confirmaría lo que el proveedor dijo y el
 * conteo no sería independiente. Sin cantidad en la orden, o si el ítem no es el mismo, el conteo va a ciegas (null).
 */
export function cantidadDeLaOrden(
  f: { asignacion?: string; item: string },
  asignaciones: { id: string; item?: string; cantidad?: number }[],
): { asignacion: string; cantidad: number } | null {
  const a = f.asignacion ? asignaciones.find((x) => x.id === f.asignacion) : undefined;
  if (!a || a.cantidad === undefined || a.cantidad <= 0 || a.item !== f.item) return null;
  return { asignacion: a.id, cantidad: a.cantidad };
}

/** Compara el conteo del revisor con lo facturado, una vez que lo escribió. */
export function compararConteo(contado: number, facturado: number): { tipo: "completa" | "falta" | "sobra"; diferencia: number } {
  if (contado < facturado) return { tipo: "falta", diferencia: facturado - contado };
  if (contado > facturado) return { tipo: "sobra", diferencia: contado - facturado };
  return { tipo: "completa", diferencia: 0 };
}

export interface FotoEjemplo { src: string; alt: string; pie: string; ancho: number; alto: number }

// Fotos de ejemplo, de dominio público (créditos en public/evidencias/CREDITOS.md). No son de las entregas de la demo.
const AGUA: FotoEjemplo = { src: "/evidencias/agua-embotellada.jpg", alt: "Estibas de agua embotellada envueltas en plástico dentro de una bodega", pie: "Agua embotellada en estiba", ancho: 900, alto: 654 };
const COBIJAS: FotoEjemplo = { src: "/evidencias/cobijas.jpg", alt: "Paca de cobijas envuelta en plástico sobre una estiba, con su rótulo", pie: "Paca de cobijas con rótulo", ancho: 900, alto: 600 };
const CAJAS: FotoEjemplo = { src: "/evidencias/cajas-en-bodega.jpg", alt: "Cajas de cartón apiladas en estibas dentro de una bodega", pie: "Cajas apiladas en bodega", ancho: 900, alto: 598 };
const BOTIQUIN: FotoEjemplo = { src: "/evidencias/botiquin.jpg", alt: "Caja plástica transparente marcada como botiquín, con vendas y medicamentos", pie: "Botiquín abierto", ancho: 900, alto: 865 };

const POR_RUBRO: Record<string, FotoEjemplo[]> = {
  "Agua y saneamiento": [AGUA, CAJAS],
  Albergue: [COBIJAS, CAJAS],
  "Alimentación": [CAJAS],
  "Aseo y no alimentarios": [CAJAS, COBIJAS],
  Salud: [BOTIQUIN, CAJAS],
  "Transporte y logística": [CAJAS],
};
export const fotosDeEjemplo = (rubro: string): FotoEjemplo[] => POR_RUBRO[rubro] ?? [CAJAS];
