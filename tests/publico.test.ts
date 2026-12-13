import { describe, expect, it } from "vitest";
import { aplicarEvento, calcular, ESTADO_INICIAL, type Evento } from "@/lib/demo/eventos";
import { proveedoresNombrables, NOMBRE_RESERVADO } from "@/lib/demo/publico";

const nombrables = (estado: typeof ESTADO_INICIAL) => {
  const d = calcular(estado);
  return proveedoresNombrables({ proveedores: d.proveedores, asignaciones: d.asignaciones, decisiones: estado.decisiones });
};
const decidir = (id: string, accion: "aprobar" | "rechazar") =>
  ({ cuando: "2026-12-13T15:00:00.000Z", tipo: "decidir_asignacion", id, quien: "ci-1", accion, nota: "Revisado con soporte" }) as Evento;

describe("tablero público: una alerta sin revisar no se publica con nombre propio (doc 02)", () => {
  it("al empezar se nombran solo los proveedores en verde", () => {
    const n = nombrables(ESTADO_INICIAL);
    expect([...n].sort()).toEqual(["P01", "P02", "P04", "P05", "P08", "P10", "P12"]);
    // En rojo con asignación En revisión, y en amarillo sin que nadie haya mirado la alerta: sin nombre.
    for (const id of ["P03", "P06", "P07", "P09", "P11"]) expect(n.has(id)).toBe(false);
  });
  it("cuando control interno aprueba su asignación, el proveedor se nombra", () => {
    const r = aplicarEvento(ESTADO_INICIAL, decidir("A08", "aprobar"));
    if (!r.ok) throw new Error(r.error);
    expect(nombrables(r.estado).has("P07")).toBe(true);
  });
  it("con una asignación revisada y otra todavía En revisión, sigue sin nombre", () => {
    const d = calcular(ESTADO_INICIAL);
    const asignaciones = [...d.asignaciones, { id: "A90", proveedor: "P07", decisionActual: "En revisión" }];
    const n = proveedoresNombrables({ proveedores: d.proveedores, asignaciones, decisiones: [{ objeto: "asignacion", id: "A08", accion: "aprobar" }] });
    expect(n.has("P07")).toBe(false);
  });
  it("solo cuenta una decisión de revisión sobre sus asignaciones, no la de asignar ni la de otro objeto", () => {
    const d = calcular(ESTADO_INICIAL);
    const base = { proveedores: d.proveedores, asignaciones: d.asignaciones };
    expect(proveedoresNombrables({ ...base, decisiones: [{ objeto: "asignacion", id: "A10", accion: "asignar" }] }).has("P09")).toBe(false);
    expect(proveedoresNombrables({ ...base, decisiones: [{ objeto: "factura", id: "A10", accion: "aprobar" }] }).has("P09")).toBe(false);
    expect(proveedoresNombrables({ ...base, decisiones: [{ objeto: "asignacion", id: "A10", accion: "rechazar" }] }).has("P09")).toBe(true);
    expect(proveedoresNombrables({ ...base, decisiones: [{ objeto: "asignacion", id: "A01", accion: "aprobar" }] }).has("P09")).toBe(false);
  });
  it("el nombre reservado no acusa", () => {
    expect(NOMBRE_RESERVADO).toBe("Proveedor con alertas por revisar");
  });
});
