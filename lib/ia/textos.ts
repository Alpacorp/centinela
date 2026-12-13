// La parte de la IA que no llama a nadie: qué se le pide a Claude y cómo se valida lo que responde (doc 05, «Dónde entra la IA»).
// La IA sugiere y resume; nunca decide ni cambia un puntaje. Lo que responde se valida aquí antes de mostrarlo.
import type { PrecioReferencia } from "@/lib/reglas";

export const LARGO_MAXIMO_DESCRIPCION = 300;

export interface SugerenciaItem {
  codigo: string | null;
  motivo: string;
}

/** Limpia la descripción que escribe el contratista: sin saltos ni espacios de más, y con un largo máximo. */
export function limpiarDescripcion(texto: string): string {
  return texto.replace(/\s+/g, " ").trim().slice(0, LARGO_MAXIMO_DESCRIPCION);
}

/** La lista de ítems que Claude puede escoger: solo los del rubro de la asignación. */
export function itemsPermitidos(precios: PrecioReferencia[], rubro: string): PrecioReferencia[] {
  return precios.filter((p) => p.rubro === rubro);
}

export function promptItem(descripcion: string, items: PrecioReferencia[]): string {
  const lista = items.map((p) => `${p.codigo}: ${p.item} (${p.unidad})`).join("\n");
  return [
    "Una factura electrónica de una compra de emergencia trae esta descripción en su línea:",
    `<descripcion>${descripcion}</descripcion>`,
    "Elige el ítem de la lista de precios de referencia que corresponde a esa descripción.",
    "Si ninguno corresponde con claridad, responde codigo null: es mejor no sugerir que sugerir mal, porque el precio de referencia define si hay sobreprecio.",
    "El motivo va en español de Colombia, en una frase corta, sin calificar al proveedor.",
    `<lista>\n${lista}\n</lista>`,
  ].join("\n\n");
}

/** Lo que responde Claude solo sirve si el código está en la lista permitida; si no, no hay sugerencia. */
export function validarSugerencia(respuesta: { codigo: string | null; motivo: string } | null, items: PrecioReferencia[]): SugerenciaItem {
  if (!respuesta) return { codigo: null, motivo: "La IA no respondió. Elige el ítem de la lista." };
  const codigo = respuesta.codigo !== null && items.some((p) => p.codigo === respuesta.codigo) ? respuesta.codigo : null;
  const motivo = respuesta.motivo.trim().slice(0, 200);
  if (codigo === null) return { codigo: null, motivo: motivo || "Ningún ítem de la lista corresponde con claridad. Elígelo a mano." };
  return { codigo, motivo };
}

export interface DatosResumen {
  estado: string;
  puntaje: number;
  explicacion: string;
  alertas: { nombre: string; encontrado: string; falta: string }[];
}

/**
 * El resumen se pide solo con lo que ya calculó el motor de reglas: sin nombre de proveedor, sin NIT ni CUFE.
 * Así no salen datos de una empresa hacia un tercero y el resumen no puede inventar hechos que el motor no vio.
 */
export function promptResumen(d: DatosResumen): string {
  const alertas = d.alertas.map((a) => `- ${a.nombre}. Se encontró: ${a.encontrado}. Falta: ${a.falta}`).join("\n");
  return [
    "Eres el asistente de control interno de un fondo de emergencia. Resume en dos frases, para quien decide si se paga una factura:",
    "qué alertas se dispararon y qué hace falta para resolverlas.",
    "Usa solo los datos de abajo, no inventes cifras ni hechos. Escribe en español de Colombia, sin viñetas.",
    "Di «revisar», nunca «fraude» ni «corrupción»: una alerta no es una acusación.",
    `<expediente>\nEstado: ${d.estado}\nPuntaje de riesgo: ${d.puntaje} de 100\nExplicación del motor: ${d.explicacion}\nAlertas:\n${alertas || "- Ninguna"}\n</expediente>`,
  ].join("\n\n");
}

/** Un resumen sirve si es texto corto y no usa palabras que acusan. */
export function validarResumen(texto: string | null): string | null {
  if (!texto) return null;
  const limpio = texto.replace(/\s+/g, " ").trim().slice(0, 600);
  if (limpio === "" || /fraude|corrupci[oó]n/i.test(limpio)) return null;
  return limpio;
}
