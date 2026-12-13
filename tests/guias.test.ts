import { describe, expect, it } from "vitest";
import { GUIAS, claveGuia, hacerEnGuia, llaveGuia } from "@/lib/demo/guias";

describe("guía de cada vista", () => {
  it("los detalles usan la guía de su lista y la portada no lleva guía", () => {
    expect(claveGuia("/facturas/F08")).toBe("/facturas/[id]");
    expect(claveGuia("/facturas")).toBe("/facturas");
    expect(claveGuia("/")).toBeNull();
    expect(claveGuia("/no-existe")).toBeNull();
    expect(claveGuia("/presupuesto/repartos")).toBe("/presupuesto/repartos");
  });

  it("cada rol ve lo suyo, y quien no tiene texto propio solo consulta", () => {
    const g = GUIAS["/facturas/[id]"];
    expect(hacerEnGuia(g, "control_interno")).toContain("vía urgente");
    expect(hacerEnGuia(g, "pagos")).toContain("registrar el pago");
    expect(hacerEnGuia(g, "coordinadora")).toContain("sin cambiar nada");
  });

  it("sin rol, la guía invita a entrar con uno salvo donde no hace falta", () => {
    expect(hacerEnGuia(GUIAS["/facturas"], "sin_rol")).toContain("entra con un rol");
    expect(hacerEnGuia(GUIAS["/publico"], "sin_rol")).toContain("sin registrarte");
  });

  it("se recuerda por vista y por rol", () => {
    expect(llaveGuia("/mapa", "pagos")).not.toBe(llaveGuia("/mapa", "revisor"));
    expect(llaveGuia("/mapa", "pagos")).not.toBe(llaveGuia("/facturas", "pagos"));
  });

  it("ninguna guía dice fraude ni corrupción", () => {
    const todo = JSON.stringify(GUIAS).toLowerCase();
    expect(todo).not.toMatch(/fraude|corrupci/);
  });
});
