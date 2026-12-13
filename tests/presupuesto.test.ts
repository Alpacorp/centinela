// Reglas del 13 de diciembre: registrar movimientos del fondo y repartir porcentajes entre rubros.
import { describe, expect, it } from "vitest";
import { semilla } from "./cargar";
import { disponibleParaRetirar, revisarCambio, revisarMovimiento, type Movimiento } from "../lib/reglas";
import { aplicarEvento, calcular, ESTADO_INICIAL, reconstruir, type Evento } from "@/lib/demo/eventos";
import { registrarEvento, repositorioEnMemoria } from "@/lib/db/registro";
import { HOY_DEMO } from "@/lib/demo/datos";

const { movimientos: MOVS, rubros: RUBROS, cambios: CAMBIOS } = semilla;
const entrada = (x: Partial<Omit<Movimiento, "id">> = {}): Omit<Movimiento, "id"> => ({
  fecha: "2026-10-29", tipo: "Entrada", monto: 50_000_000, actor: "Donante ficticio", tipoActor: "Privado", respaldoVerificado: true, destino: null, descuentaDe: null, ...x,
});
const salida = (x: Partial<Omit<Movimiento, "id">> = {}): Omit<Movimiento, "id"> => ({
  fecha: "2026-10-29", tipo: "Salida", monto: 10_000_000, actor: "UNGRD", tipoActor: "Público", respaldoVerificado: true, destino: null, descuentaDe: "M01", ...x,
});

describe("lo que se puede retirar de un aporte", () => {
  it("es lo que cuenta menos las salidas que ya se le descontaron", () => {
    expect(disponibleParaRetirar("M01", MOVS)).toBe(850_000_000); // 1.000 M menos la salida M03 de 150 M
    expect(disponibleParaRetirar("M05", MOVS)).toBe(40_000_000);
  });
  it("es cero si el aporte no tiene respaldo, no existe o el código es de una salida", () => {
    expect(disponibleParaRetirar("M04", MOVS)).toBe(0);
    expect(disponibleParaRetirar("M99", MOVS)).toBe(0);
    expect(disponibleParaRetirar("M03", MOVS)).toBe(0);
  });
  it("solo descuenta las salidas de ese aporte", () => {
    const otra: Movimiento = { ...salida({ descuentaDe: "M02", monto: 5_000_000 }), id: "M06" };
    expect(disponibleParaRetirar("M01", [...MOVS, otra])).toBe(850_000_000);
    expect(disponibleParaRetirar("M02", [...MOVS, otra])).toBe(245_000_000);
  });
});

describe("revisar un movimiento antes de registrarlo", () => {
  it("una entrada completa se puede registrar, con destino o sin él", () => {
    expect(revisarMovimiento(entrada(), MOVS, RUBROS)).toBeNull();
    expect(revisarMovimiento(entrada({ destino: "Salud" }), MOVS, RUBROS)).toBeNull();
    expect(revisarMovimiento(entrada({ respaldoVerificado: false }), MOVS, RUBROS)).toBeNull();
  });
  it("el monto es un entero de pesos mayor que cero", () => {
    for (const monto of [0, -1, 1.5]) expect(revisarMovimiento(entrada({ monto }), MOVS, RUBROS)).toBe("Monto inválido: debe ser un número entero de pesos mayor que cero");
    expect(revisarMovimiento(entrada({ monto: 1 }), MOVS, RUBROS)).toBeNull();
  });
  it("dice quién hace el movimiento", () => {
    expect(revisarMovimiento(entrada({ actor: "   " }), MOVS, RUBROS)).toBe("Falta decir quién hace el movimiento");
    expect(revisarMovimiento(salida({ actor: "" }), MOVS, RUBROS)).toBe("Falta decir quién hace el movimiento");
    // En una salida sin aporte, el motivo es el aporte que falta, no el actor.
    expect(revisarMovimiento(salida({ actor: "", descuentaDe: null }), MOVS, RUBROS)).toBe("Una salida dice de qué aporte se descuenta");
  });
  it("una entrada no se descuenta de otro aporte ni va a un rubro que no existe", () => {
    expect(revisarMovimiento(entrada({ descuentaDe: "M01" }), MOVS, RUBROS)).toBe("Una entrada no se descuenta de otro aporte");
    expect(revisarMovimiento(entrada({ destino: "Fiestas" }), MOVS, RUBROS)).toBe("Rubro desconocido: Fiestas");
  });
  it("una salida dice de qué aporte sale, y ese aporte es una entrada", () => {
    expect(revisarMovimiento(salida({ descuentaDe: null }), MOVS, RUBROS)).toBe("Una salida dice de qué aporte se descuenta");
    expect(revisarMovimiento(salida({ descuentaDe: "M99" }), MOVS, RUBROS)).toBe("Una salida dice de qué aporte se descuenta");
    expect(revisarMovimiento(salida({ descuentaDe: "M03" }), MOVS, RUBROS)).toBe("Una salida dice de qué aporte se descuenta");
  });
  it("no sale plata de un aporte que no había llegado", () => {
    expect(revisarMovimiento(salida({ fecha: "2026-08-11" }), MOVS, RUBROS)).toBe("El aporte M01 todavía no había llegado en esa fecha");
    expect(revisarMovimiento(salida({ fecha: "2026-08-12" }), MOVS, RUBROS)).toBeNull();
  });
  it("no sale plata de un aporte sin respaldo, ni sin soporte", () => {
    expect(revisarMovimiento(salida({ descuentaDe: "M04" }), MOVS, RUBROS)).toBe("El aporte M04 no tiene respaldo verificado: no ha sumado al fondo");
    expect(revisarMovimiento(salida({ respaldoVerificado: false }), MOVS, RUBROS)).toBe("Una salida se registra con su soporte");
  });
  it("la salida conserva el destino de su aporte", () => {
    expect(revisarMovimiento(salida({ destino: "Salud" }), MOVS, RUBROS)).toBe("La salida sale del mismo destino que su aporte (libre)");
    expect(revisarMovimiento(salida({ descuentaDe: "M05" }), MOVS, RUBROS)).toBe("La salida sale del mismo destino que su aporte (Agua y saneamiento)");
    expect(revisarMovimiento(salida({ descuentaDe: "M05", destino: "Agua y saneamiento" }), MOVS, RUBROS)).toBeNull();
  });
  it("no sale más de lo que le queda al aporte: justo el tope pasa, un peso más no", () => {
    expect(revisarMovimiento(salida({ monto: 850_000_000 }), MOVS, RUBROS)).toBeNull();
    expect(revisarMovimiento(salida({ monto: 850_000_001 }), MOVS, RUBROS)).toBe("No alcanza: al aporte M01 le quedan COP 850.000.000 por retirar");
  });
});

describe("revisar un cambio de porcentaje entre rubros", () => {
  const cambio = (x: Partial<{ fecha: string; cede: string; recibe: string; puntosBp: number }> = {}) => ({ fecha: "2026-10-29", cede: "Reserva", recibe: "Salud", puntosBp: 100, ...x });
  it("pasa puntos entre dos rubros distintos que existen", () => {
    expect(revisarCambio(cambio(), RUBROS, CAMBIOS)).toBeNull();
    expect(revisarCambio(cambio({ cede: "Fiestas" }), RUBROS, CAMBIOS)).toBe("Rubro desconocido: Fiestas");
    expect(revisarCambio(cambio({ recibe: "Fiestas" }), RUBROS, CAMBIOS)).toBe("Rubro desconocido: Fiestas");
    expect(revisarCambio(cambio({ recibe: "Reserva" }), RUBROS, CAMBIOS)).toBe("El rubro que cede y el que recibe deben ser distintos");
  });
  it("los puntos son un entero mayor que cero", () => {
    for (const puntosBp of [0, -50, 0.5]) expect(revisarCambio(cambio({ puntosBp }), RUBROS, CAMBIOS)).toBe("Los puntos que pasan deben ser más que cero");
    expect(revisarCambio(cambio({ puntosBp: 1 }), RUBROS, CAMBIOS)).toBeNull();
  });
  it("un rubro no cede más de lo que tiene: Reserva tiene 2 % después del cambio C01", () => {
    expect(revisarCambio(cambio({ puntosBp: 200 }), RUBROS, CAMBIOS)).toBeNull();
    expect(revisarCambio(cambio({ puntosBp: 201 }), RUBROS, CAMBIOS)).toBe("Reserva solo tiene 2 % para ceder");
    expect(revisarCambio(cambio({ cede: "Agua y saneamiento", recibe: "Reserva", puntosBp: 1501 }), RUBROS, CAMBIOS)).toBe("Agua y saneamiento solo tiene 15 % para ceder");
  });
  it("mira el porcentaje vigente en la fecha del cambio", () => {
    // Antes del 26 de octubre Reserva todavía tenía 5 %.
    expect(revisarCambio(cambio({ fecha: "2026-10-25", puntosBp: 500 }), RUBROS, CAMBIOS)).toBeNull();
    expect(revisarCambio(cambio({ fecha: "2026-10-25", puntosBp: 501 }), RUBROS, CAMBIOS)).toBe("Reserva solo tiene 5 % para ceder");
  });
});

// ---------- Los eventos de la demo ----------
const T0 = "2026-12-13T12:00:00.000Z";
type SinHora = Evento extends infer E ? (E extends Evento ? Omit<E, "cuando"> & { cuando?: string } : never) : never;
const ev = (e: SinHora) => ({ cuando: T0, ...e }) as Evento;
const aporte = (x: Partial<{ monto: number; respaldo: boolean; soporte: string; destino: string | null; actor: string }> = {}, quien = "coord-1") => ev({
  tipo: "registrar_movimiento", quien,
  movimiento: { tipo: "Entrada", monto: 100_000_000, actor: "Donante ficticio", tipoActor: "Privado", respaldo: true, destino: null, descuentaDe: null, soporte: "Certificado 001", ...x },
});
const recorte = (x: Partial<{ monto: number; descuentaDe: string | null; soporte: string }> = {}) => ev({
  tipo: "registrar_movimiento", quien: "coord-1",
  movimiento: { tipo: "Salida", monto: 10_000_000, actor: "", tipoActor: "Público", respaldo: true, destino: null, soporte: "Resolución 9", descuentaDe: "M02", ...x },
});
const FONDO = 1_140_000_000;
const fondo = (eventos: Evento[]) => { const { estado, error } = reconstruir(eventos); expect(error).toBeNull(); return calcular(estado); };
const suma = (d: ReturnType<typeof calcular>) => d.cuadre.total.tope;

describe("registrar movimientos del fondo", () => {
  it("la semilla suma 1.140 millones", () => {
    expect(suma(calcular(ESTADO_INICIAL))).toBe(FONDO);
  });

  it("un aporte con respaldo toma el código M06, entra con la fecha de hoy y sube el fondo y los topes", () => {
    const { estado, error } = reconstruir([aporte()]);
    expect(error).toBeNull();
    const d = calcular(estado);
    const m = d.movimientos.find((x) => x.id === "M06")!;
    expect(m).toMatchObject({ tipo: "Entrada", fecha: HOY_DEMO, monto: 100_000_000, respaldoVerificado: true, registradoPor: "coord-1", soporte: "Certificado 001", nuevo: true });
    expect(suma(d)).toBe(FONDO + 100_000_000);
    expect(d.cuadre.filas.find((r) => r.nombre === "Salud")!.tope).toBe(198_000_000 + 18_000_000);
    expect(estado.decisiones.at(-1)).toMatchObject({ objeto: "movimiento", id: "M06", accion: "registrar_entrada", quien: "coord-1" });
  });

  it("un aporte con destino solo sube el tope de su rubro", () => {
    const d = fondo([aporte({ destino: "Albergue", monto: 25_000_000 })]);
    expect(d.cuadre.filas.find((r) => r.nombre === "Albergue")!.tope).toBe(300_000_000);
    expect(d.cuadre.filas.find((r) => r.nombre === "Salud")!.tope).toBe(198_000_000);
  });

  it("solo la coordinadora registra, y un aporte con respaldo pide soporte", () => {
    expect(aplicarEvento(ESTADO_INICIAL, aporte({}, "ci-1"))).toEqual({ ok: false, error: "Solo la coordinadora registra movimientos del fondo." });
    expect(aplicarEvento(ESTADO_INICIAL, aporte({ soporte: "  " }))).toEqual({ ok: false, error: "Escribe el soporte: el acto administrativo o el certificado de la transferencia." });
    expect(aplicarEvento(ESTADO_INICIAL, aporte({ actor: " " }))).toEqual({ ok: false, error: "Falta decir quién hace el movimiento." });
  });

  it("un aporte sin respaldo queda anunciado y no suma hasta que control interno lo verifica", () => {
    const anunciado = aporte({ respaldo: false, soporte: "" });
    expect(suma(fondo([anunciado]))).toBe(FONDO);
    const verifica = ev({ tipo: "verificar_respaldo", quien: "ci-1", id: "M06", soporte: "Certificado 002" });
    const { estado } = reconstruir([anunciado, verifica]);
    const d = calcular(estado);
    expect(suma(d)).toBe(FONDO + 100_000_000);
    expect(d.movimientos.find((x) => x.id === "M06")).toMatchObject({ respaldoVerificado: true, verificadoPor: "ci-1", soporte: "Certificado 002", fecha: HOY_DEMO });
    expect(estado.decisiones.at(-1)).toMatchObject({ objeto: "movimiento", id: "M06", accion: "verificar_respaldo", nota: "Certificado 002", quien: "ci-1" });
  });

  it("el aporte M04 de la hoja suma desde el día en que se verifica, no desde que se anunció", () => {
    const d = fondo([ev({ tipo: "verificar_respaldo", quien: "ci-1", id: "M04", soporte: "Certificado de la fundación" })]);
    expect(suma(d)).toBe(FONDO + 80_000_000);
    expect(d.movimientos.find((x) => x.id === "M04")).toMatchObject({ anunciado: "2026-10-20", fecha: HOY_DEMO, respaldoVerificado: true });
  });

  it("el respaldo lo verifica control interno, una sola vez, con soporte y sobre un aporte", () => {
    const v = (x: Partial<{ quien: string; id: string; soporte: string }> = {}) => ev({ tipo: "verificar_respaldo", quien: "ci-1", id: "M04", soporte: "Certificado", ...x });
    expect(aplicarEvento(ESTADO_INICIAL, v({ quien: "coord-1" }))).toEqual({ ok: false, error: "El respaldo lo verifica control interno o el operador." });
    expect(aplicarEvento(ESTADO_INICIAL, v({ id: "M99" }))).toEqual({ ok: false, error: "Aporte desconocido." });
    expect(aplicarEvento(ESTADO_INICIAL, v({ id: "M03" }))).toEqual({ ok: false, error: "Aporte desconocido." });
    expect(aplicarEvento(ESTADO_INICIAL, v({ id: "M01" }))).toEqual({ ok: false, error: "El respaldo ya está verificado." });
    expect(aplicarEvento(ESTADO_INICIAL, v({ soporte: " " })).ok).toBe(false);
    expect(reconstruir([v(), v({ quien: "ci-2" })]).error).toBe("Evento 2: El respaldo ya está verificado.");
  });

  it("una salida hereda el aportante y el destino de su aporte, resta del fondo y pide soporte", () => {
    const { estado, error } = reconstruir([recorte()]);
    expect(error).toBeNull();
    const d = calcular(estado);
    expect(d.movimientos.find((x) => x.id === "M06")).toMatchObject({ tipo: "Salida", descuentaDe: "M02", actor: "Agencia de cooperación (ficticia)", tipoActor: "Cooperación", destino: null, fecha: HOY_DEMO });
    expect(suma(d)).toBe(FONDO - 10_000_000);
    expect(d.aportes.find((a) => a.id === "M02")!.saldo).toBe(220_000_000);
    expect(estado.decisiones.at(-1)).toMatchObject({ accion: "registrar_salida", id: "M06" });
    expect(aplicarEvento(ESTADO_INICIAL, recorte({ soporte: "" }))).toEqual({ ok: false, error: "Escribe el soporte: el acto administrativo o el certificado de la transferencia." });
    expect(aplicarEvento(ESTADO_INICIAL, recorte({ descuentaDe: null }))).toEqual({ ok: false, error: "Una salida dice de qué aporte se descuenta." });
    expect(aplicarEvento(ESTADO_INICIAL, recorte({ monto: 250_000_001 }))).toEqual({ ok: false, error: "No alcanza: al aporte M02 le quedan COP 250.000.000 por retirar." });
  });

  it("dos movimientos seguidos toman códigos seguidos, y el segundo ve al primero", () => {
    const d = fondo([aporte(), recorte({ descuentaDe: "M06", monto: 100_000_000 })]);
    expect(d.movimientos.map((x) => x.id)).toEqual(["M01", "M02", "M03", "M04", "M05", "M06", "M07"]);
    expect(suma(d)).toBe(FONDO);
    expect(reconstruir([aporte(), recorte({ descuentaDe: "M06", monto: 100_000_001 })]).error).toBe("Evento 2: No alcanza: al aporte M06 le quedan COP 100.000.000 por retirar.");
  });

  it("una asignación se puede pagar con un aporte registrado en la demo", () => {
    const pedir = ev({ tipo: "asignar", quien: "coord-1", solicitud: { fecha: HOY_DEMO, rubro: "Transporte y logística", proveedor: "P06", monto: 5_000_000, municipio: "Pereira", fuente: "M06" } });
    expect(aplicarEvento(ESTADO_INICIAL, pedir).ok).toBe(false);
    const d = fondo([aporte(), pedir]);
    expect(d.asignaciones.at(-1)).toMatchObject({ fuente: "M06", monto: 5_000_000 });
    expect(d.aportes.find((a) => a.id === "M06")!.asignado).toBe(d.asignaciones.at(-1)!.revision.reservaCupo ? 5_000_000 : 0);
  });

  it("el servidor guarda el movimiento en la tabla de decisiones", async () => {
    const repo = repositorioEnMemoria();
    const r = await registrarEvento(repo, { corrida: "6f1c2a7e-3b4d-4e5f-8a9b-0c1d2e3f4a5b", posicion: 0, evento: aporte() }, new Date(T0));
    expect(r.estado).toBe(200);
    const mal = await registrarEvento(repo, { corrida: "6f1c2a7e-3b4d-4e5f-8a9b-0c1d2e3f4a5b", posicion: 1, evento: aporte({}, "ci-1") }, new Date(T0));
    expect(mal.estado).toBe(422);
  });
});

describe("repartir el fondo entre rubros", () => {
  const reparto = (x: Partial<{ quien: string; cede: string; recibe: string; puntosBp: number; justificacion: string }> = {}) =>
    ev({ tipo: "repartir", quien: "coord-1", cede: "Transporte y logística", recibe: "Albergue", puntosBp: 200, justificacion: "Más carpas para Calarcá", ...x });

  it("pasa puntos de un rubro a otro: el fondo no cambia, los dos topes sí", () => {
    const { estado, error } = reconstruir([reparto()]);
    expect(error).toBeNull();
    const d = calcular(estado);
    const fila = (n: string) => d.cuadre.filas.find((r) => r.nombre === n)!;
    expect(suma(d)).toBe(FONDO);
    expect(fila("Transporte y logística")).toMatchObject({ porcentajeVigenteBp: 800, tope: 88_000_000 });
    expect(fila("Albergue")).toMatchObject({ porcentajeVigenteBp: 2700, tope: 297_000_000, estado: "En alerta" });
    expect(d.cambios.at(-1)).toMatchObject({ id: "C02", fecha: HOY_DEMO, aplicadoPor: "coord-1", justificacion: "Más carpas para Calarcá", revision: null, nuevo: true });
    expect(estado.decisiones.at(-1)).toMatchObject({ objeto: "reparto", id: "C02", accion: "repartir", nota: "Más carpas para Calarcá" });
  });

  it("solo la coordinadora reparte, con justificación y sin pasarse de lo que el rubro tiene", () => {
    expect(aplicarEvento(ESTADO_INICIAL, reparto({ quien: "ci-1" }))).toEqual({ ok: false, error: "Solo la coordinadora cambia los porcentajes entre rubros." });
    expect(aplicarEvento(ESTADO_INICIAL, reparto({ justificacion: "  " }))).toEqual({ ok: false, error: "Cambiar los porcentajes pide justificación." });
    expect(aplicarEvento(ESTADO_INICIAL, reparto({ cede: "Reserva", puntosBp: 300 }))).toEqual({ ok: false, error: "Reserva solo tiene 2 % para ceder." });
    expect(aplicarEvento(ESTADO_INICIAL, reparto({ recibe: "Transporte y logística" }))).toEqual({ ok: false, error: "El rubro que cede y el que recibe deben ser distintos." });
  });

  it("un segundo reparto parte de lo que dejó el primero", () => {
    expect(reconstruir([reparto({ puntosBp: 1000 }), reparto({ puntosBp: 50 })]).error).toBe("Evento 2: Transporte y logística solo tiene 0 % para ceder.");
    expect(fondo([reparto(), reparto()]).cambios.map((c) => c.id)).toEqual(["C01", "C02", "C03"]);
  });

  it("control interno revisa el cambio después, una sola vez; la coordinadora no", () => {
    const revisa = (x: Partial<{ quien: string; id: string; nota: string }> = {}) => ev({ tipo: "revisar_reparto", quien: "ci-1", id: "C02", nota: " Conforme ", ...x });
    const { estado, error } = reconstruir([reparto(), revisa()]);
    expect(error).toBeNull();
    expect(calcular(estado).cambios.at(-1)!.revision).toEqual({ quien: "ci-1", nota: "Conforme" });
    expect(estado.decisiones.at(-1)).toMatchObject({ objeto: "reparto", id: "C02", accion: "revisar_reparto", nota: "Conforme", quien: "ci-1" });
    expect(reconstruir([reparto(), revisa(), revisa({ quien: "ci-2" })]).error).toBe("Evento 3: El cambio ya está revisado.");
    expect(reconstruir([reparto(), revisa({ quien: "coord-1" })]).error).toBe("Evento 2: El cambio lo revisa control interno o el operador.");
    expect(aplicarEvento(ESTADO_INICIAL, revisa()).ok).toBe(false);
    expect(aplicarEvento(ESTADO_INICIAL, revisa({ id: "C01" })).ok).toBe(true);
  });
});
