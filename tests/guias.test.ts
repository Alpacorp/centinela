import { describe, expect, it } from "vitest";
import { CON_GUIA, GUIAS, VISTAS, claveGuia, guiaDeRuta, hacerEnGuia, llaveGuia } from "@/lib/demo/guias";

describe("guía de cada vista", () => {
  it("los detalles usan la guía de su lista y la portada tiene la suya", () => {
    expect(claveGuia("/facturas/F08")).toBe("/facturas/[id]");
    expect(claveGuia("/facturas")).toBe("/facturas");
    expect(claveGuia("/")).toBe("/");
    expect(claveGuia("/no-existe")).toBeNull();
    expect(claveGuia("/presupuesto/repartos")).toBe("/presupuesto/repartos");
    expect(claveGuia("/revisor/historial")).toBe("/revisor/historial");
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

describe("guía en pantalla completa", () => {
  it("cada guía tiene su vista con nombre y dibujo, y los detalles abren un ejemplo real", () => {
    for (const k of Object.keys(GUIAS)) {
      expect(VISTAS[k]?.titulo, k).toBeTruthy();
      expect(VISTAS[k]?.ilustracion, k).toBeTruthy();
      if (k.includes("[id]")) expect(VISTAS[k].ejemplo, k).toMatch(new RegExp("^" + k.replace("[id]", "[A-Z]\\d+") + "$"));
    }
  });
});

describe("qué vistas llevan guía", () => {
  it("solo las que piden operaciones a mano o cuestan explicar", () => {
    expect(guiaDeRuta("/facturas/F08")).toBe("/facturas/[id]");
    expect(guiaDeRuta("/presupuesto/repartos")).toBe("/presupuesto/repartos");
    expect(guiaDeRuta("/inscripcion")).toBe("/inscripcion");
    for (const r of ["/", "/control", "/presupuesto", "/publico", "/mapa", "/facturas", "/revisor/historial", "/simulacion", "/no-existe"]) expect(guiaDeRuta(r), r).toBeNull();
    for (const k of CON_GUIA) expect(GUIAS[k], k).toBeTruthy();
  });
});
