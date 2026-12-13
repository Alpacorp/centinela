// Qué proveedor se puede nombrar en el tablero público (doc 02, «Tablero público»).
// «Una alerta sin revisar no se publica con nombre propio: puede ser un error y dañar a un proveedor honesto.»
// Un proveedor sin alertas (Verde) se nombra. Uno con alertas solo se nombra cuando una persona ya revisó una de sus
// asignaciones (control interno la aprobó o la rechazó) y ninguna sigue En revisión. Mientras tanto sale sin nombre ni NIT:
// la plata se sigue contando en las cifras, pero no se le pone cara a una alerta que nadie ha mirado.
import type { Decision } from "@/lib/reglas";

export const NOMBRE_RESERVADO = "Proveedor con alertas por revisar";

interface Datos {
  proveedores: { id: string; semaforo: string }[];
  asignaciones: { id: string; proveedor: string; decisionActual: string }[];
  decisiones: Pick<Decision, "objeto" | "id" | "accion">[];
}

export function proveedoresNombrables(d: Datos): Set<string> {
  const revisadas = new Set(d.decisiones.filter((x) => x.objeto === "asignacion" && (x.accion === "aprobar" || x.accion === "rechazar")).map((x) => x.id));
  const nombrables = new Set<string>();
  for (const p of d.proveedores) {
    if (p.semaforo === "Verde") { nombrables.add(p.id); continue; }
    const suyas = d.asignaciones.filter((a) => a.proveedor === p.id);
    if (suyas.some((a) => revisadas.has(a.id)) && !suyas.some((a) => a.decisionActual === "En revisión")) nombrables.add(p.id);
  }
  return nombrables;
}
