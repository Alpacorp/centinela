import { describe, expect, it } from "vitest";
import { aplicarEvento, calcular, ESTADO_INICIAL, type Evento } from "@/lib/demo/eventos";
import { gastoConSoportes, porcentajeBp, soportesGasto } from "@/lib/demo/resumen";
import { cantidadDeLaOrden, compararConteo } from "@/lib/demo/entregas";

describe("métrica del reto: gasto con sus cuatro soportes", () => {
  const d = calcular(ESTADO_INICIAL);
  const f = (id: string) => d.facturas.find((x) => x.id === id)!;
  it("cada factura dice cuáles de los cuatro soportes tiene", () => {
    // P01 está en verde, con A01 aprobada en Albergue.
    const f02 = soportesGasto(f("F02"), d);
    expect(f02).toMatchObject({ proveedor: true, rubro: true, factura: true });
    // P06 está en rojo y su asignación A06 sigue En revisión: ni proveedor validado ni rubro aprobado.
    const deP06 = d.facturas.find((x) => x.proveedor === "P06")!;
    expect(soportesGasto(deP06, d)).toMatchObject({ proveedor: false, rubro: false });
  });
  it("el porcentaje es lo facturado con los cuatro sobre lo facturado, sin las rechazadas", () => {
    const m = gastoConSoportes(d);
    const vigentes = d.facturas.filter((x) => x.flujo.estado !== "Rechazada");
    expect(m.total).toBe(vigentes.reduce((s, x) => s + x.evaluacion.valor, 0));
    const completas = vigentes.filter((x) => Object.values(soportesGasto(x, d)).every(Boolean));
    expect(m.con).toBe(completas.reduce((s, x) => s + x.evaluacion.valor, 0));
    expect(m.facturas).toBe(completas.length);
    expect(m.de).toBe(vigentes.length);
    expect(m.bp).toBe(Math.floor((m.con * 10_000) / m.total + 0.5));
    expect(m.bp).toBeGreaterThan(0);
    expect(m.bp).toBeLessThan(10_000);
  });
  it("aprobar la asignación del proveedor en rojo le da los soportes de proveedor y rubro", () => {
    const r = aplicarEvento(ESTADO_INICIAL, { cuando: "2026-12-13T15:00:00.000Z", tipo: "decidir_asignacion", id: "A06", quien: "ci-1", accion: "aprobar", nota: "Sanción aclarada" } as Evento);
    if (!r.ok) throw new Error(r.error);
    const d2 = calcular(r.estado);
    const deP06 = d2.facturas.find((x) => x.proveedor === "P06")!;
    expect(soportesGasto(deP06, d2)).toMatchObject({ proveedor: true, rubro: true });
  });
  it("si la factura trae su asignación, cuenta esa y no otra del mismo rubro", () => {
    const base = f("F02");
    expect(soportesGasto({ ...base, asignacion: "A99" }, d).rubro).toBe(false);
    expect(soportesGasto({ ...base, asignacion: "A01" }, d).rubro).toBe(true);
  });
  it("una factura que no existe en la DIAN o sin recibido no completa los cuatro", () => {
    const base = f("F02");
    expect(soportesGasto({ ...base, evaluacion: { ...base.evaluacion, alertas: { ...base.evaluacion.alertas, noExisteDian: true } } }, d).factura).toBe(false);
    expect(soportesGasto({ ...base, recibido: false }, d).recibido).toBe(false);
  });
  it("sin gasto, el porcentaje es cero", () => {
    expect(gastoConSoportes({ ...d, facturas: [] })).toMatchObject({ total: 0, con: 0, bp: 0 });
  });
  it("se escribe con una décima y la mitad hacia arriba", () => {
    expect(porcentajeBp(10_000)).toBe("100,0 %");
    expect(porcentajeBp(1234)).toBe("12,3 %");
    expect(porcentajeBp(1235)).toBe("12,4 %");
    expect(porcentajeBp(0)).toBe("0,0 %");
    expect(porcentajeBp(5)).toBe("0,1 %");
  });
});

describe("conteo a ciegas del revisor", () => {
  const asignaciones = [{ id: "A30", item: "R09", cantidad: 80 }, { id: "A31", item: "R09" }, { id: "A32", item: "R09", cantidad: 0 }];
  it("lo esperado sale de la orden, no de la factura", () => {
    expect(cantidadDeLaOrden({ asignacion: "A30", item: "R09" }, asignaciones)).toEqual({ asignacion: "A30", cantidad: 80 });
  });
  it("sin orden, sin cantidad en la orden o con otro ítem, el conteo va a ciegas", () => {
    expect(cantidadDeLaOrden({ item: "R09" }, asignaciones)).toBeNull();
    expect(cantidadDeLaOrden({ asignacion: "A99", item: "R09" }, asignaciones)).toBeNull();
    expect(cantidadDeLaOrden({ asignacion: "A31", item: "R09" }, asignaciones)).toBeNull();
    expect(cantidadDeLaOrden({ asignacion: "A32", item: "R09" }, asignaciones)).toBeNull();
    expect(cantidadDeLaOrden({ asignacion: "A30", item: "R10" }, asignaciones)).toBeNull();
  });
  it("el conteo se compara con lo facturado después de escribirlo", () => {
    expect(compararConteo(60, 100)).toEqual({ tipo: "falta", diferencia: 40 });
    expect(compararConteo(100, 100)).toEqual({ tipo: "completa", diferencia: 0 });
    expect(compararConteo(105, 100)).toEqual({ tipo: "sobra", diferencia: 5 });
  });
});
