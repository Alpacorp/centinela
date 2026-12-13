// Inscripción de un proveedor con su NIT (13 de diciembre): entra al padrón con las mismas reglas que los de la hoja.
import { describe, expect, it } from "vitest";
import { aplicarEvento, calcular, ESTADO_INICIAL, esquemaEvento, REQUISITO_SECOP, type Evento } from "@/lib/demo/eventos";
import { HOY_DEMO } from "@/lib/demo/datos";
import { EJEMPLOS_INSCRIPCION, consultaDesdeFuentes, estadoInscripcion, evaluarInscripcion } from "@/lib/demo/inscripcion";
import { ENDPOINTS } from "@/lib/croma/cliente";
import type { FuenteConsultada, VerificacionProveedor } from "@/lib/croma/proveedor";

const T0 = "2026-10-29T15:00:00.000Z";
const ev = (e: Record<string, unknown>) => ({ cuando: T0, ...e }) as Evento;
const [LIMPIA, RECIEN, SIN_RENOVAR, FUERA_SECOP] = EJEMPLOS_INSCRIPCION.map((x) => { const c: Partial<typeof x> = { ...x }; delete c.pista; return c as Omit<typeof x, "pista">; });
const inscribir = (c: typeof LIMPIA, x: Record<string, unknown> = {}) =>
  ev({ tipo: "inscribir_proveedor", quien: "contratista-P06", proveedor: { ...c, correo: "compras@ejemplo.co", ...x } });

describe("inscripción de un proveedor", () => {
  it("la empresa con trayectoria queda inscrita en verde, con el límite de quien llega tarde y es de la zona", () => {
    const r = aplicarEvento(ESTADO_INICIAL, inscribir(LIMPIA));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.id).toBe("P13");
    expect(r.estado.inscritos[0]).toMatchObject({ id: "P13", nit: "999200001", inscripcion: HOY_DEMO, inscritoPor: "contratista-P06", correo: "compras@ejemplo.co" });
    expect(r.estado.decisiones.at(-1)).toMatchObject({ objeto: "proveedor", id: "P13", accion: "inscribir" });
    const p = calcular(r.estado).proveedores.find((x) => x.id === "P13")!;
    expect(p.semaforo).toBe("Verde");
    expect(p.limite).toBe(75_000_000); // 200 M × 25 % por inscripción tardía × 150 % por ser de la zona
    expect(calcular(ESTADO_INICIAL).proveedores).toHaveLength(12);
  });

  it("la recién creada y sin contratos queda en rojo; la que no renovó, en amarillo", () => {
    expect(evaluarInscripcion(RECIEN)).toMatchObject({ semaforo: "Rojo", limite: 50_000_000 });
    expect(evaluarInscripcion(RECIEN).reglas.filter((x) => x.revisar).map((x) => x.clave)).toEqual(["recienCreado", "sinTrayectoria"]);
    expect(evaluarInscripcion(SIN_RENOVAR).semaforo).toBe("Amarillo");
    expect(estadoInscripcion("Verde")).toBe("Inscrito");
    expect(estadoInscripcion("Rojo")).toBe("Inscrito · revisar");
  });

  it("inscriben el contratista, la coordinadora o control interno; pagos no", () => {
    for (const quien of ["coord-1", "ci-1"]) {
      const r = aplicarEvento(ESTADO_INICIAL, { ...inscribir(LIMPIA), quien } as Evento);
      expect(r.ok && r.estado.inscritos[0].inscritoPor).toBe(quien);
    }
    for (const quien of ["pagos-1", "revisor-1"]) {
      expect(aplicarEvento(ESTADO_INICIAL, { ...inscribir(LIMPIA), quien } as Evento)).toEqual({ ok: false, error: "La inscripción la hacen el contratista, la coordinadora o control interno, con el NIT." });
    }
  });

  it("pide correo válido, y un NIT no se inscribe dos veces", () => {
    expect(aplicarEvento(ESTADO_INICIAL, inscribir(LIMPIA, { correo: "sin-arroba" }))).toEqual({ ok: false, error: "Escribe un correo válido para los avisos." });
    expect(aplicarEvento(ESTADO_INICIAL, inscribir(LIMPIA, { nombre: "   " }))).toEqual({ ok: false, error: "Falta la razón social: el NIT debe aparecer en el RUES." });
    expect(aplicarEvento(ESTADO_INICIAL, inscribir(LIMPIA, { nit: "999100001" }))).toEqual({ ok: false, error: "Ese NIT ya está inscrito." }); // es el de P01
    expect(aplicarEvento(ESTADO_INICIAL, inscribir(LIMPIA, { fechaMatricula: "2027-01-01" }))).toEqual({ ok: false, error: "La fecha de matrícula no puede ser futura." });
    const r = aplicarEvento(ESTADO_INICIAL, inscribir(LIMPIA));
    if (!r.ok) throw new Error(r.error);
    expect(aplicarEvento(r.estado, inscribir(LIMPIA))).toEqual({ ok: false, error: "Ese NIT ya está inscrito." });
    const otra = aplicarEvento(r.estado, inscribir(RECIEN));
    expect(otra.ok && otra.id).toBe("P14");
  });

  it("solo se inscribe una empresa que ya está registrada en el SECOP", () => {
    expect(evaluarInscripcion(FUERA_SECOP).cumpleRequisito).toBe(false);
    expect(evaluarInscripcion(LIMPIA).cumpleRequisito).toBe(true);
    expect(aplicarEvento(ESTADO_INICIAL, inscribir(FUERA_SECOP))).toEqual({ ok: false, error: REQUISITO_SECOP });
    expect(REQUISITO_SECOP).toBe("Para inscribirse, la empresa ya debe estar registrada como proveedor en el SECOP.");
    expect(aplicarEvento(ESTADO_INICIAL, inscribir(LIMPIA, { enSecop: false })).ok).toBe(false);
  });

  it("el esquema rechaza un NIT con letras o un origen desconocido", () => {
    expect(esquemaEvento.safeParse(inscribir(LIMPIA)).success).toBe(true);
    expect(esquemaEvento.safeParse(inscribir(LIMPIA, { nit: "99920000A" })).success).toBe(false);
    expect(esquemaEvento.safeParse(inscribir(LIMPIA, { nit: "12345" })).success).toBe(false);
    expect(esquemaEvento.safeParse(inscribir(LIMPIA, { origen: "a mano" })).success).toBe(false);
  });

  it("el proveedor inscrito recibe asignaciones: en rojo quedan en revisión, y el límite nuevo bloquea lo que no cabe", () => {
    const r = aplicarEvento(ESTADO_INICIAL, inscribir(RECIEN));
    if (!r.ok) throw new Error(r.error);
    const pedir = (monto: number) => ev({ tipo: "asignar", quien: "coord-1", solicitud: { fecha: HOY_DEMO, rubro: "Transporte y logística", proveedor: "P13", monto, municipio: "Pereira", fuente: "M02" } });
    const a = aplicarEvento(r.estado, pedir(5_000_000));
    if (!a.ok) throw new Error(a.error);
    expect(calcular(a.estado).asignaciones.at(-1)).toMatchObject({ proveedor: "P13", decision: "En revisión" });
    const b = aplicarEvento(r.estado, pedir(60_000_000)); // pasa del límite de 50 M
    if (!b.ok) throw new Error(b.error);
    expect(calcular(b.estado).asignaciones.at(-1)!.decision).toBe("Bloqueada");
    expect(aplicarEvento(ESTADO_INICIAL, pedir(5_000_000))).toEqual({ ok: false, error: "Proveedor desconocido." });
  });
});

describe("lo que responden las fuentes", () => {
  const fuente = (nombre: string, estado: FuenteConsultada["estado"]): FuenteConsultada => ({ fuente: nombre, estado, asOf: null, consultadoEn: null, deCache: false, nota: null });
  const fuentes = (x: Partial<VerificacionProveedor> = {}): VerificacionProveedor => ({
    nit: "999300001", nombre: "Empresa de prueba S.A.S.", estadoMatricula: "ACTIVA", fechaMatricula: "2010-01-15", ultimoAnoRenovado: 2026, ciiu: "4690", actividad: null,
    ingresos: 500_000_000, anoIngresos: 2025, contratosPrevios: 8, sanciones: 0,
    alertas: { recienCreado: false, sinRenovar: false, sinTrayectoria: false, sancionado: false }, avisos: [], creditos: 0,
    fuentes: [fuente("RUES", "ok"), fuente(ENDPOINTS.perfilSecop.fuente, "ok")], ...x,
  });

  it("el requisito del SECOP sale del perfil de proveedor: sin perfil, o si la fuente no respondió, no se cumple", () => {
    expect(consultaDesdeFuentes(fuentes())!.enSecop).toBe(true);
    const sinPerfil = consultaDesdeFuentes(fuentes({ fuentes: [fuente(ENDPOINTS.perfilSecop.fuente, "sin_registro")] }))!;
    expect(sinPerfil.enSecop).toBe(false);
    expect(sinPerfil.sinDato).not.toContain("Registro en el SECOP: la fuente no respondió");
    const caida = consultaDesdeFuentes(fuentes({ fuentes: [fuente(ENDPOINTS.perfilSecop.fuente, "no_disponible")] }))!;
    expect(caida.enSecop).toBe(false);
    expect(caida.sinDato).toContain("Registro en el SECOP: la fuente no respondió");
    expect(consultaDesdeFuentes(fuentes({ fuentes: [] }))!.enSecop).toBe(false);
  });

  it("sin registro en el RUES no hay a quién inscribir", () => {
    expect(consultaDesdeFuentes(fuentes({ nombre: null }))).toBeNull();
  });

  it("una empresa real nunca sale en verde mientras la DIAN no responda: queda en amarillo", () => {
    const c = consultaDesdeFuentes(fuentes())!;
    expect(c).toMatchObject({ origen: "croma", contratosPrevios: 8, rutActivo: false, zonaAfectada: false, enSecop: true });
    expect(c.sinDato).toEqual(["RUT y beneficiarios finales (DIAN)", "Sede en la zona afectada (RUES)"]);
    expect(evaluarInscripcion(c).semaforo).toBe("Amarillo");
  });

  it("lo que una fuente no dio cuenta como alerta y se anota", () => {
    const c = consultaDesdeFuentes(fuentes({ fechaMatricula: null, contratosPrevios: null, ultimoAnoRenovado: null, sanciones: null, ingresos: null }))!;
    expect(c).toMatchObject({ fechaMatricula: HOY_DEMO, contratosPrevios: 0, ultimoAnoRenovado: 0, sanciones: 0, ingresos: 0 });
    expect(c.sinDato).toHaveLength(7);
    const e = evaluarInscripcion(c);
    expect(e.semaforo).toBe("Rojo");
    expect(e.reglas.filter((x) => x.revisar).map((x) => x.clave)).toEqual(["recienCreado", "sinRenovar", "sinTrayectoria", "sinRutOBeneficiarios"]);
  });
});
