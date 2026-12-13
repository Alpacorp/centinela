// Pruebas U1 a U8 de docs/07-casos-de-prueba.md.
import { describe, expect, it } from "vitest";
import { par, semilla } from "./cargar";
import {
  pedirSoporte, rechazarFactura,
  activarViaUrgente, decidirAsignacionEnRevision, liberarRetenida, marcaViaUrgente, procesar, registrarPago, reservaCupo,
  revisarViaUrgente, viaUrgenteVencida, type FacturaFlujo, type Usuario,
} from "../lib/reglas";

const ci1: Usuario = { id: "ci-1", rol: "control_interno" };
const ci2: Usuario = { id: "ci-2", rol: "control_interno" };
const pagos: Usuario = { id: "pagos-1", rol: "pagos" };
const coord: Usuario = { id: "coord-1", rol: "coordinadora" };
const contratista: Usuario = { id: "contratista-p05", rol: "contratista" };

const base = procesar(semilla, par);
const ev = (id: string) => base.facturas.find((f) => f.id === id)!.evaluacion;
const retenida = (): FacturaFlujo => ({
  id: "F35", estado: ev("F35").estado as FacturaFlujo["estado"], semaforo: ev("F35").semaforo, cargadaPor: contratista.id,
  viaUrgente: null, recobroPendiente: false,
});
const T0 = "2026-12-13T08:00:00.000Z";

const ok = <T,>(x: { ok: true; valor: T } | { ok: false; error: string }): T => {
  if (!x.ok) throw new Error(x.error);
  return x.valor;
};

describe("DIAN", () => {
  it("U1: F01 con un CUFE que la DIAN no reconoce suma 100 y queda Retenida", () => {
    expect(ev("F01").puntaje).toBe(0);
    const x = procesar(semilla, par, { existeEnDian: (cufe) => cufe !== semilla.facturas[0].cufe });
    const f = x.facturas.find((y) => y.id === "F01")!.evaluacion;
    expect(f.alertas.noExisteDian).toBe(true);
    expect(f.puntaje).toBe(100);
    expect(f.estado).toBe("Retenida");
  });
  it("U2: con la DIAN simulada ninguna de las 35 suma por «no existe en la DIAN»", () => {
    const x = procesar(semilla, par, { existeEnDian: () => true });
    expect(x.facturas.every((f) => !f.evaluacion.alertas.noExisteDian)).toBe(true);
    expect(x.facturas.map((f) => f.evaluacion.puntaje)).toEqual(base.facturas.map((f) => f.evaluacion.puntaje));
  });
});

describe("vía urgente", () => {
  it("U3: control interno la activa sobre una Retenida: pasa a Para pago con marca, sigue en rojo", () => {
    expect(retenida().estado).toBe("Retenida");
    const f = ok(activarViaUrgente(retenida(), ci1, "Kits de aseo para albergue con brote", T0));
    expect(f.estado).toBe("Para pago");
    expect(marcaViaUrgente(f)).toBe("Vía urgente");
    expect(f.viaUrgente?.justificacion).toBe("Kits de aseo para albergue con brote");
    expect(f.semaforo).toBe("Rojo");
  });
  it("U4: otra persona de control interno la confirma", () => {
    const f = ok(activarViaUrgente(retenida(), ci1, "Vital", T0));
    const g = ok(revisarViaUrgente(f, ci2, "confirmada", "Soportes completos", T0));
    expect(marcaViaUrgente(g)).toBe("Vía urgente confirmada");
    expect(g.estado).toBe("Para pago");
  });
  it("U5: la revisión rechaza una ya pagada: Pagada con observación y recobro; el pago no se borra", () => {
    const f = ok(activarViaUrgente(retenida(), ci1, "Vital", T0));
    const pagada = ok(registrarPago(f, pagos, T0, 1_000, 1_000));
    const g = ok(revisarViaUrgente(pagada, ci2, "rechazada", "No se entregó lo facturado", T0));
    expect(g.estado).toBe("Pagada con observación");
    expect(g.recobroPendiente).toBe(true);
  });
  it("si se rechaza antes del pago, vuelve a Retenida", () => {
    const f = ok(activarViaUrgente(retenida(), ci1, "Vital", T0));
    expect(ok(revisarViaUrgente(f, ci2, "rechazada", "Sin soporte", T0)).estado).toBe("Retenida");
  });
  it("U6: quien la activó no puede revisarla", () => {
    const f = ok(activarViaUrgente(retenida(), ci1, "Vital", T0));
    const x = revisarViaUrgente(f, ci1, "confirmada", "", T0);
    expect(x.ok).toBe(false);
    if (!x.ok) expect(x.error).toMatch(/Separación de funciones/);
  });
  it("quien cargó la factura no activa su vía urgente, y hace falta justificación", () => {
    expect(activarViaUrgente(retenida(), { id: contratista.id, rol: "control_interno" }, "x", T0).ok).toBe(false);
    expect(activarViaUrgente(retenida(), ci1, "  ", T0).ok).toBe(false);
    expect(activarViaUrgente(retenida(), coord, "x", T0).ok).toBe(false);
  });
  it("vence a las 48 horas sin revisión", () => {
    const f = ok(activarViaUrgente(retenida(), ci1, "Vital", T0));
    expect(viaUrgenteVencida(f, "2026-12-15T08:00:00.000Z", par)).toBe(false);
    expect(viaUrgenteVencida(f, "2026-12-15T08:00:01.000Z", par)).toBe(true);
  });
});

describe("firmas", () => {
  it("liberar una retenida pide control interno y pagos, dos personas distintas de quien cargó", () => {
    expect(ok(liberarRetenida(retenida(), ci1, pagos, "Nota crédito recibida", T0)).estado).toBe("Para pago");
    expect(liberarRetenida(retenida(), ci1, ci2, "x", T0).ok).toBe(false);
    expect(liberarRetenida(retenida(), ci1, { id: contratista.id, rol: "pagos" }, "x", T0).ok).toBe(false);
  });
  it("quien cargó la factura no aprueba su pago", () => {
    const f = { ...retenida(), estado: "Para pago" as const };
    expect(registrarPago(f, { id: contratista.id, rol: "pagos" }, T0, 1_000, 1_000).ok).toBe(false);
  });
});

describe("asignación En revisión", () => {
  const a06 = base.asignaciones.find((a) => a.id === "A06")!;
  const flujo = { id: "A06", decision: a06.decision, asignadaPor: coord.id };
  it("A06 está En revisión y ya reserva cupo", () => {
    expect(a06.decision).toBe("En revisión");
    expect(reservaCupo(a06.decision)).toBe(true);
  });
  it("U7: control interno aprueba A06: queda Aprobada y el cupo sigue reservado", () => {
    const a = ok(decidirAsignacionEnRevision(flujo, ci1, "aprobar", "Proveedor revisado", T0));
    expect(a.decision).toBe("Aprobada");
    expect(reservaCupo(a.decision)).toBe(true);
  });
  it("U8: la coordinadora que asignó no puede decidir A06", () => {
    const x = decidirAsignacionEnRevision(flujo, { id: coord.id, rol: "control_interno" }, "aprobar", "", T0);
    expect(x.ok).toBe(false);
    expect(decidirAsignacionEnRevision(flujo, coord, "aprobar", "", T0).ok).toBe(false);
  });
});

describe("rechazo y soporte", () => {
  it("control interno rechaza una retenida con nota; sin nota no", () => {
    expect(ok(rechazarFactura(retenida(), ci1, "Precio sin justificar", T0)).estado).toBe("Rechazada");
    expect(rechazarFactura(retenida(), ci1, " ", T0).ok).toBe(false);
    expect(rechazarFactura(retenida(), { id: contratista.id, rol: "control_interno" }, "x", T0).ok).toBe(false);
  });
  it("pedir soporte queda registrado y no cambia el estado", () => {
    const x = pedirSoporte(retenida(), ci1, "Nota crédito por 90 kits", T0);
    expect(x.ok).toBe(true);
    if (x.ok) {
      expect(x.valor.estado).toBe("Retenida");
      expect(x.decision.accion).toBe("pedir_soporte");
    }
  });
  it("una asignación rechazada libera cupo y saldo sin cambiar las decisiones ya tomadas", () => {
    const n = semilla.asignaciones.length;
    const x = procesar(semilla, par, { rechazadas: new Map([["A06", n]]) });
    const salud = (y: typeof base) => y.cuadre.filas.find((f) => f.nombre === "Salud")!.comprometido;
    expect(salud(base) - salud(x)).toBe(170_000_000);
    expect(x.aportes.find((a) => a.id === "M01")!.saldo).toBe(170_000_000);
    expect(x.asignaciones.map((a) => a.decision)).toEqual(base.asignaciones.map((a) => a.decision));
  });
  it("una asignación nueva después del rechazo ya ve el cupo libre", () => {
    const n = semilla.asignaciones.length;
    const nueva = { id: "A20", fecha: "2026-10-27", rubro: "Salud", proveedor: "P06", monto: 100_000_000, municipio: "Cali", fuente: "M01" };
    const antes = procesar({ ...semilla, asignaciones: [...semilla.asignaciones, nueva] }, par);
    const despues = procesar({ ...semilla, asignaciones: [...semilla.asignaciones, nueva] }, par, { rechazadas: new Map([["A06", n]]) });
    expect(antes.asignaciones.at(-1)!.decision).toBe("Bloqueada");
    expect(despues.asignaciones.at(-1)!.revision.cabeTope).toBe(true);
  });
});
