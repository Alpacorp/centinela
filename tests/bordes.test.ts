// Bordes y validaciones del motor: cada regla con el caso justo antes y justo después del umbral.
// Los datos son mínimos y ficticios, para que cada prueba mueva una sola cosa.
import { describe, expect, it } from "vitest";
import { par } from "./cargar";
import {
  ALERTAS_FACTURA, NOMBRES_ALERTA_FACTURA, NOMBRES_ALERTA_PROVEEDOR, alertasProveedor, anio, aplicarBp, aportesConDestino,
  cuadreRubros, cuentaEnPresupuesto, decidirAsignacion, diasEntre, esEnteroPositivo, esFechaIso, estadoInicial, estadoRubro,
  evaluarFactura, evaluarProveedor, limiteProveedor, pesos, porcentajeSobreReferencia, porcentajeVigenteBp, presupuestoLibre,
  presupuestoVigente, procesar, proponerFuente, puntosFijos, puntosSobreprecio, redondeoMitadArriba, registro, resumenAportes,
  revisarAsignacion, revisarFuente, saldoFuente, semaforoFactura, semaforoProveedor, sumarDias, topeRubro, validarParametros,
  valorFactura,
  type CambioPorcentaje, type ContextoAsignacion, type ContextoFactura, type FacturaEntrada, type FacturaPrevia, type Movimiento,
  type PrecioReferencia, type Proveedor, type Rubro, type SolicitudAsignacion,
} from "../lib/reglas";
import parametrosJson from "./fixtures/parametros.json";

describe("aritmética exacta", () => {
  it("redondea la mitad hacia arriba, también con negativos", () => {
    expect(redondeoMitadArriba(1, 2)).toBe(1);
    expect(redondeoMitadArriba(1, 3)).toBe(0);
    expect(redondeoMitadArriba(2, 3)).toBe(1);
    expect(redondeoMitadArriba(7, 2)).toBe(4);
    expect(redondeoMitadArriba(6, 3)).toBe(2);
    expect(redondeoMitadArriba(-1, 2)).toBe(0);
    expect(redondeoMitadArriba(-3, 2)).toBe(-1);
    expect(redondeoMitadArriba(-7, 3)).toBe(-2);
    expect(redondeoMitadArriba(0, 5)).toBe(0);
  });
  it("no pierde un peso con números grandes (sin coma flotante)", () => {
    expect(redondeoMitadArriba(7688491170579193, 5859501)).toBe(1312140943);
  });
  it("rechaza denominadores no positivos y números fuera del rango exacto", () => {
    expect(() => redondeoMitadArriba(1, 0)).toThrow("El denominador debe ser positivo");
    expect(() => redondeoMitadArriba(1, -2)).toThrow("El denominador debe ser positivo");
    expect(() => redondeoMitadArriba(2 ** 53, 2)).toThrow("fuera del rango");
    expect(() => redondeoMitadArriba(1.5, 2)).toThrow("fuera del rango");
    expect(() => redondeoMitadArriba(10, 2 ** 53)).toThrow("fuera del rango");
  });
  it("aplica puntos básicos y redondea al peso", () => {
    expect(aplicarBp(1000, 2500)).toBe(250);
    expect(aplicarBp(3, 5000)).toBe(2);
    expect(aplicarBp(1, 4999)).toBe(0);
    expect(aplicarBp(200_000_000, 15_000)).toBe(300_000_000);
  });
  it("reconoce solo fechas reales escritas AAAA-MM-DD", () => {
    expect(esFechaIso("2026-08-10")).toBe(true);
    expect(esFechaIso("2028-02-29")).toBe(true);
    expect(esFechaIso("2026-02-30")).toBe(false);
    expect(esFechaIso("2026-13-01")).toBe(false);
    expect(esFechaIso("28/07/2026")).toBe(false);
    expect(esFechaIso("2026-08-10T10:00:00Z")).toBe(false);
    expect(esFechaIso(" 2026-08-10")).toBe(false);
    expect(esFechaIso("")).toBe(false);
    expect(esFechaIso(20260810)).toBe(false);
    expect(esFechaIso(null)).toBe(false);
  });
  it("cuenta días entre fechas y falla con una fecha mal escrita, en vez de callar", () => {
    expect(diasEntre("2026-08-11", "2026-08-10")).toBe(1);
    expect(diasEntre("2026-08-10", "2026-08-11")).toBe(-1);
    expect(diasEntre("2026-08-10", "2026-08-10")).toBe(0);
    expect(diasEntre("2027-01-01", "2026-01-01")).toBe(365);
    expect(() => diasEntre("", "2026-08-10")).toThrow("Fecha inválida: «»");
    expect(() => diasEntre("2026-08-10", "28/07/2026")).toThrow("Fecha inválida: «28/07/2026». Se espera AAAA-MM-DD");
    expect(() => diasEntre("2026-08-10T05:00:00Z", "2026-08-10")).toThrow("Fecha inválida");
  });
  it("suma días cruzando mes y año", () => {
    expect(sumarDias("2026-08-31", 1)).toBe("2026-09-01");
    expect(sumarDias("2026-12-31", 1)).toBe("2027-01-01");
    expect(sumarDias("2026-08-10", -180)).toBe("2026-02-11");
    expect(sumarDias("2026-08-10", 0)).toBe("2026-08-10");
    expect(() => sumarDias("ayer", 1)).toThrow("Fecha inválida");
    expect(anio("2026-08-10")).toBe(2026);
  });
  it("escribe los pesos con punto de miles", () => {
    expect(pesos(0)).toBe("0");
    expect(pesos(999)).toBe("999");
    expect(pesos(1000)).toBe("1.000");
    expect(pesos(1234567)).toBe("1.234.567");
    expect(pesos(-18000000)).toBe("−18.000.000");
  });
  it("un monto, una cantidad o un precio es un entero mayor que cero", () => {
    expect(esEnteroPositivo(1)).toBe(true);
    expect(esEnteroPositivo(0)).toBe(false);
    expect(esEnteroPositivo(-1)).toBe(false);
    expect(esEnteroPositivo(1.5)).toBe(false);
    expect(esEnteroPositivo("5")).toBe(false);
    expect(esEnteroPositivo(2 ** 53)).toBe(false);
    expect(esEnteroPositivo(Number.NaN)).toBe(false);
  });
});

describe("tabla de parámetros", () => {
  const v = parametrosJson.valores;
  it("acepta la tabla de la hoja tal cual", () => {
    expect(validarParametros({ ...v })).toEqual(v);
  });
  it("dice cuáles faltan", () => {
    const resto: Record<string, unknown> = { ...v };
    delete resto.puntaje_rojo;
    delete resto.w_parcial;
    expect(() => validarParametros(resto)).toThrow("Faltan parámetros: puntaje_rojo, w_parcial");
    expect(() => validarParametros({ ...v, alerta_bp: null })).toThrow("Faltan parámetros: alerta_bp");
  });
  it("rechaza un número escrito como texto, un decimal y un negativo", () => {
    expect(() => validarParametros({ ...v, w_sobreprecio_base: "20" })).toThrow("Parámetros inválidos");
    expect(() => validarParametros({ ...v, w_sobreprecio_base: "20" })).toThrow("w_sobreprecio_base");
    expect(() => validarParametros({ ...v, factor_tarde_bp: 2000.5 })).toThrow("factor_tarde_bp");
    expect(() => validarParametros({ ...v, tarde_dias: -5 })).toThrow("tarde_dias");
    expect(() => validarParametros({ ...v, limite_base: 2 ** 53 })).toThrow("limite_base");
  });
  it("acepta cero y rechaza una fecha que no es AAAA-MM-DD", () => {
    expect(validarParametros({ ...v, w_actividad: 0 }).w_actividad).toBe(0);
    expect(() => validarParametros({ ...v, fecha_emergencia: "10/08/2026" })).toThrow("fecha_emergencia");
    expect(() => validarParametros({ ...v, fecha_emergencia: 20260810 })).toThrow("fecha_emergencia");
  });
  it("el corte del rojo no puede pasar del tope del puntaje", () => {
    expect(() => validarParametros({ ...v, puntaje_rojo: 101 })).toThrow("puntaje_rojo no puede pasar de puntaje_maximo");
    expect(() => validarParametros({ ...v, alertas_rojo_proveedor: 0 })).toThrow("alertas_rojo_proveedor debe ser 1 o más");
    expect(validarParametros({ ...v, alertas_rojo_proveedor: 1 }).alertas_rojo_proveedor).toBe(1);
    expect(() => validarParametros({ ...v, partida_min_facturas: 1 })).toThrow("partida_min_facturas debe ser 2 o más");
    expect(validarParametros({ ...v, partida_min_facturas: 2 }).partida_min_facturas).toBe(2);
    expect(validarParametros({ ...v, puntaje_rojo: 100 }).puntaje_rojo).toBe(100);
  });
});

// ---------- Presupuesto ----------

const mov = (o: Partial<Movimiento>): Movimiento => ({
  id: "M1", fecha: "2026-08-12", tipo: "Entrada", monto: 1000, actor: "Actor ficticio", tipoActor: "Público",
  respaldoVerificado: true, destino: null, descuentaDe: null, ...o,
});
const MOVS: Movimiento[] = [
  mov({ id: "M1" }),
  mov({ id: "M2", fecha: "2026-08-20", monto: 400, destino: "R", tipoActor: "Cooperación" }),
  mov({ id: "M3", fecha: "2026-08-25", tipo: "Salida", monto: 100, descuentaDe: "M1" }),
  mov({ id: "M4", fecha: "2026-08-13", monto: 500, respaldoVerificado: false, tipoActor: "Privado" }),
];
const RUBROS: Rubro[] = [{ nombre: "R", porcentajeInicialBp: 5000 }, { nombre: "S", porcentajeInicialBp: 5000 }];
const CAMBIOS: CambioPorcentaje[] = [{ id: "C1", fecha: "2026-09-01", cede: "S", recibe: "R", puntosBp: 1000 }];

describe("presupuesto y fuentes", () => {
  it("una entrada suma, una salida resta y sin respaldo no cuenta", () => {
    expect(MOVS.map(cuentaEnPresupuesto)).toEqual([1000, 400, -100, 0]);
    expect(cuentaEnPresupuesto(mov({ tipo: "Salida", respaldoVerificado: false }))).toBe(0);
  });
  it("lo público se registra por obligación; cooperación y privados, de forma voluntaria", () => {
    expect(MOVS.map(registro)).toEqual(["Obligatorio", "Voluntario", "Obligatorio", "Voluntario"]);
  });
  it("el presupuesto vigente cuenta el movimiento del mismo día y no el del día siguiente", () => {
    expect(presupuestoVigente(MOVS)).toBe(1300);
    expect(presupuestoVigente(MOVS, "2026-08-19")).toBe(1000);
    expect(presupuestoVigente(MOVS, "2026-08-20")).toBe(1400);
    expect(presupuestoVigente(MOVS, "2026-08-11")).toBe(0);
  });
  it("lo libre deja por fuera los aportes con destino, que van solo a su rubro", () => {
    expect(presupuestoLibre(MOVS)).toBe(900);
    expect(presupuestoLibre(MOVS, "2026-08-24")).toBe(1000);
    expect(aportesConDestino("R", MOVS)).toBe(400);
    expect(aportesConDestino("R", MOVS, "2026-08-19")).toBe(0);
    expect(aportesConDestino("S", MOVS)).toBe(0);
  });
  it("el porcentaje cambia desde el día del cambio", () => {
    expect(porcentajeVigenteBp("R", RUBROS, CAMBIOS, "2026-08-31")).toBe(5000);
    expect(porcentajeVigenteBp("R", RUBROS, CAMBIOS, "2026-09-01")).toBe(6000);
    expect(porcentajeVigenteBp("S", RUBROS, CAMBIOS)).toBe(4000);
    expect(() => porcentajeVigenteBp("No existe", RUBROS, CAMBIOS)).toThrow("Rubro desconocido: No existe");
  });
  it("tope = porcentaje × libre + aportes con destino", () => {
    expect(topeRubro("R", MOVS, RUBROS, CAMBIOS)).toEqual({ presupuestoLibre: 900, porcentajeBp: 6000, destino: 400, tope: 940 });
    expect(topeRubro("S", MOVS, RUBROS, CAMBIOS)).toEqual({ presupuestoLibre: 900, porcentajeBp: 4000, destino: 0, tope: 360 });
    expect(topeRubro("R", MOVS, RUBROS, CAMBIOS, "2026-08-19").tope).toBe(500);
  });
  it("el saldo de una fuente descuenta sus salidas hasta la fecha y lo asignado con ella", () => {
    const reservas = [{ rubro: "R", proveedor: "PA", monto: 300, fuente: "M1" }, { rubro: "R", proveedor: "PA", monto: 50, fuente: "M2" }];
    expect(saldoFuente("M1", undefined, MOVS, reservas)).toBe(600);
    expect(saldoFuente("M1", "2026-08-24", MOVS, reservas)).toBe(700);
    expect(saldoFuente("M1", "2026-08-25", MOVS, reservas)).toBe(600);
    expect(saldoFuente("M2", undefined, MOVS, reservas)).toBe(350);
    expect(saldoFuente("M4", undefined, MOVS, [])).toBe(0);
    expect(() => saldoFuente("M9", undefined, MOVS, [])).toThrow("Movimiento desconocido: M9");
  });
  it("una fuente no sirve si no ha llegado, si es para otro rubro o si no le alcanza el saldo", () => {
    expect(revisarFuente("M2", "R", 100, "2026-08-19", MOVS, [])).toEqual({ sirve: false, saldo: 400, motivo: "no_ha_llegado", destino: "R" });
    expect(revisarFuente("M2", "R", 100, "2026-08-20", MOVS, [])).toEqual({ sirve: true, saldo: 400, motivo: null, destino: "R" });
    expect(revisarFuente("M2", "S", 100, "2026-08-20", MOVS, [])).toMatchObject({ sirve: false, motivo: "destino", destino: "R" });
    expect(revisarFuente("M1", "S", 900, "2026-09-01", MOVS, [])).toMatchObject({ sirve: true, saldo: 900, motivo: null, destino: null });
    expect(revisarFuente("M1", "S", 901, "2026-09-01", MOVS, [])).toMatchObject({ sirve: false, saldo: 900, motivo: "saldo" });
    expect(revisarFuente("M4", "R", 1, "2026-09-01", MOVS, [])).toMatchObject({ sirve: false, saldo: 0, motivo: "saldo" });
    expect(() => revisarFuente("M9", "R", 1, "2026-09-01", MOVS, [])).toThrow("Movimiento desconocido: M9");
  });
  it("propone el aporte libre más antiguo que ya llegó y al que le alcanza el saldo", () => {
    const movs = [
      mov({ id: "M3", fecha: "2026-08-15", monto: 5000 }),
      mov({ id: "M2", fecha: "2026-08-12", monto: 100 }),
      mov({ id: "M1", fecha: "2026-08-12", monto: 50 }),
      mov({ id: "M0", fecha: "2026-08-10", monto: 9000, destino: "R" }),
      mov({ id: "MS", fecha: "2026-08-10", tipo: "Salida", monto: 10 }),
      mov({ id: "MX", fecha: "2026-08-10", monto: 9000, respaldoVerificado: false }),
    ];
    expect(proponerFuente(40, "2026-08-20", movs, [])).toBe("M1");
    expect(proponerFuente(50, "2026-08-20", movs, [])).toBe("M1");
    expect(proponerFuente(51, "2026-08-20", movs, [])).toBe("M2");
    expect(proponerFuente(101, "2026-08-20", movs, [])).toBe("M3");
    expect(proponerFuente(101, "2026-08-14", movs, [])).toBeNull();
    expect(proponerFuente(101, "2026-08-15", movs, [])).toBe("M3");
    expect(proponerFuente(5001, "2026-08-20", movs, [])).toBeNull();
    expect(proponerFuente(40, "2026-08-20", movs, [{ rubro: "R", proveedor: "PA", monto: 20, fuente: "M1" }])).toBe("M2");
  });
  it("el estado del rubro cambia justo en el tope y justo en el porcentaje de alerta", () => {
    expect(estadoRubro(101, 100, par)).toBe("Sobrecomprometido");
    expect(estadoRubro(100, 100, par)).toBe("Bloqueado");
    expect(estadoRubro(99, 100, par)).toBe("En alerta");
    expect(estadoRubro(90, 100, par)).toBe("En alerta");
    expect(estadoRubro(89, 100, par)).toBe("Abierto");
    expect(estadoRubro(0, 100, par)).toBe("Abierto");
  });
  it("el cuadre separa lo pagado, lo que está para pago, lo que sigue en revisión y lo rechazado", () => {
    const facturas = [
      { rubro: "R", valor: 100, estado: "Para pago" }, { rubro: "R", valor: 200, estado: "Pagada" },
      { rubro: "R", valor: 50, estado: "Pagada con observación" }, { rubro: "R", valor: 30, estado: "Rechazada" },
      { rubro: "R", valor: 70, estado: "Retenida" }, { rubro: "S", valor: 10, estado: "En revisión" },
    ];
    const reservas = [{ rubro: "R", proveedor: "PA", monto: 846, fuente: "M1" }, { rubro: "S", proveedor: "PB", monto: 360, fuente: "M1" }];
    const c = cuadreRubros(MOVS, RUBROS, CAMBIOS, reservas, facturas, par);
    expect(c.filas[0]).toEqual({
      nombre: "R", porcentajeVigenteBp: 6000, destino: 400, tope: 940, comprometido: 846, saldo: 94,
      facturado: 420, paraPago: 100, pagado: 250, revisionORetenido: 70, rechazado: 30, estado: "En alerta",
    });
    expect(c.filas[1]).toMatchObject({ nombre: "S", tope: 360, comprometido: 360, saldo: 0, facturado: 10, revisionORetenido: 10, pagado: 0, estado: "Bloqueado" });
    expect(c.total).toEqual({
      porcentajeVigenteBp: 10000, destino: 400, tope: 1300, comprometido: 1206, saldo: 94,
      facturado: 430, paraPago: 100, pagado: 250, revisionORetenido: 80, rechazado: 30,
    });
    expect(cuadreRubros(MOVS, RUBROS, CAMBIOS, reservas, facturas, par, "2026-08-19").filas[0].tope).toBe(500);
  });
  it("cada aporte dice cuánto se asignó con él y cuánto le queda; una salida no tiene saldo", () => {
    const r = resumenAportes(MOVS, [{ rubro: "R", proveedor: "PA", monto: 300, fuente: "M1" }]);
    expect(r).toEqual([
      { id: "M1", cuenta: 1000, registro: "Obligatorio", asignado: 300, saldo: 600 },
      { id: "M2", cuenta: 400, registro: "Voluntario", asignado: 0, saldo: 400 },
      { id: "M3", cuenta: -100, registro: "Obligatorio", asignado: 0, saldo: null },
      { id: "M4", cuenta: 0, registro: "Voluntario", asignado: 0, saldo: 0 },
    ]);
  });
});

// ---------- Proveedor ----------

const prov = (o: Partial<Proveedor> = {}): Proveedor => ({
  id: "PA", nit: "999000001", fechaMatricula: "2015-01-01", ultimoAnoRenovado: 2026, contratosPrevios: 5, sanciones: 0,
  representanteServidor: false, ingresos: 1_000_000_000, ciiu: "4690", rutActivo: true, beneficiariosFinales: true,
  inscripcion: "2026-08-12", zonaAfectada: false, ...o,
});
const SIN_ALERTAS = {
  recienCreado: false, sinRenovar: false, sinTrayectoria: false, sancionado: false, conflictoInteres: false,
  tamanoAtipico: false, sinRutOBeneficiarios: false,
};

describe("proveedor", () => {
  it("el límite baja si se inscribió después del plazo y sube si es de la zona afectada", () => {
    const dia30 = sumarDias(par.fecha_emergencia, par.tarde_dias);
    const dia31 = sumarDias(par.fecha_emergencia, par.tarde_dias + 1);
    expect(limiteProveedor(prov({ inscripcion: dia30 }), par)).toBe(200_000_000);
    expect(limiteProveedor(prov({ inscripcion: dia31 }), par)).toBe(50_000_000);
    expect(limiteProveedor(prov({ zonaAfectada: true }), par)).toBe(300_000_000);
    expect(limiteProveedor(prov({ inscripcion: dia31, zonaAfectada: true }), par)).toBe(75_000_000);
  });
  it("un proveedor en regla no tiene alertas y queda en verde", () => {
    expect(alertasProveedor(prov(), 500_000_000, par)).toEqual(SIN_ALERTAS);
    expect(evaluarProveedor(prov(), 500_000_000, par)).toEqual({
      limite: 200_000_000, comprometido: 500_000_000, alertas: SIN_ALERTAS, numeroAlertas: 0, semaforo: "Verde",
    });
  });
  it("recién creado: menos de 180 días de matrícula el día de la emergencia", () => {
    const d180 = sumarDias(par.fecha_emergencia, -par.dias_recien_creado);
    const d179 = sumarDias(par.fecha_emergencia, -par.dias_recien_creado + 1);
    expect(alertasProveedor(prov({ fechaMatricula: d180 }), 0, par).recienCreado).toBe(false);
    expect(alertasProveedor(prov({ fechaMatricula: d179 }), 0, par).recienCreado).toBe(true);
    expect(alertasProveedor(prov({ fechaMatricula: sumarDias(par.fecha_emergencia, 5) }), 0, par).recienCreado).toBe(true);
  });
  it("cada alerta se dispara con su dato y solo con él", () => {
    expect(alertasProveedor(prov({ ultimoAnoRenovado: 2025 }), 0, par)).toEqual({ ...SIN_ALERTAS, sinRenovar: true });
    expect(alertasProveedor(prov({ ultimoAnoRenovado: 2027 }), 0, par)).toEqual(SIN_ALERTAS);
    expect(alertasProveedor(prov({ contratosPrevios: 0 }), 0, par)).toEqual({ ...SIN_ALERTAS, sinTrayectoria: true });
    expect(alertasProveedor(prov({ contratosPrevios: 1 }), 0, par)).toEqual(SIN_ALERTAS);
    expect(alertasProveedor(prov({ sanciones: 1 }), 0, par)).toEqual({ ...SIN_ALERTAS, sancionado: true });
    expect(alertasProveedor(prov({ representanteServidor: true }), 0, par)).toEqual({ ...SIN_ALERTAS, conflictoInteres: true });
    expect(alertasProveedor(prov({ rutActivo: false }), 0, par)).toEqual({ ...SIN_ALERTAS, sinRutOBeneficiarios: true });
    expect(alertasProveedor(prov({ beneficiariosFinales: false }), 0, par)).toEqual({ ...SIN_ALERTAS, sinRutOBeneficiarios: true });
  });
  it("tamaño atípico: lo comprometido pasa de los ingresos del año", () => {
    const p = prov({ ingresos: 80_000_000 });
    expect(alertasProveedor(p, 80_000_000, par).tamanoAtipico).toBe(false);
    expect(alertasProveedor(p, 80_000_001, par).tamanoAtipico).toBe(true);
    expect(alertasProveedor(p, 0, par).tamanoAtipico).toBe(false);
    expect(alertasProveedor(prov({ ingresos: 0 }), 1, par).tamanoAtipico).toBe(true);
    expect(alertasProveedor(prov({ ingresos: 0 }), 0, par).tamanoAtipico).toBe(false);
    // Con el umbral en 50 % de los ingresos, la alerta salta desde la mitad.
    const mitad = { ...par, tamano_atipico_bp: 5000 };
    expect(alertasProveedor(p, 40_000_000, mitad).tamanoAtipico).toBe(false);
    expect(alertasProveedor(p, 40_000_001, mitad).tamanoAtipico).toBe(true);
  });
  it("semáforo: una alerta es amarillo; dos, una sanción o un conflicto de interés, rojo", () => {
    expect(semaforoProveedor(SIN_ALERTAS, par)).toBe("Verde");
    expect(semaforoProveedor({ ...SIN_ALERTAS, sinRenovar: true }, par)).toBe("Amarillo");
    expect(semaforoProveedor({ ...SIN_ALERTAS, sinRenovar: true, sinTrayectoria: true }, par)).toBe("Rojo");
    expect(semaforoProveedor({ ...SIN_ALERTAS, sancionado: true }, par)).toBe("Rojo");
    expect(semaforoProveedor({ ...SIN_ALERTAS, conflictoInteres: true }, par)).toBe("Rojo");
    expect(semaforoProveedor({ ...SIN_ALERTAS, recienCreado: true, tamanoAtipico: true, sinRutOBeneficiarios: true }, par)).toBe("Rojo");
    // El umbral sale de parametros: con 3, dos alertas son amarillo y tres, rojo.
    const tres = { ...par, alertas_rojo_proveedor: 3 };
    expect(semaforoProveedor({ ...SIN_ALERTAS, sinRenovar: true, sinTrayectoria: true }, tres)).toBe("Amarillo");
    expect(semaforoProveedor({ ...SIN_ALERTAS, sinRenovar: true, sinTrayectoria: true, recienCreado: true }, tres)).toBe("Rojo");
    expect(semaforoProveedor({ ...SIN_ALERTAS, sancionado: true }, tres)).toBe("Rojo");
    expect(evaluarProveedor(prov({ ultimoAnoRenovado: 2025, contratosPrevios: 0 }), 0, par)).toMatchObject({ numeroAlertas: 2, semaforo: "Rojo" });
  });
  it("cada alerta tiene nombre para la pantalla", () => {
    expect(NOMBRES_ALERTA_PROVEEDOR).toEqual({
      recienCreado: "Recién creado", sinRenovar: "Matrícula sin renovar", sinTrayectoria: "Sin trayectoria", sancionado: "Sancionado",
      conflictoInteres: "Conflicto de interés", tamanoAtipico: "Tamaño atípico", sinRutOBeneficiarios: "Sin RUT o beneficiarios finales",
    });
  });
});

// ---------- Asignación ----------

const MOVS_A: Movimiento[] = [
  mov({ id: "M1" }),
  mov({ id: "M2", fecha: "2026-09-01" }),
  mov({ id: "M3", monto: 100, destino: "S" }),
];
const ctxA = (o: Partial<ContextoAsignacion> = {}): ContextoAsignacion => ({
  movimientos: MOVS_A, rubros: RUBROS, cambios: [], reservas: [], limiteProveedor: 1000,
  municipios: [
    { divipola: "63001", nombre: "Armenia", departamento: "Quindío", enReporte054: true },
    { divipola: "91001", nombre: "Leticia", departamento: "Amazonas", enReporte054: false },
  ], ...o,
});
const sol = (o: Partial<SolicitudAsignacion> = {}): SolicitudAsignacion => ({
  id: "X1", fecha: "2026-08-20", rubro: "R", proveedor: "PA", monto: 500, municipio: "Armenia", fuente: "M1", ...o,
});

describe("asignación: las cuatro revisiones", () => {
  it("cabe hasta el tope exacto y ni un peso más", () => {
    const r = revisarAsignacion(sol(), ctxA());
    expect(r).toEqual({
      presupuestoLibre: 1000, porcentajeBp: 5000, destino: 0, tope: 500, comprometidoRubro: 0, cabeTope: true, en054: true,
      limite: 1000, comprometidoProveedor: 0, cabeLimite: true, montoValido: true, saldoFuente: 1000, fuenteSirve: true,
      motivoFuente: null, reservaCupo: true, porQue: "Cabe: quedan COP 0 en el rubro. La paga M1",
    });
    const pasa = revisarAsignacion(sol({ monto: 501 }), ctxA());
    expect(pasa).toMatchObject({ cabeTope: false, reservaCupo: false, porQue: "No cabe: el rubro ya tenía COP 0 de un tope de COP 500" });
  });
  it("lo comprometido del rubro y lo del proveedor se cuentan por separado", () => {
    const otroRubro = ctxA({ reservas: [{ rubro: "S", proveedor: "PA", monto: 200, fuente: "M1" }] });
    expect(revisarAsignacion(sol({ monto: 500 }), otroRubro)).toMatchObject({ comprometidoRubro: 0, comprometidoProveedor: 200, cabeTope: true, reservaCupo: true });
    const otroProveedor = ctxA({ reservas: [{ rubro: "R", proveedor: "PB", monto: 200, fuente: "M1" }] });
    expect(revisarAsignacion(sol({ monto: 300 }), otroProveedor)).toMatchObject({
      comprometidoRubro: 200, comprometidoProveedor: 0, cabeTope: true, porQue: "Cabe: quedan COP 0 en el rubro. La paga M1",
    });
    expect(revisarAsignacion(sol({ monto: 301 }), otroProveedor)).toMatchObject({
      cabeTope: false, porQue: "No cabe: el rubro ya tenía COP 200 de un tope de COP 500",
    });
  });
  it("un municipio sin afectación reportada o desconocido queda por fuera", () => {
    expect(revisarAsignacion(sol({ municipio: "Leticia" }), ctxA())).toMatchObject({
      en054: false, reservaCupo: false, porQue: "Fuera del Reporte 054: Leticia no tiene afectación reportada",
    });
    expect(revisarAsignacion(sol({ municipio: "Macondo" }), ctxA())).toMatchObject({ en054: false, reservaCupo: false });
  });
  it("el límite del proveedor se respeta al peso", () => {
    const c = ctxA({ limiteProveedor: 300, reservas: [{ rubro: "S", proveedor: "PA", monto: 200, fuente: "M2" }] });
    expect(revisarAsignacion(sol({ monto: 100 }), c)).toMatchObject({ cabeLimite: true, reservaCupo: true });
    expect(revisarAsignacion(sol({ monto: 101 }), c)).toMatchObject({
      cabeLimite: false, reservaCupo: false, porQue: "Supera el límite del proveedor: ya tenía COP 200 de un límite de COP 300",
    });
  });
  it("la fuente debe haber llegado, servir para el rubro y tener saldo", () => {
    expect(revisarAsignacion(sol({ fuente: "M2" }), ctxA())).toMatchObject({
      fuenteSirve: false, motivoFuente: "no_ha_llegado", reservaCupo: false, porQue: "La fuente M2 no sirve: todavía no había llegado",
    });
    expect(revisarAsignacion(sol({ fuente: "M3", monto: 50 }), ctxA())).toMatchObject({
      fuenteSirve: false, motivoFuente: "destino", reservaCupo: false, porQue: "La fuente M3 no sirve: solo financia S",
    });
    const casiGastada = ctxA({ reservas: [{ rubro: "S", proveedor: "PB", monto: 600, fuente: "M1" }] });
    expect(revisarAsignacion(sol({ monto: 400 }), casiGastada)).toMatchObject({ saldoFuente: 400, fuenteSirve: true, reservaCupo: true });
    expect(revisarAsignacion(sol({ monto: 401 }), casiGastada)).toMatchObject({
      fuenteSirve: false, motivoFuente: "saldo", reservaCupo: false, porQue: "La fuente M1 no sirve: le quedaban COP 400 y no alcanza",
    });
  });
  it("un monto en cero, negativo o con decimales no reserva cupo", () => {
    for (const monto of [0, -50_000_000, 10.5]) {
      expect(revisarAsignacion(sol({ monto }), ctxA())).toMatchObject({
        montoValido: false, reservaCupo: false, porQue: "Monto inválido: debe ser un número entero de pesos mayor que cero",
      });
    }
    expect(revisarAsignacion(sol({ monto: 1 }), ctxA())).toMatchObject({ montoValido: true, reservaCupo: true });
  });
  it("la decisión sale de las revisiones y del semáforo del proveedor", () => {
    expect(decidirAsignacion({ reservaCupo: false }, "Verde")).toBe("Bloqueada");
    expect(decidirAsignacion({ reservaCupo: false }, "Rojo")).toBe("Bloqueada");
    expect(decidirAsignacion({ reservaCupo: true }, "Rojo")).toBe("En revisión");
    expect(decidirAsignacion({ reservaCupo: true }, "Amarillo")).toBe("Aprobada");
    expect(decidirAsignacion({ reservaCupo: true }, "Verde")).toBe("Aprobada");
  });
});

// ---------- Factura ----------

const PRECIOS: PrecioReferencia[] = [
  { codigo: "X1", item: "Kit de prueba", unidad: "unidad", rubro: "R", precio: 100_000, ciiu: ["4690", "4649"] },
  { codigo: "X2", item: "Equipo de prueba", unidad: "unidad", rubro: "R", precio: 20_000_000, ciiu: ["4690"] },
];
const fac = (o: Partial<FacturaEntrada> = {}): FacturaEntrada => ({
  id: "N1", fecha: "2026-09-20", proveedor: "PA", nit: "999000001", numero: "N-1", rubro: "R", item: "X1", cantidad: 10,
  precioUnitario: 100_000, municipio: "Armenia", entidad: "Entidad A", recibido: true, cantidadRecibida: 10, cufe: "cufe-n1", ...o,
});
const previa = (o: Partial<FacturaEntrada> = {}, estado = "Para pago"): FacturaPrevia => {
  const f = fac({ id: "N0", fecha: "2026-09-10", numero: "N-0", cufe: "cufe-n0", ...o });
  return { ...f, valor: f.cantidad * f.precioUnitario, estado };
};
const ctxF = (o: Partial<ContextoFactura> = {}): ContextoFactura => ({
  previas: [], reservas: [{ rubro: "R", proveedor: "PA", monto: 1_000_000_000, fuente: "M1" }], semaforoProveedor: "Verde",
  ciiuProveedor: "4690", precios: PRECIOS, existeEnDian: true, ...o,
});
const NINGUNA = Object.fromEntries(ALERTAS_FACTURA.map((a) => [a, false]));
const alertas = (f: FacturaEntrada, c: ContextoFactura) => evaluarFactura(f, c, par).alertas;

describe("factura: cada alerta en su borde", () => {
  it("una factura en regla no dispara nada y pasa sola a pago", () => {
    expect(evaluarFactura(fac(), ctxF(), par)).toEqual({
      valor: 1_000_000, alertas: NINGUNA, puntos: {}, puntaje: 0, semaforo: "Verde", estado: "Para pago", explicacion: "Sin alertas",
    });
    expect(valorFactura({ cantidad: 7, precioUnitario: 3 })).toBe(21);
  });
  it("repetida: mismo NIT y número, mismo NIT con igual valor y fecha, o mismo CUFE", () => {
    const rep = (p: FacturaPrevia) => alertas(fac(), ctxF({ previas: [p] })).repetida;
    expect(rep(previa({ numero: "N-1" }))).toBe(true);
    expect(rep(previa({ numero: "N-1", nit: "999000002" }))).toBe(false);
    expect(rep(previa({ fecha: "2026-09-20" }))).toBe(true);
    expect(rep(previa({ fecha: "2026-09-20", nit: "999000002" }))).toBe(false);
    expect(rep(previa({ fecha: "2026-09-20", cantidad: 11 }))).toBe(false);
    expect(rep(previa({ cufe: "cufe-n1", nit: "999000002" }))).toBe(true);
    expect(rep(previa())).toBe(false);
    expect(evaluarFactura(fac(), ctxF({ previas: [previa({ numero: "N-1" })] }), par)).toMatchObject({
      puntos: { repetida: 50 }, puntaje: 50, semaforo: "Rojo", estado: "Retenida", explicacion: "repetida +50",
    });
  });
  it("sobreprecio: 20 % exacto no es alerta; un peso más, sí", () => {
    expect(alertas(fac({ precioUnitario: 120_000 }), ctxF()).sobreprecio).toBe(false);
    const e = evaluarFactura(fac({ precioUnitario: 120_001 }), ctxF(), par);
    expect(e.alertas.sobreprecio).toBe(true);
    expect(e).toMatchObject({ puntos: { sobreprecio: 30 }, puntaje: 30, semaforo: "Ámbar", estado: "En revisión", explicacion: "sobreprecio de 20 % +30" });
    expect(alertas(fac({ precioUnitario: 90_000 }), ctxF()).sobreprecio).toBe(false);
  });
  it("los puntos por sobreprecio suben medio punto por punto porcentual, hasta 50", () => {
    expect(puntosSobreprecio(145_000, 100_000, par)).toBe(43);
    expect(puntosSobreprecio(121_000, 100_000, par)).toBe(31);
    expect(puntosSobreprecio(160_000, 100_000, par)).toBe(50);
    expect(puntosSobreprecio(300_000, 100_000, par)).toBe(50);
    expect(porcentajeSobreReferencia(145_000, 100_000)).toBe(45);
    expect(porcentajeSobreReferencia(120_500, 100_000)).toBe(21);
  });
  it("supera lo asignado: cuenta lo que ya está para pago o pagado, no lo retenido ni lo rechazado", () => {
    const reservas = [
      { rubro: "R", proveedor: "PA", monto: 5_000_000, fuente: "M1" },
      { rubro: "S", proveedor: "PA", monto: 900_000_000, fuente: "M1" },
      { rubro: "R", proveedor: "PB", monto: 900_000_000, fuente: "M1" },
    ];
    const con = (previas: FacturaPrevia[]) => alertas(fac(), ctxF({ reservas, previas })).superaAsignado;
    expect(con([previa({ cantidad: 40 })])).toBe(false);
    expect(con([previa({ cantidad: 41 })])).toBe(true);
    expect(con([previa({ cantidad: 41 }, "Pagada")])).toBe(true);
    expect(con([previa({ cantidad: 41 }, "Pagada con observación")])).toBe(true);
    expect(con([previa({ cantidad: 41 }, "Retenida")])).toBe(false);
    expect(con([previa({ cantidad: 41 }, "En revisión")])).toBe(false);
    expect(con([previa({ cantidad: 41 }, "Rechazada")])).toBe(false);
    expect(con([previa({ cantidad: 41, proveedor: "PB" })])).toBe(false);
    expect(con([previa({ cantidad: 41, rubro: "S" })])).toBe(false);
    expect(alertas(fac({ cantidad: 50 }), ctxF({ reservas })).superaAsignado).toBe(false);
    expect(alertas(fac({ cantidad: 51 }), ctxF({ reservas })).superaAsignado).toBe(true);
    expect(alertas(fac(), ctxF({ reservas: [] })).superaAsignado).toBe(true);
  });
  it("sin constancia y entrega parcial salen de lo recibido en terreno", () => {
    expect(alertas(fac({ recibido: false, cantidadRecibida: null }), ctxF())).toMatchObject({ sinConstancia: true, entregaParcial: false });
    expect(alertas(fac({ recibido: false, cantidadRecibida: 3 }), ctxF())).toMatchObject({ sinConstancia: true, entregaParcial: false });
    expect(alertas(fac({ cantidadRecibida: 9 }), ctxF())).toMatchObject({ sinConstancia: false, entregaParcial: true });
    expect(alertas(fac({ cantidadRecibida: 10 }), ctxF())).toMatchObject({ sinConstancia: false, entregaParcial: false });
    expect(alertas(fac({ cantidadRecibida: null }), ctxF())).toMatchObject({ sinConstancia: false, entregaParcial: false });
  });
  it("compra partida: dos facturas justo debajo del monto de aprobación en 15 días", () => {
    const justo = (precioUnitario: number) => fac({ item: "X2", cantidad: 1, precioUnitario });
    const partida = (f: FacturaEntrada, previas: FacturaPrevia[]) => alertas(f, ctxF({ previas })).compraPartida;
    const p16 = (o: Partial<FacturaEntrada> = {}) => previa({ item: "X2", cantidad: 1, precioUnitario: 16_000_000, fecha: "2026-09-05", ...o });
    expect(partida(justo(16_000_000), [])).toBe(false);
    expect(partida(justo(16_000_000), [p16()])).toBe(true);
    expect(partida(justo(15_999_999), [p16()])).toBe(false);
    expect(partida(justo(19_999_999), [p16()])).toBe(true);
    expect(partida(justo(20_000_000), [p16()])).toBe(false);
    expect(partida(justo(16_000_000), [p16({ precioUnitario: 15_999_999 })])).toBe(false);
    expect(partida(justo(16_000_000), [p16({ precioUnitario: 20_000_000 })])).toBe(false);
    expect(partida(justo(16_000_000), [p16({ fecha: "2026-09-04" })])).toBe(false);
    expect(partida(justo(16_000_000), [p16({ fecha: "2026-09-20" })])).toBe(true);
    expect(partida(justo(16_000_000), [p16({ fecha: "2026-09-21" })])).toBe(false);
    // El número de facturas sale de parametros: con 3, dos no bastan y tres sí.
    const tres = { ...par, partida_min_facturas: 3 };
    const partida3 = (f: FacturaEntrada, previas: FacturaPrevia[]) => evaluarFactura(f, ctxF({ previas }), tres).alertas.compraPartida;
    expect(partida3(justo(16_000_000), [p16()])).toBe(false);
    expect(partida3(justo(16_000_000), [p16(), p16({ id: "P2", fecha: "2026-09-10" })])).toBe(true);
    expect(partida(justo(16_000_000), [p16({ proveedor: "PB" })])).toBe(false);
    expect(partida(justo(16_000_000), [p16({ rubro: "S" })])).toBe(false);
    const e = evaluarFactura(justo(16_000_000), ctxF({ previas: [p16()] }), par);
    expect(e).toMatchObject({ puntos: { compraPartida: 40 }, puntaje: 40, semaforo: "Rojo", estado: "Retenida", explicacion: "compra partida +40" });
  });
  it("actividad no corresponde: el CIIU del proveedor no está entre los del ítem", () => {
    expect(alertas(fac(), ctxF({ ciiuProveedor: "4649" })).actividadNoCorresponde).toBe(false);
    expect(alertas(fac(), ctxF({ ciiuProveedor: "0111" })).actividadNoCorresponde).toBe(true);
  });
  it("compra duplicada entre actores: mismo ítem y municipio, otra entidad, en 30 días", () => {
    const dup = (o: Partial<FacturaEntrada>) => alertas(fac(), ctxF({ previas: [previa({ proveedor: "PB", nit: "999000002", entidad: "Entidad B", ...o })] })).duplicadaEntreActores;
    expect(dup({ fecha: "2026-08-21" })).toBe(true);
    expect(dup({ fecha: "2026-08-20" })).toBe(false);
    expect(dup({ fecha: "2026-09-20" })).toBe(true);
    expect(dup({ fecha: "2026-09-21" })).toBe(false);
    expect(dup({ entidad: "Entidad A" })).toBe(false);
    expect(dup({ item: "X2" })).toBe(false);
    expect(dup({ municipio: "Pereira" })).toBe(false);
  });
  it("proveedor en rojo y CUFE que la DIAN no reconoce", () => {
    expect(alertas(fac(), ctxF({ semaforoProveedor: "Rojo" })).proveedorRojo).toBe(true);
    expect(alertas(fac(), ctxF({ semaforoProveedor: "Amarillo" })).proveedorRojo).toBe(false);
    const e = evaluarFactura(fac(), ctxF({ existeEnDian: false }), par);
    expect(e).toMatchObject({ alertas: { noExisteDian: true }, puntos: { noExisteDian: 100 }, puntaje: 100, estado: "Retenida", explicacion: "no existe en la DIAN +100" });
  });
  it("el puntaje se queda en 100 y lo dice solo cuando la suma pasa del tope", () => {
    const e = evaluarFactura(fac({ recibido: false, cantidadRecibida: null }), ctxF({ existeEnDian: false, semaforoProveedor: "Rojo" }), par);
    expect(e.puntos).toEqual({ proveedorRojo: 50, sinConstancia: 25, noExisteDian: 100 });
    expect(e.puntaje).toBe(100);
    expect(e.explicacion).toBe("proveedor en rojo +50, sin constancia +25, no existe en la DIAN +100 (tope de 100)");
  });
  it("la explicación va en el orden de las reglas y con los puntos de cada una", () => {
    const e = evaluarFactura(fac({ recibido: false, cantidadRecibida: null, precioUnitario: 145_000 }), ctxF({ ciiuProveedor: "0111", reservas: [] }), par);
    expect(e.explicacion).toBe("sobreprecio de 45 % +43, supera lo asignado +30, sin constancia +25, actividad no corresponde +30 (tope de 100)");
    const a = evaluarFactura(fac({ cantidadRecibida: 9 }), ctxF({ previas: [previa({ proveedor: "PB", nit: "999000002", entidad: "Entidad B" })] }), par);
    expect(a).toMatchObject({ puntaje: 70, explicacion: "entrega parcial +40, compra duplicada entre actores +30" });
  });
  it("no evalúa una factura con ítem desconocido, cantidad en cero o precio negativo", () => {
    expect(() => evaluarFactura(fac({ item: "ZZ" }), ctxF(), par)).toThrow("Ítem sin precio de referencia: ZZ");
    expect(() => evaluarFactura(fac({ cantidad: 0 }), ctxF(), par)).toThrow("Factura N-1: la cantidad y el precio unitario deben ser enteros mayores que cero");
    expect(() => evaluarFactura(fac({ precioUnitario: -5 }), ctxF(), par)).toThrow("enteros mayores que cero");
    expect(() => evaluarFactura(fac({ cantidad: 1.5 }), ctxF(), par)).toThrow("enteros mayores que cero");
  });
});

describe("puntaje, semáforo y estado inicial", () => {
  it("verde con 0, ámbar de 1 a 39, rojo desde 40", () => {
    expect(semaforoFactura(0, par)).toBe("Verde");
    expect(semaforoFactura(1, par)).toBe("Ámbar");
    expect(semaforoFactura(par.puntaje_rojo - 1, par)).toBe("Ámbar");
    expect(semaforoFactura(par.puntaje_rojo, par)).toBe("Rojo");
    expect(semaforoFactura(100, par)).toBe("Rojo");
    expect([estadoInicial("Verde"), estadoInicial("Ámbar"), estadoInicial("Rojo")]).toEqual(["Para pago", "En revisión", "Retenida"]);
  });
  it("los puntos de cada regla salen de la tabla de parámetros", () => {
    expect(puntosFijos(par)).toEqual({
      repetida: 50, proveedorRojo: 50, superaAsignado: 30, sinConstancia: 25, compraPartida: 40, actividadNoCorresponde: 30,
      entregaParcial: 40, duplicadaEntreActores: 30, noExisteDian: 100,
    });
    const otra = { ...par, w_repetida: 1, w_rojo: 2, w_supera: 3, w_constancia: 4, w_partida: 5, w_actividad: 6, w_parcial: 7, w_duplicada: 8, w_no_existe_dian: 9 };
    expect(Object.values(puntosFijos(otra))).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });
  it("las diez alertas tienen nombre para la pantalla", () => {
    expect(ALERTAS_FACTURA).toEqual([
      "repetida", "sobreprecio", "proveedorRojo", "superaAsignado", "sinConstancia", "compraPartida",
      "actividadNoCorresponde", "entregaParcial", "duplicadaEntreActores", "noExisteDian",
    ]);
    expect(NOMBRES_ALERTA_FACTURA).toEqual({
      repetida: "Repetida", sobreprecio: "Sobreprecio", proveedorRojo: "Proveedor en rojo", superaAsignado: "Supera lo asignado",
      sinConstancia: "Sin constancia", compraPartida: "Compra partida", actividadNoCorresponde: "Actividad no corresponde",
      entregaParcial: "Entrega parcial", duplicadaEntreActores: "Compra duplicada entre actores", noExisteDian: "No existe en la DIAN",
    });
  });
});

describe("motor", () => {
  const mini = {
    movimientos: [mov({ id: "M1", monto: 1_000_000_000 })], cambios: [], rubros: RUBROS, precios: PRECIOS,
    proveedores: [prov(), prov({ id: "PB", nit: "999000002", sanciones: 2 })],
    municipios: [{ divipola: "63001", nombre: "Armenia", departamento: "Quindío", enReporte054: true }],
    asignaciones: [
      sol({ id: "X1", monto: 100_000_000 }),
      sol({ id: "X2", proveedor: "PB", monto: 100_000_000 }),
      sol({ id: "X3", monto: 400_000_000 }),
      sol({ id: "X4", rubro: "S", monto: 90_000_000 }),
    ],
    facturas: [fac({ id: "N1" }), fac({ id: "N2", numero: "N-2", cufe: "cufe-n2", proveedor: "PB", nit: "999000002", fecha: "2026-09-25", municipio: "Pereira" })],
  };
  it("recorre asignaciones y facturas en orden y decide con el semáforo del proveedor", () => {
    const r = procesar(mini, par);
    expect(r.asignaciones.map((a) => [a.id, a.decision])).toEqual([["X1", "Aprobada"], ["X2", "En revisión"], ["X3", "Bloqueada"], ["X4", "Aprobada"]]);
    expect(r.asignaciones[2].revision.porQue).toBe("No cabe: el rubro ya tenía COP 200.000.000 de un tope de COP 500.000.000");
    expect(r.reservas).toHaveLength(3);
    expect(r.proveedores.map((p) => [p.id, p.semaforo, p.comprometido])).toEqual([["PA", "Verde", 190_000_000], ["PB", "Rojo", 100_000_000]]);
    expect(r.facturas.map((f) => [f.id, f.evaluacion.estado, f.evaluacion.puntaje])).toEqual([["N1", "Para pago", 0], ["N2", "Retenida", 50]]);
    expect(r.cuadre.total).toMatchObject({ comprometido: 290_000_000, facturado: 2_000_000, paraPago: 1_000_000, revisionORetenido: 1_000_000 });
    expect(r.aportes[0]).toMatchObject({ id: "M1", asignado: 290_000_000, saldo: 710_000_000 });
  });
  it("consulta la DIAN por CUFE y, si no se le dice nada, da por buenas las facturas", () => {
    const r = procesar(mini, par, { existeEnDian: (cufe) => cufe !== "cufe-n1" });
    expect(r.facturas[0].evaluacion.alertas.noExisteDian).toBe(true);
    expect(r.facturas[1].evaluacion.alertas.noExisteDian).toBe(false);
    expect(procesar(mini, par).facturas.every((f) => !f.evaluacion.alertas.noExisteDian)).toBe(true);
  });
  it("una asignación rechazada libera su cupo solo para las que llegan después", () => {
    const sin = procesar(mini, par, { rechazadas: new Map([["X1", 2]]) });
    expect(sin.asignaciones[2].revision).toMatchObject({ comprometidoRubro: 100_000_000, cabeTope: true });
    // X3 ya cabe en el tope, pero sigue bloqueada por el límite del proveedor: las revisiones van en orden.
    expect(sin.asignaciones[2].revision).toMatchObject({ cabeLimite: false, reservaCupo: false });
    expect(sin.reservas.map((r) => r.monto)).toEqual([100_000_000, 90_000_000]);
    const despues = procesar(mini, par, { rechazadas: new Map([["X1", 3]]) });
    expect(despues.asignaciones[2].revision).toMatchObject({ comprometidoRubro: 200_000_000, cabeTope: false });
    expect(despues.reservas.map((r) => r.monto)).toEqual([100_000_000, 90_000_000]);
  });
  it("falla si una asignación o una factura nombra un proveedor que no existe", () => {
    expect(() => procesar({ ...mini, asignaciones: [sol({ proveedor: "PZ" })] }, par)).toThrow("Proveedor desconocido: PZ");
    expect(() => procesar({ ...mini, facturas: [fac({ proveedor: "PZ" })] }, par)).toThrow("Proveedor desconocido: PZ");
  });
});
