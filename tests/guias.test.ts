import { describe, expect, it } from "vitest";
import { GUIAS, RECORRIDO, VISTAS, claveGuia, hacerEnGuia, llaveGuia } from "@/lib/demo/guias";

describe("guía de cada vista", () => {
  it("los detalles usan la guía de su lista y la portada tiene la suya", () => {
    expect(claveGuia("/facturas/F08")).toBe("/facturas/[id]");
    expect(claveGuia("/facturas")).toBe("/facturas");
    expect(claveGuia("/")).toBe("/");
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

describe("guía en pantalla completa", () => {
  it("cada vista del recorrido de cada rol tiene guía, nombre y dibujo", () => {
    for (const [quien, pasos] of Object.entries(RECORRIDO)) {
      expect(pasos.length, quien).toBeGreaterThan(0);
      for (const p of pasos) {
        expect(GUIAS[p], `${quien} ${p}`).toBeDefined();
        expect(VISTAS[p]?.titulo, `${quien} ${p}`).toBeTruthy();
        expect(VISTAS[p]?.ilustracion, `${quien} ${p}`).toBeTruthy();
      }
    }
  });
  it("cada guía tiene su vista, y los detalles abren un ejemplo real", () => {
    for (const k of Object.keys(GUIAS)) {
      expect(VISTAS[k], k).toBeDefined();
      if (k.includes("[id]")) expect(VISTAS[k].ejemplo, k).toMatch(new RegExp("^" + k.replace("[id]", "[A-Z]\\d+") + "$"));
    }
  });
  it("el recorrido de gobierno arranca en lo pendiente de hoy", () => {
    expect(RECORRIDO.coordinadora[0]).toBe("/coordinadora");
    expect(RECORRIDO.control_interno[0]).toBe("/pendientes");
    expect(RECORRIDO.pagos[0]).toBe("/pagos");
    expect(RECORRIDO.sin_rol[0]).toBe("/");
  });
});
