// Puntaje, semáforo y estado inicial de la factura (doc 03, sección 5).
import { redondeoMitadArriba } from "./numeros";
import type { EstadoFactura, Parametros, SemaforoFactura } from "./tipos";

export const ALERTAS_FACTURA = [
  "repetida", "sobreprecio", "proveedorRojo", "superaAsignado", "sinConstancia", "compraPartida",
  "actividadNoCorresponde", "entregaParcial", "duplicadaEntreActores", "noExisteDian",
] as const;
export type AlertaFactura = (typeof ALERTAS_FACTURA)[number];

export const NOMBRES_ALERTA_FACTURA: Record<AlertaFactura, string> = {
  repetida: "Repetida",
  sobreprecio: "Sobreprecio",
  proveedorRojo: "Proveedor en rojo",
  superaAsignado: "Supera lo asignado",
  sinConstancia: "Sin constancia",
  compraPartida: "Compra partida",
  actividadNoCorresponde: "Actividad no corresponde",
  entregaParcial: "Entrega parcial",
  duplicadaEntreActores: "Compra duplicada entre actores",
  noExisteDian: "No existe en la DIAN",
};

/** Puntos por sobreprecio = mínimo(máximo, base + medio punto por punto porcentual sobre la referencia). */
export function puntosSobreprecio(precio: number, referencia: number, par: Parametros): number {
  const extra = redondeoMitadArriba((precio - referencia) * 100 * par.w_sobreprecio_por_punto_milesimas, referencia * 1000);
  return Math.min(par.w_sobreprecio_max, par.w_sobreprecio_base + extra);
}

/** Porcentaje sobre la referencia, redondeado a entero, solo para la explicación. */
export function porcentajeSobreReferencia(precio: number, referencia: number): number {
  return redondeoMitadArriba((precio - referencia) * 100, referencia);
}

export function puntosFijos(par: Parametros): Record<Exclude<AlertaFactura, "sobreprecio">, number> {
  return {
    repetida: par.w_repetida,
    proveedorRojo: par.w_rojo,
    superaAsignado: par.w_supera,
    sinConstancia: par.w_constancia,
    compraPartida: par.w_partida,
    actividadNoCorresponde: par.w_actividad,
    entregaParcial: par.w_parcial,
    duplicadaEntreActores: par.w_duplicada,
    noExisteDian: par.w_no_existe_dian,
  };
}

export function semaforoFactura(puntaje: number, par: Parametros): SemaforoFactura {
  if (puntaje === 0) return "Verde";
  return puntaje >= par.puntaje_rojo ? "Rojo" : "Ámbar";
}

export function estadoInicial(s: SemaforoFactura): EstadoFactura {
  return s === "Verde" ? "Para pago" : s === "Ámbar" ? "En revisión" : "Retenida";
}

