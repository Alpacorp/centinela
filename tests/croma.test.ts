// Cliente de Croma sin red: `fetch` es un doble que responde con la forma real de la API
// (tomada de su OpenAPI y de consultas en vivo) y con datos ficticios. Ningún NIT ni nombre real.
import { describe, expect, it } from "vitest";
import { par } from "./cargar";
import { cacheEnMemoria, claveCache, crearCliente, ENDPOINTS, ErrorCroma } from "../lib/croma/cliente";
import {
  COSTO_VERIFICACION, ingresosRecientes, nitFicticio, nitValido, normalizarProveedor, verificarProveedor,
  type PerfilSecopCroma, type RuesCroma, type SancionesSecopCroma,
} from "../lib/croma/proveedor";

const LLAVE = "llave-de-prueba";
const NIT = "800000001";
const AHORA = new Date("2026-12-12T15:00:00.000Z");

const rues = (o: Partial<NonNullable<RuesCroma["entity"]>> = {}, financials: RuesCroma["financials"] = [{ year: "2025", ordinary_revenue: 900_000_000 }, { year: "2024", ordinary_revenue: 500_000_000 }]): RuesCroma => ({
  found: true,
  entity: {
    name: "Empresa Ficticia de Prueba S.A.S.", registration_date: "2012-05-04", last_renewed_year: "2026", registration_status: "ACTIVA",
    primary_activity: { code: "4690", description: "Comercio al por mayor no especializado" }, ...o,
  },
  financials,
});
const perfil = (contracts = 12, sanctions = 0): PerfilSecopCroma => ({ found: true, as_contractor: { contracts, sanctions, first_contract_date: "2015-01-10", last_contract_date: "2026-03-02" } });
const sanciones = (total = 0): SancionesSecopCroma & { as_of: string } => ({ total, as_of: "2026-12-12T12:30:20.621Z" });

type Respuesta = { estado?: number; cuerpo: unknown };
/** Doble de fetch: responde por ruta y anota cada llamada. */
function red(respuestas: Record<string, Respuesta | Respuesta[]>) {
  const llamadas: { url: string; metodo: string; cuerpo: unknown; autorizacion: string | null }[] = [];
  const pedir = (async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url);
    const h = new Headers(init?.headers);
    llamadas.push({ url: u, metodo: init?.method ?? "GET", cuerpo: init?.body ? JSON.parse(String(init.body)) : null, autorizacion: h.get("Authorization") });
    const ruta = u.replace("https://api.croma.run", "");
    const r = respuestas[ruta];
    if (!r) throw new TypeError("fetch failed");
    const una = Array.isArray(r) ? r[Math.min(llamadas.filter((l) => l.url === u).length - 1, r.length - 1)] : r;
    return new Response(JSON.stringify(una.cuerpo), { status: una.estado ?? 200, headers: { "Content-Type": "application/json" } });
  }) as typeof fetch;
  return { pedir, llamadas };
}
const cliente = (r: ReturnType<typeof red>, o: Partial<Parameters<typeof crearCliente>[0]> = {}) =>
  crearCliente({ llave: LLAVE, cache: cacheEnMemoria(), fetch: r.pedir, topeCreditos: 100, ahora: () => AHORA, esperaColaMs: 0, ...o });

const TODO_BIEN = {
  [ENDPOINTS.rues.ruta]: { cuerpo: { data: rues() } },
  [ENDPOINTS.perfilSecop.ruta]: { cuerpo: { data: perfil() } },
  [ENDPOINTS.sancionesSecop.ruta]: { cuerpo: { data: sanciones() } },
};

describe("cliente de Croma", () => {
  it("llama por POST con la llave en la cabecera y devuelve los datos con su fecha", async () => {
    const r = red(TODO_BIEN);
    const res = await cliente(r).consultar<SancionesSecopCroma>("sancionesSecop", { provider_document: NIT, per_page: 1 });
    expect(res).toEqual({ datos: sanciones(), asOf: "2026-12-12T12:30:20.621Z", consultadoEn: AHORA.toISOString(), deCache: false, creditos: 1 });
    expect(r.llamadas).toEqual([{
      url: "https://api.croma.run/co/secop/sanctions-search/v1", metodo: "POST",
      cuerpo: { provider_document: NIT, per_page: 1 }, autorizacion: `Bearer ${LLAVE}`,
    }]);
  });
  it("la segunda consulta igual sale de la caché: no llama ni gasta", async () => {
    const r = red(TODO_BIEN);
    const c = cliente(r);
    await c.consultar("rues", { document_number: NIT });
    const otra = await c.consultar("rues", { document_number: NIT });
    expect(otra).toMatchObject({ deCache: true, creditos: 0, consultadoEn: AHORA.toISOString() });
    expect(r.llamadas).toHaveLength(1);
    expect(c.gastado()).toBe(10);
    await c.consultar("rues", { document_number: "800000002" });
    expect(r.llamadas).toHaveLength(2);
    expect(c.gastado()).toBe(20);
  });
  it("refrescar es explícito: vuelve a la fuente, pide a Croma no usar su copia y reemplaza la caché", async () => {
    const r = red(TODO_BIEN);
    const c = cliente(r);
    await c.consultar("rues", { document_number: NIT });
    const fresca = await c.consultar("rues", { document_number: NIT }, { refrescar: true });
    expect(fresca).toMatchObject({ deCache: false, creditos: 10 });
    expect(r.llamadas[1].cuerpo).toEqual({ document_number: NIT, cache: false });
    expect(c.gastado()).toBe(20);
    expect((await c.consultar("rues", { document_number: NIT })).deCache).toBe(true);
  });
  it("la clave de caché no depende del orden de los parámetros ni de `cache`", () => {
    expect(claveCache("/x", { b: 1, a: "2" })).toBe('/x?a="2"&b=1');
    expect(claveCache("/x", { a: "2", b: 1, cache: false })).toBe(claveCache("/x", { b: 1, a: "2" }));
    expect(claveCache("/x", { a: "3" })).not.toBe(claveCache("/x", { a: "2" }));
    expect(claveCache("/y", { a: "2" })).not.toBe(claveCache("/x", { a: "2" }));
  });
  it("sin llave no llama a nadie, pero sí sirve lo que ya está en caché", async () => {
    const r = red(TODO_BIEN);
    const cache = cacheEnMemoria();
    await cliente(r, { cache }).consultar("rues", { document_number: NIT });
    const sinLlave = cliente(r, { cache, llave: undefined });
    expect(sinLlave.configurado()).toBe(false);
    expect((await sinLlave.consultar("rues", { document_number: NIT })).deCache).toBe(true);
    await expect(sinLlave.consultar("rues", { document_number: "800000002" })).rejects.toMatchObject({ tipo: "sin_llave" });
    expect(r.llamadas).toHaveLength(1);
  });
  it("no pasa del tope de créditos y lo dice antes de llamar", async () => {
    const r = red(TODO_BIEN);
    const c = cliente(r, { topeCreditos: 11 });
    await c.consultar("rues", { document_number: NIT });
    await c.consultar("perfilSecop", { document: NIT });
    await expect(c.consultar("sancionesSecop", { provider_document: NIT })).rejects.toMatchObject({ tipo: "tope" });
    await expect(c.consultar("rues", { document_number: "800000002" })).rejects.toThrow("tope de créditos");
    expect(r.llamadas).toHaveLength(2);
    expect(c.gastado()).toBe(11);
    expect((await c.consultar("rues", { document_number: NIT })).deCache).toBe(true);
  });
  it("traduce cada error de Croma sin repetir la llave ni el cuerpo", async () => {
    const error = (estado: number, code: string) => ({ estado, cuerpo: { error: { type: "x", code, message: `detalle con ${LLAVE}` } } });
    const casos: [number, string, string][] = [
      [400, "invalid_param", "parametro"], [401, "invalid_api_key", "llave"], [429, "rate_limited", "limite"],
      [502, "secop_upstream", "fuente"], [500, "internal", "fuente"],
    ];
    for (const [estado, code, tipo] of casos) {
      const r = red({ [ENDPOINTS.perfilSecop.ruta]: error(estado, code) });
      const c = cliente(r);
      const e = await c.consultar("perfilSecop", { document: NIT }).catch((x: unknown) => x);
      expect(e).toBeInstanceOf(ErrorCroma);
      expect(e).toMatchObject({ tipo, codigo: code, estado });
      expect((e as Error).message).not.toContain(LLAVE);
      // Lo que no llegó a la fuente (400, 401) no descuenta del tope.
      expect(c.gastado()).toBe(estado === 400 || estado === 401 ? 0 : 1);
      // Un error no se guarda en la caché de respuestas. Si fue de la fuente, se recuerda un rato para no hacer esperar de nuevo.
      await c.consultar("perfilSecop", { document: NIT }).catch(() => null);
      expect(r.llamadas).toHaveLength(tipo === "fuente" ? 1 : 2);
    }
  });
  it("recuerda dos minutos que una fuente no respondió; después, o al refrescar, vuelve a intentar", async () => {
    let reloj = AHORA.getTime();
    const r = red({ [ENDPOINTS.perfilSecop.ruta]: [{ estado: 502, cuerpo: { error: { code: "secop_upstream" } } }, { cuerpo: { data: perfil() } }] });
    const c = cliente(r, { ahora: () => new Date(reloj) });
    await expect(c.consultar("perfilSecop", { document: NIT })).rejects.toMatchObject({ tipo: "fuente" });
    reloj += 119_000;
    await expect(c.consultar("perfilSecop", { document: NIT })).rejects.toMatchObject({ tipo: "fuente", codigo: "secop_upstream" });
    expect(r.llamadas).toHaveLength(1);
    expect(c.gastado()).toBe(1);
    reloj += 2_000;
    expect((await c.consultar<PerfilSecopCroma>("perfilSecop", { document: NIT })).datos.found).toBe(true);
    expect(r.llamadas).toHaveLength(2);
    expect(c.gastado()).toBe(2);
    const otro = red({ [ENDPOINTS.perfilSecop.ruta]: [{ estado: 502, cuerpo: {} }, { cuerpo: { data: perfil() } }] });
    const d = cliente(otro);
    await d.consultar("perfilSecop", { document: NIT }).catch(() => null);
    expect((await d.consultar("perfilSecop", { document: NIT }, { refrescar: true })).deCache).toBe(false);
    expect(otro.llamadas).toHaveLength(2);
  });
  it("si la red falla o la respuesta viene vacía, responde con un error propio", async () => {
    await expect(cliente(red({})).consultar("rues", { document_number: NIT })).rejects.toMatchObject({ tipo: "red" });
    const vacia = red({ [ENDPOINTS.rues.ruta]: { cuerpo: {} } });
    await expect(cliente(vacia).consultar("rues", { document_number: NIT })).rejects.toMatchObject({ tipo: "fuente", codigo: "sin_datos" });
  });
  it("un trabajo en cola se consulta en /jobs/<id> hasta que termina", async () => {
    const r = red({
      [ENDPOINTS.dian.ruta]: { estado: 202, cuerpo: { job: { id: "run_1", status: "pending", status_url: "https://api.croma.run/jobs/run_1" } } },
      "/jobs/run_1": [{ cuerpo: { job: { id: "run_1", status: "pending" } } }, { cuerpo: { job: { id: "run_1", status: "completed" }, data: { found: true, cufe: "cufe-de-prueba" } } }],
    });
    const c = cliente(r);
    const res = await c.consultar<{ found: boolean }>("dian", { cufe: "cufe-de-prueba", document_number: NIT });
    expect(res.datos).toEqual({ found: true, cufe: "cufe-de-prueba" });
    expect(r.llamadas.map((l) => l.metodo)).toEqual(["POST", "GET", "GET"]);
    expect(c.gastado()).toBe(10);
  });
  it("un trabajo que falla, que no termina o que apunta a otro servidor es un error", async () => {
    const cola = (trabajo: unknown, estados: Respuesta[]) => red({ [ENDPOINTS.dian.ruta]: { estado: 202, cuerpo: { job: trabajo } }, "/jobs/run_1": estados });
    const falla = cola({ id: "run_1" }, [{ cuerpo: { job: { status: "failed" } } }]);
    await expect(cliente(falla).consultar("dian", { cufe: "c", document_number: NIT })).rejects.toMatchObject({ tipo: "fuente", codigo: "job_failed" });
    const lenta = cola({ id: "run_1" }, [{ cuerpo: { job: { status: "pending" } } }]);
    await expect(cliente(lenta, { intentosCola: 3 }).consultar("dian", { cufe: "c", document_number: NIT })).rejects.toMatchObject({ tipo: "en_cola" });
    expect(lenta.llamadas).toHaveLength(4);
    const ajena = cola({ id: "run_1", status_url: "https://otro.example/jobs/run_1" }, []);
    await expect(cliente(ajena).consultar("dian", { cufe: "c", document_number: NIT })).rejects.toMatchObject({ tipo: "en_cola" });
    expect(ajena.llamadas).toHaveLength(1);
  });
});

describe("del RUES y SECOP a las reglas del proveedor", () => {
  it("reconoce un NIT bien escrito y los NIT ficticios de la demo", () => {
    expect(nitValido(NIT)).toBe(true);
    expect(nitValido("12345")).toBe(false);
    expect(nitValido("800.000.001")).toBe(false);
    expect(nitValido("800000001-5")).toBe(false);
    expect(nitValido(800000001)).toBe(false);
    expect(nitFicticio("999100001")).toBe(true);
    expect(nitFicticio(NIT)).toBe(false);
  });
  it("una empresa antigua, renovada, con contratos y sin sanciones no dispara nada", () => {
    expect(normalizarProveedor(NIT, { rues: rues(), perfil: perfil(), sanciones: sanciones() }, par)).toEqual({
      nit: NIT, nombre: "Empresa Ficticia de Prueba S.A.S.", estadoMatricula: "ACTIVA", fechaMatricula: "2012-05-04", ultimoAnoRenovado: 2026,
      ciiu: "4690", actividad: "Comercio al por mayor no especializado", ingresos: 900_000_000, anoIngresos: 2025, contratosPrevios: 12, sanciones: 0,
      alertas: { recienCreado: false, sinRenovar: false, sinTrayectoria: false, sancionado: false }, avisos: [],
    });
  });
  it("cada alerta sale de su dato, con el mismo umbral del motor", () => {
    const con = (r: Partial<Parameters<typeof normalizarProveedor>[1]>) => normalizarProveedor(NIT, { rues: rues(), perfil: perfil(), sanciones: sanciones(), ...r }, par).alertas;
    expect(con({ rues: rues({ registration_date: "2026-06-01" }) })).toMatchObject({ recienCreado: true, sinRenovar: false });
    expect(con({ rues: rues({ last_renewed_year: "2025" }) })).toMatchObject({ sinRenovar: true, recienCreado: false });
    expect(con({ perfil: perfil(0) })).toMatchObject({ sinTrayectoria: true });
    expect(con({ perfil: { found: false } })).toMatchObject({ sinTrayectoria: true, sancionado: false });
    expect(con({ perfil: perfil(3, 2) })).toMatchObject({ sancionado: true });
    expect(con({ sanciones: sanciones(1) })).toMatchObject({ sancionado: true });
  });
  it("lo que una fuente no dio queda sin dato, no en verde", () => {
    const v = normalizarProveedor(NIT, { rues: null, perfil: null, sanciones: null }, par);
    expect(v).toMatchObject({
      nombre: null, fechaMatricula: null, ultimoAnoRenovado: null, ingresos: null, contratosPrevios: null, sanciones: null,
      alertas: { recienCreado: null, sinRenovar: null, sinTrayectoria: null, sancionado: null }, avisos: [],
    });
    const sinRues = normalizarProveedor(NIT, { rues: { found: false, entity: null }, perfil: perfil(), sanciones: sanciones() }, par);
    expect(sinRues.alertas).toEqual({ recienCreado: null, sinRenovar: null, sinTrayectoria: false, sancionado: false });
    const soloBusqueda = normalizarProveedor(NIT, { rues: rues(), perfil: null, sanciones: sanciones(0) }, par);
    expect(soloBusqueda).toMatchObject({ contratosPrevios: null, sanciones: 0, alertas: { sinTrayectoria: null, sancionado: false } });
    const fechaRara = normalizarProveedor(NIT, { rues: rues({ registration_date: "04/05/2012", last_renewed_year: "N/D" }), perfil: perfil(), sanciones: sanciones() }, par);
    expect(fechaRara).toMatchObject({ fechaMatricula: null, ultimoAnoRenovado: null, alertas: { recienCreado: null, sinRenovar: null } });
  });
  it("toma los ingresos del último año reportado y avisa si no hay", () => {
    expect(ingresosRecientes(rues({}, [{ year: "2023", ordinary_revenue: 1 }, { year: "2025", ordinary_revenue: 7.6 }, { year: null, ordinary_revenue: 99 }]))).toEqual({ ingresos: 8, ano: 2025 });
    expect(ingresosRecientes(rues({}, [{ year: "2025", ordinary_revenue: null }, { year: "2024", ordinary_revenue: 5 }]))).toEqual({ ingresos: null, ano: 2025 });
    expect(ingresosRecientes(rues({}, []))).toEqual({ ingresos: null, ano: null });
    expect(ingresosRecientes(null)).toEqual({ ingresos: null, ano: null });
    const v = normalizarProveedor(NIT, { rues: rues({ registration_status: "CANCELADA" }, []), perfil: perfil(), sanciones: sanciones() }, par);
    expect(v.avisos).toEqual([
      "Sin datos financieros en el RUES: no se puede comparar el tamaño del contrato. Revisar.",
      "Matrícula en estado «CANCELADA». Revisar.",
    ]);
  });
});

describe("verificar un proveedor", () => {
  it("consulta RUES, perfil y sanciones una vez; la segunda vez todo sale de la caché", async () => {
    const r = red(TODO_BIEN);
    const c = cliente(r);
    const v = await verificarProveedor(c, NIT, par);
    expect(v.creditos).toBe(COSTO_VERIFICACION);
    expect(COSTO_VERIFICACION).toBe(12);
    expect(v.fuentes.map((f) => [f.fuente, f.estado, f.deCache])).toEqual([["RUES", "ok", false], ["SECOP", "ok", false], ["SECOP, sanciones", "ok", false]]);
    expect(v.fuentes[2].asOf).toBe("2026-12-12T12:30:20.621Z");
    expect(r.llamadas.map((l) => l.cuerpo)).toEqual([{ document_number: NIT }, { document: NIT, per_section: 1 }, { provider_document: NIT, per_page: 1 }]);
    const otra = await verificarProveedor(c, NIT, par);
    expect(otra.creditos).toBe(0);
    expect(otra.fuentes.every((f) => f.deCache)).toBe(true);
    expect(r.llamadas).toHaveLength(3);
    expect((await verificarProveedor(c, NIT, par, { refrescar: true })).creditos).toBe(12);
  });
  it("si SECOP no responde, sigue con el RUES y marca la fuente como no disponible", async () => {
    const r = red({ ...TODO_BIEN, [ENDPOINTS.perfilSecop.ruta]: { estado: 502, cuerpo: { error: { type: "upstream_error", code: "secop_upstream", message: "x" } } } });
    const v = await verificarProveedor(cliente(r), NIT, par);
    expect(v.fuentes[1]).toEqual({ fuente: "SECOP", estado: "no_disponible", asOf: null, consultadoEn: null, deCache: false, nota: "La fuente no respondió" });
    expect(v).toMatchObject({ nombre: "Empresa Ficticia de Prueba S.A.S.", contratosPrevios: null, sanciones: 0 });
    expect(v.alertas).toEqual({ recienCreado: false, sinRenovar: false, sinTrayectoria: null, sancionado: false });
  });
  it("una empresa que no está en el RUES queda como sin registro", async () => {
    const r = red({ ...TODO_BIEN, [ENDPOINTS.rues.ruta]: { cuerpo: { data: { found: false, document_number: NIT, entity: null, financials: [] } } }, [ENDPOINTS.perfilSecop.ruta]: { cuerpo: { data: { found: false } } } });
    const v = await verificarProveedor(cliente(r), NIT, par);
    expect(v.fuentes.map((f) => f.estado)).toEqual(["sin_registro", "sin_registro", "ok"]);
    expect(v).toMatchObject({ nombre: null, contratosPrevios: 0, alertas: { recienCreado: null, sinTrayectoria: true } });
  });
  it("no consulta un NIT mal escrito, y sin llave o con la llave mala lo dice de una vez", async () => {
    const r = red(TODO_BIEN);
    await expect(verificarProveedor(cliente(r), "abc", par)).rejects.toMatchObject({ tipo: "parametro" });
    await expect(verificarProveedor(cliente(r, { llave: undefined }), NIT, par)).rejects.toMatchObject({ tipo: "sin_llave" });
    expect(r.llamadas).toHaveLength(0);
    const mala = red({ [ENDPOINTS.rues.ruta]: { estado: 401, cuerpo: { error: { code: "invalid_api_key" } } }, [ENDPOINTS.perfilSecop.ruta]: { estado: 401, cuerpo: {} }, [ENDPOINTS.sancionesSecop.ruta]: { estado: 401, cuerpo: {} } });
    await expect(verificarProveedor(cliente(mala), NIT, par)).rejects.toMatchObject({ tipo: "llave" });
  });
  it("con el tope agotado marca cada fuente y no llama", async () => {
    const r = red(TODO_BIEN);
    const v = await verificarProveedor(cliente(r, { topeCreditos: 0 }), NIT, par);
    expect(v.fuentes.map((f) => [f.estado, f.nota])).toEqual(Array(3).fill(["no_disponible", "Tope de créditos de la demostración"]));
    expect(r.llamadas).toHaveLength(0);
    expect(v.creditos).toBe(0);
  });
});
