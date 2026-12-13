import type { Parametros } from "./tipos";

const CLAVES: (keyof Parametros)[] = [
  "fecha_emergencia", "umbral_sobreprecio_bp", "dias_recien_creado", "tamano_atipico_bp", "monto_aprobacion",
  "partida_ventana_dias", "partida_justo_bp", "puntaje_rojo", "w_repetida", "w_rojo", "w_partida", "w_supera",
  "w_constancia", "w_sobreprecio_base", "w_sobreprecio_max", "w_sobreprecio_por_punto_milesimas", "alerta_bp",
  "limite_base", "tarde_dias", "factor_tarde_bp", "factor_local_bp", "via_urgente_horas", "bandeja_horas",
  "duplicada_ventana_dias", "w_actividad", "w_parcial", "w_duplicada", "w_no_existe_dian", "puntaje_maximo",
];

/** Valida que estén todos los parámetros. Los valores vienen de la tabla `parametros`, nunca del código. */
export function validarParametros(p: Record<string, unknown>): Parametros {
  const faltan = CLAVES.filter((k) => p[k] === undefined || p[k] === null);
  if (faltan.length) throw new Error(`Faltan parámetros: ${faltan.join(", ")}`);
  return p as unknown as Parametros;
}
