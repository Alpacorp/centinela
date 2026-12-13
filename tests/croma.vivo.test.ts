// Pruebas contra los servicios reales de Croma. Solo corren con la llave en CROMA_API_KEY:
//   CROMA_API_KEY=... npm run test:croma
// Gastan pocos créditos (unos 14 por corrida) y no guardan ni imprimen datos de ninguna empresa.
// Se consulta una entidad pública conocida por su NIT y un NIT ficticio de la demo.
import { describe, expect, it } from "vitest";
import { par } from "./cargar";
import { cacheEnMemoria, crearCliente, ErrorCroma } from "../lib/croma/cliente";
import { verificarProveedor, type RuesCroma, type SancionesSecopCroma } from "../lib/croma/proveedor";

const llave = process.env.CROMA_API_KEY?.trim();
// NIT de una entidad pública con matrícula antigua. No se escribe aquí: el repositorio es público.
const NIT_PUBLICO = process.env.CROMA_NIT_PRUEBA?.trim() ?? "";
const NIT_DEMO = "999100001";
const ISO = /^\d{4}-\d{2}-\d{2}/;

describe.skipIf(!llave || !NIT_PUBLICO)("Croma en vivo", () => {
  const cliente = crearCliente({ llave, cache: cacheEnMemoria(), topeCreditos: 40 });

  it("SECOP sanciones responde con total, fecha del dato y lista", async () => {
    const r = await cliente.consultar<SancionesSecopCroma & { results: unknown[]; total_is_exact: boolean }>("sancionesSecop", { provider_document: NIT_PUBLICO, per_page: 1 });
    expect(r.deCache).toBe(false);
    expect(r.creditos).toBe(1);
    expect(typeof r.datos.total).toBe("number");
    expect(Array.isArray(r.datos.results)).toBe(true);
    expect(r.asOf).toMatch(ISO);
  }, 60_000);

  it("RUES encuentra una empresa real y trae lo que piden las reglas", async () => {
    const r = await cliente.consultar<RuesCroma>("rues", { document_number: NIT_PUBLICO });
    expect(r.datos.found).toBe(true);
    expect(typeof r.datos.entity?.name).toBe("string");
    expect(r.datos.entity?.registration_date).toMatch(ISO);
    expect(r.datos.entity?.last_renewed_year).toMatch(/^\d{4}$/);
    expect(r.datos.entity?.primary_activity?.code).toMatch(/^\d{4}$/);
    expect(Array.isArray(r.datos.financials)).toBe(true);
  }, 90_000);

  it("la misma consulta sale de la caché y no vuelve a gastar", async () => {
    const antes = cliente.gastado();
    const r = await cliente.consultar<RuesCroma>("rues", { document_number: NIT_PUBLICO });
    expect(r.deCache).toBe(true);
    expect(cliente.gastado()).toBe(antes);
  });

  it("un NIT ficticio de la demo no existe en el RUES", async () => {
    const r = await cliente.consultar<RuesCroma>("rues", { document_number: NIT_DEMO });
    expect(r.datos).toMatchObject({ found: false, entity: null });
  }, 90_000);

  it("un parámetro mal formado y una llave inválida se traducen sin gastar", async () => {
    const antes = cliente.gastado();
    await expect(cliente.consultar("perfilSecop", { document: "x" })).rejects.toMatchObject({ tipo: "parametro", estado: 400 });
    const sinPermiso = crearCliente({ llave: "llave-invalida", cache: cacheEnMemoria(), topeCreditos: 5 });
    const e = await sinPermiso.consultar("sancionesSecop", { provider_document: NIT_PUBLICO }).catch((x: unknown) => x);
    expect(e).toBeInstanceOf(ErrorCroma);
    expect(e).toMatchObject({ tipo: "llave", estado: 401 });
    expect(cliente.gastado()).toBe(antes);
  }, 60_000);

  it("la verificación completa junta las fuentes y sigue aunque SECOP no responda", async () => {
    const v = await verificarProveedor(cliente, NIT_PUBLICO, par);
    expect(v.fuentes.map((f) => f.fuente)).toEqual(["RUES", "SECOP", "SECOP, sanciones"]);
    expect(v.fuentes[0]).toMatchObject({ estado: "ok", deCache: true });
    expect(["ok", "sin_registro", "no_disponible"]).toContain(v.fuentes[1].estado);
    // Empresa antigua y renovada: las dos reglas que dependen del RUES no se disparan.
    expect(v.alertas.recienCreado).toBe(false);
    expect(typeof v.alertas.sancionado).toBe("boolean");
    expect(v.nombre).toBeTruthy();
  }, 120_000);
});
