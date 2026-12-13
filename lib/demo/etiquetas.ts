// Etiquetas de categoría de la interfaz: qué color agrupa cada rubro, cada tipo de registro y cada acción del historial.
// Es presentación. El color solo agrupa: el texto siempre nombra. Los estados no van aquí, van con el semáforo.
import type { Suceso } from "./simulacion";

export type TonoEtiqueta = "azul" | "cielo" | "turquesa" | "marino" | "oliva" | "tierra" | "gris";

const TONO_RUBRO: Record<string, TonoEtiqueta> = {
  "Agua y saneamiento": "turquesa",
  Albergue: "marino",
  "Alimentación": "oliva",
  "Aseo y no alimentarios": "azul",
  Reserva: "gris",
  Salud: "cielo",
  "Transporte y logística": "tierra",
};
export const tonoRubro = (rubro: string): TonoEtiqueta => TONO_RUBRO[rubro] ?? "gris";

/** Tipo de registro: el mismo color en todas las pantallas. */
export const TONO_TIPO = {
  Factura: "azul", "Asignación": "turquesa", Rubro: "marino", "Reasignación": "marino",
  Entrada: "oliva", Salida: "tierra", Emergencia: "gris",
  Obligatorio: "marino", Voluntario: "cielo",
} as const satisfies Record<string, TonoEtiqueta>;
export type TipoRegistro = keyof typeof TONO_TIPO;

/** Tipo de un registro del libro de la simulación. */
export function tipoSuceso(s: Pick<Suceso, "clase" | "monto">): TipoRegistro {
  switch (s.clase) {
    case "sismo": return "Emergencia";
    case "movimiento": return (s.monto ?? 0) < 0 ? "Salida" : "Entrada";
    case "cambio": return "Reasignación";
    case "asignacion": return "Asignación";
    case "factura": return "Factura";
  }
}

/** Tipo de un pendiente, por la pantalla a la que lleva. */
export function tipoPendiente(enlace: string): TipoRegistro {
  if (enlace.startsWith("/facturas")) return "Factura";
  if (enlace.startsWith("/asignaciones")) return "Asignación";
  if (enlace.startsWith("/movimientos")) return "Entrada";
  if (enlace === "/presupuesto/repartos#historial-repartos") return "Reasignación";
  return "Rubro";
}

const ACCION: Record<string, [string, TonoEtiqueta]> = {
  cargar: ["Carga", "gris"],
  asignar: ["Asignación", "turquesa"],
  registrar_entrada: ["Entrada registrada", "oliva"],
  registrar_salida: ["Salida registrada", "tierra"],
  verificar_respaldo: ["Respaldo verificado", "azul"],
  repartir: ["Reparto aplicado", "marino"],
  revisar_reparto: ["Reparto revisado", "azul"],
  confirmar_entrega: ["Entrega confirmada", "oliva"],
  aprobar: ["Aprobación", "azul"],
  rechazar: ["Rechazo", "marino"],
  pedir_soporte: ["Pide soporte", "cielo"],
  "liberar:firma_1": ["Firma 1 de 2", "azul"],
  liberar: ["Liberación · firma 2 de 2", "azul"],
  registrar_pago: ["Pago registrado", "marino"],
  activar_via_urgente: ["Vía urgente activada", "tierra"],
};
/** Nombre legible y color de una acción del historial (que no se puede editar). */
export function etiquetaAccion(accion: string): { texto: string; tono: TonoEtiqueta } {
  if (accion.startsWith("revisar_via_urgente")) return { texto: `Vía urgente revisada${accion.includes(":") ? ` · ${accion.split(":")[1]}` : ""}`, tono: "tierra" };
  const [texto, tono] = ACCION[accion] ?? [accion, "gris"];
  return { texto, tono };
}
