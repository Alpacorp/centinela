import { esFechaIso } from "./numeros";
import type { Parametros } from "./tipos";

const CLAVES: (keyof Parametros)[] = [
  "fecha_emergencia", "umbral_sobreprecio_bp", "dias_recien_creado", "tamano_atipico_bp", "monto_aprobacion",
  "partida_ventana_dias", "partida_justo_bp", "puntaje_rojo", "w_repetida", "w_rojo", "w_partida", "w_supera",
  "w_constancia", "w_sobreprecio_base", "w_sobreprecio_max", "w_sobreprecio_por_punto_milesimas", "alerta_bp",
  "limite_base", "tarde_dias", "factor_tarde_bp", "factor_local_bp", "via_urgente_horas", "bandeja_horas",
  "duplicada_ventana_dias", "w_actividad", "w_parcial", "w_duplicada", "w_no_existe_dian", "puntaje_maximo",
  "alertas_rojo_proveedor", "partida_min_facturas",
];

/**
 * Valida la tabla `parametros`: están todos, la fecha es AAAA-MM-DD y el resto son enteros exactos no negativos.
 * Un número escrito como texto ("20") se rechaza: sumado a otro, se pegaría en vez de sumarse.
 */
export function validarParametros(p: Record<string, unknown>): Parametros {
  const faltan = CLAVES.filter((k) => p[k] === undefined || p[k] === null);
  if (faltan.length) throw new Error(`Faltan parámetros: ${faltan.join(", ")}`);
  const malos = CLAVES.filter((k) => {
    const v = p[k];
    if (k === "fecha_emergencia") return !esFechaIso(v);
    return typeof v !== "number" || !Number.isSafeInteger(v) || v < 0;
  });
  if (malos.length) throw new Error(`Parámetros inválidos (se esperan enteros no negativos y fecha AAAA-MM-DD): ${malos.join(", ")}`);
  if ((p.puntaje_rojo as number) > (p.puntaje_maximo as number)) throw new Error("Parámetros inválidos: puntaje_rojo no puede pasar de puntaje_maximo");
  if ((p.alertas_rojo_proveedor as number) < 1) throw new Error("Parámetros inválidos: alertas_rojo_proveedor debe ser 1 o más");
  if ((p.partida_min_facturas as number) < 2) throw new Error("Parámetros inválidos: partida_min_facturas debe ser 2 o más (una sola factura no es una compra partida)");
  return p as unknown as Parametros;
}
