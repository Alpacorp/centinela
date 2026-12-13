import { describe, expect, it } from "vitest";
import { casos, normalizarHoja, par, quitarCop, semilla } from "./cargar";
import {
  ALERTAS_FACTURA, aplicarBp, cuentaEnPresupuesto, estadoRubro, procesar, proponerFuente, puntosSobreprecio, redondeoMitadArriba,
  registro, topeRubro, type Reserva,
} from "../lib/reglas";

const r = procesar(semilla, par);

describe("aritmética", () => {
  it("redondea la mitad hacia arriba", () => {
    expect(redondeoMitadArriba(45, 2)).toBe(23);
    expect(redondeoMitadArriba(44, 2)).toBe(22);
    expect(redondeoMitadArriba(1, 3)).toBe(0);
    expect(aplicarBp(1_100_000_000, 1800)).toBe(198_000_000);
  });
  it("sobreprecio de 45 % suma 43, no 42 (F25)", () => {
    expect(puntosSobreprecio(145, 100, par)).toBe(43);
  });
  it("sobreprecio de exactamente 20 % no es alerta", () => {
    const f = semilla.facturas[0];
    const ref = semilla.precios.find((p) => p.codigo === f.item)!.precio;
    const x = procesar({ ...semilla, facturas: [{ ...f, precioUnitario: ref * 1.2 }] }, par);
    expect(x.facturas[0].evaluacion.alertas.sobreprecio).toBe(false);
  });
});

describe("movimientos y fuentes", () => {
  it.each(casos.movimientos)("$id: cuenta, registro, asignado y saldo", (m) => {
    const mov = semilla.movimientos.find((x) => x.id === m.id)!;
    expect(cuentaEnPresupuesto(mov)).toBe(m.esperado.cuentaEnPresupuesto);
    expect(registro(mov)).toBe(m.esperado.registro);
    const a = r.aportes.find((x) => x.id === m.id)!;
    expect(a.asignado).toBe(m.esperado.asignado);
    expect(a.saldo).toBe(m.esperado.saldo);
  });
  it("M01 queda en 0, M02 en 230 millones, M05 en 10 millones; M04 no cuenta", () => {
    const saldo = (id: string) => r.aportes.find((a) => a.id === id)!.saldo;
    expect([saldo("M01"), saldo("M02"), saldo("M04"), saldo("M05")]).toEqual([0, 230_000_000, 0, 10_000_000]);
  });
  it("la fuente propuesta es el aporte libre más antiguo con saldo", () => {
    const reservas: Reserva[] = [];
    for (const a of r.asignaciones) {
      const libre = semilla.movimientos.find((m) => m.id === a.fuente)!.destino === null;
      if (libre) expect(proponerFuente(a.monto, a.fecha, semilla.movimientos, reservas), a.id).toBe(a.fuente);
      if (a.revision.reservaCupo) reservas.push({ rubro: a.rubro, proveedor: a.proveedor, monto: a.monto, fuente: a.fuente });
    }
  });
});

describe("proveedores", () => {
  it.each(casos.proveedores)("$id: límite, alertas y semáforo", (p) => {
    const e = r.proveedores.find((x) => x.id === p.id)!;
    expect(e.limite).toBe(p.esperado.limite);
    expect(e.comprometido).toBe(p.esperado.comprometido);
    expect(e.alertas).toEqual(p.esperado.alertas);
    expect(e.numeroAlertas).toBe(p.esperado.numeroAlertas);
    expect(e.semaforo).toBe(p.esperado.semaforo);
  });
  it("P11 tiene límite de 50 millones y P12 de 75 millones", () => {
    expect(r.proveedores.find((p) => p.id === "P11")!.limite).toBe(50_000_000);
    expect(r.proveedores.find((p) => p.id === "P12")!.limite).toBe(75_000_000);
  });
});

describe("asignaciones", () => {
  it.each(casos.asignaciones)("$id: $esperado.decision", (a) => {
    const x = r.asignaciones.find((y) => y.id === a.id)!;
    const v = x.revision;
    const e = a.esperado;
    expect({
      presupuestoLibre: v.presupuestoLibre, porcentajeBp: v.porcentajeBp, destino: v.destino, tope: v.tope, cabeTope: v.cabeTope,
      en054: v.en054, limite: v.limite, cabeLimite: v.cabeLimite, saldoFuente: v.saldoFuente, fuenteSirve: v.fuenteSirve,
      semaforo: x.semaforoProveedor, decision: x.decision, reservaCupo: v.reservaCupo,
    }).toEqual({
      presupuestoLibre: e.presupuestoLibre, porcentajeBp: e.porcentajeBp, destino: e.destino, tope: e.tope, cabeTope: e.cabeTope,
      en054: e.en054, limite: e.limite, cabeLimite: e.cabeLimite, saldoFuente: e.saldoFuente, fuenteSirve: e.fuenteSirve,
      semaforo: e.semaforo, decision: e.decision, reservaCupo: e.reservaCupo,
    });
    expect(quitarCop(v.porQue)).toBe(normalizarHoja(e.porQue));
  });
  it("A19 se bloquea porque M05 solo financia agua", () => {
    const a = r.asignaciones.find((x) => x.id === "A19")!;
    expect(a.decision).toBe("Bloqueada");
    expect(a.revision.porQue).toBe("La fuente M05 no sirve: solo financia Agua y saneamiento");
  });
});

describe("semáforo del proveedor en cada asignación, sin cambiar las anteriores", () => {
  // P01 con ingresos de 160 millones y sin contratos previos: Amarillo (sin trayectoria) con los 150 millones de A01.
  // Una asignación nueva de 20 millones lo lleva a 170, por encima de sus ingresos: tamaño atípico y queda en rojo.
  const p01 = { ...semilla.proveedores.find((p) => p.id === "P01")!, ingresos: 160_000_000, contratosPrevios: 0 };
  const nueva = { id: "A20", fecha: "2026-10-27", rubro: "Transporte y logística", proveedor: "P01", monto: 20_000_000, municipio: "Pereira", fuente: "M02" };
  const x = procesar({ ...semilla, proveedores: semilla.proveedores.map((p) => (p.id === "P01" ? p01 : p)), asignaciones: [...semilla.asignaciones, nueva] }, par);
  const asig = (id: string) => x.asignaciones.find((a) => a.id === id)!;
  it("la asignación que lo pone en rojo va a revisión; la anterior sigue Aprobada con el semáforo de su día", () => {
    expect(asig("A01")).toMatchObject({ semaforoProveedor: "Amarillo", decision: "Aprobada" });
    expect(asig("A20")).toMatchObject({ semaforoProveedor: "Rojo", decision: "En revisión" });
    expect(x.proveedores.find((p) => p.id === "P01")).toMatchObject({ semaforo: "Rojo", comprometido: 170_000_000 });
  });
  it("las facturas anteriores a la asignación no se vuelven «proveedor en rojo»", () => {
    for (const id of ["F02", "F05", "F14"]) expect(x.facturas.find((f) => f.id === id)!.evaluacion.alertas.proveedorRojo).toBe(false);
  });
  it("una factura del mismo día de la asignación ya la ve en rojo", () => {
    const f = { ...semilla.facturas.find((y) => y.id === "F02")!, id: "F99", numero: "CR-9999", cufe: "cufe-99", fecha: "2026-10-27" };
    const y = procesar({ ...semilla, proveedores: semilla.proveedores.map((p) => (p.id === "P01" ? p01 : p)), asignaciones: [...semilla.asignaciones, nueva], facturas: [...semilla.facturas, f] }, par);
    expect(y.facturas.find((z) => z.id === "F99")!.evaluacion.alertas.proveedorRojo).toBe(true);
  });
  it("una asignación bloqueada no suma para el semáforo", () => {
    const grande = { ...nueva, id: "A21", monto: 999_000_000 };
    const z = procesar({ ...semilla, proveedores: semilla.proveedores.map((p) => (p.id === "P01" ? p01 : p)), asignaciones: [...semilla.asignaciones, grande] }, par);
    expect(z.asignaciones.find((a) => a.id === "A21")).toMatchObject({ semaforoProveedor: "Amarillo", decision: "Bloqueada" });
  });
});

describe("facturas", () => {
  it.each(casos.facturas)("$id: $esperado.estado ($esperado.puntaje)", (f) => {
    const x = r.facturas.find((y) => y.id === f.id)!.evaluacion;
    const e = f.esperado;
    const alertas = Object.fromEntries(ALERTAS_FACTURA.filter((a) => a !== "noExisteDian").map((a) => [a, x.alertas[a]]));
    expect(x.valor).toBe(e.valor);
    expect(alertas).toEqual(e.alertas);
    expect(x.puntaje).toBe(e.puntaje);
    expect(x.semaforo).toBe(e.semaforo);
    expect(x.estado).toBe(e.estado);
    expect(x.explicacion).toBe(e.explicacion);
  });
  it("17 para pago por COP 399.000.000, 5 en revisión y 13 retenidas", () => {
    const de = (estado: string) => r.facturas.filter((f) => f.evaluacion.estado === estado);
    expect(de("Para pago").length).toBe(17);
    expect(de("Para pago").reduce((s, f) => s + f.evaluacion.valor, 0)).toBe(399_000_000);
    expect(de("En revisión").length).toBe(5);
    expect(de("Retenida").length).toBe(13);
  });
});

describe("rubros y cuadre", () => {
  it.each(casos.rubros)("$nombre: $esperado.estado", (rb) => {
    const fila = r.cuadre.filas.find((f) => f.nombre === rb.nombre)!;
    // Con los estados iniciales nada está pagado ni rechazado: el cuadre es el de la hoja.
    expect(fila).toMatchObject({ ...rb.esperado, pagado: 0, rechazado: 0 });
  });
  it("el cuadre total da 1.140 / 900 / 240 / 792,31 / 399 / 393,31 millones", () => {
    const t = r.cuadre.total;
    expect([t.tope, t.comprometido, t.saldo, t.facturado, t.paraPago, t.revisionORetenido]).toEqual([
      1_140_000_000, 900_000_000, 240_000_000, 792_310_000, 399_000_000, 393_310_000,
    ]);
    expect(t.porcentajeVigenteBp).toBe(10_000);
  });
  it("presupuesto vigente y libre", () => {
    expect(topeRubro("Reserva", semilla.movimientos, semilla.rubros, semilla.cambios).presupuestoLibre).toBe(casos.totales.presupuestoLibre);
    expect(r.cuadre.total.tope - r.cuadre.filas.reduce((s, f) => s + f.destino, 0)).toBe(casos.totales.presupuestoLibre);
  });
  it("el estado del rubro se revisa en orden: sobrecomprometido, bloqueado, en alerta, abierto", () => {
    expect(estadoRubro(101, 100, par)).toBe("Sobrecomprometido");
    expect(estadoRubro(100, 100, par)).toBe("Bloqueado");
    expect(estadoRubro(90, 100, par)).toBe("En alerta");
    expect(estadoRubro(89, 100, par)).toBe("Abierto");
  });
});
