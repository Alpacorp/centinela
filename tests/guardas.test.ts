// Guardas del flujo (doc 03, secciones 6 y 7): quién puede hacer qué, en qué estado y con qué motivo.
// Cada rechazo se comprueba por su mensaje, para que una guarda no pueda quitarse sin que una prueba falle.
import { describe, expect, it } from "vitest";
import { par } from "./cargar";
import {
  activarViaUrgente, decidirAsignacionEnRevision, decidirFacturaEnRevision, liberarRetenida, marcaViaUrgente, pedirSoporte,
  rechazarFactura, registrarPago, valorAGirar, reservaCupo, revisarViaUrgente, venceViaUrgente, viaUrgenteVencida,
  type AsignacionFlujo, type FacturaFlujo, type Resultado, type Usuario, type ViaUrgente,
} from "../lib/reglas";

const ci1: Usuario = { id: "ci-1", rol: "control_interno" };
const ci2: Usuario = { id: "ci-2", rol: "control_interno" };
const pagos: Usuario = { id: "pagos-1", rol: "pagos" };
const coord: Usuario = { id: "coord-1", rol: "coordinadora" };
const contratista: Usuario = { id: "contratista-PA", rol: "contratista" };
const T0 = "2026-12-13T08:00:00.000Z";
const T1 = "2026-12-13T09:30:00.000Z";

const factura = (o: Partial<FacturaFlujo> = {}): FacturaFlujo => ({
  id: "N1", estado: "Retenida", semaforo: "Rojo", cargadaPor: contratista.id, viaUrgente: null, recobroPendiente: false, ...o,
});
const via = (o: Partial<ViaUrgente> = {}): ViaUrgente => ({
  activadaPor: ci1.id, justificacion: "Agua para un albergue", activadaEn: T0, revisadaPor: null, revisadaEn: null, resultado: null, nota: null, ...o,
});
const error = <T,>(r: Resultado<T>) => (r.ok ? "sin error" : r.error);
const valor = <T,>(r: Resultado<T>): T => {
  if (!r.ok) throw new Error(r.error);
  return r.valor;
};
const decision = <T,>(r: Resultado<T>) => {
  if (!r.ok) throw new Error(r.error);
  return r.decision;
};

describe("vía urgente: activar", () => {
  it("solo control interno, nunca quien cargó, solo sobre Retenida, una sola vez y con justificación", () => {
    expect(error(activarViaUrgente(factura(), pagos, "Urgente", T0))).toBe("Solo control interno activa la vía urgente.");
    expect(error(activarViaUrgente(factura({ cargadaPor: ci1.id }), ci1, "Urgente", T0))).toBe("Separación de funciones: quien cargó la factura no activa su vía urgente.");
    for (const estado of ["En revisión", "Para pago", "Pagada", "Rechazada"] as const) {
      expect(error(activarViaUrgente(factura({ estado }), ci1, "Urgente", T0))).toBe("La vía urgente solo aplica a una factura Retenida.");
    }
    expect(error(activarViaUrgente(factura({ viaUrgente: via({ resultado: "rechazada" }) }), ci1, "Urgente", T0))).toBe("Esta factura ya pasó por la vía urgente.");
    expect(error(activarViaUrgente(factura(), ci1, "   ", T0))).toBe("La justificación es obligatoria y se publica.");
  });
  it("pasa a Para pago, conserva el semáforo y guarda quién, cuándo y por qué", () => {
    const r = activarViaUrgente(factura(), ci1, "  Agua para un albergue  ", T0);
    expect(valor(r)).toEqual(factura({ estado: "Para pago", viaUrgente: via() }));
    expect(decision(r)).toEqual({ objeto: "factura", id: "N1", accion: "activar_via_urgente", nota: "Agua para un albergue", quien: "ci-1", cuando: T0 });
  });
  it("la marca junto al estado dice en qué va", () => {
    expect(marcaViaUrgente(factura())).toBeNull();
    expect(marcaViaUrgente(factura({ viaUrgente: via() }))).toBe("Vía urgente");
    expect(marcaViaUrgente(factura({ viaUrgente: via({ resultado: "confirmada" }) }))).toBe("Vía urgente confirmada");
    expect(marcaViaUrgente(factura({ viaUrgente: via({ resultado: "rechazada" }) }))).toBe("Vía urgente rechazada");
  });
});

describe("vía urgente: revisar", () => {
  const enVia = (o: Partial<FacturaFlujo> = {}) => factura({ estado: "Para pago", viaUrgente: via(), ...o });
  it("la revisa otra persona de control interno, una sola vez", () => {
    expect(error(revisarViaUrgente(factura(), ci2, "confirmada", "", T1))).toBe("La factura no tiene vía urgente.");
    expect(error(revisarViaUrgente(enVia({ viaUrgente: via({ resultado: "confirmada" }) }), ci2, "rechazada", "", T1))).toBe("La vía urgente ya se revisó.");
    expect(error(revisarViaUrgente(enVia(), pagos, "confirmada", "", T1))).toBe("Solo control interno revisa la vía urgente.");
    expect(error(revisarViaUrgente(enVia(), coord, "confirmada", "", T1))).toBe("Solo control interno revisa la vía urgente.");
    expect(error(revisarViaUrgente(enVia(), ci1, "confirmada", "", T1))).toBe("Separación de funciones: quien activó la vía urgente no la revisa.");
  });
  it("confirmada: no cambia el estado, esté por pagar o ya pagada", () => {
    const r = revisarViaUrgente(enVia(), ci2, "confirmada", "Soportes al día", T1);
    expect(valor(r)).toEqual(enVia({ viaUrgente: via({ revisadaPor: "ci-2", revisadaEn: T1, resultado: "confirmada", nota: "Soportes al día" }) }));
    expect(decision(r)).toEqual({ objeto: "factura", id: "N1", accion: "revisar_via_urgente:confirmada", nota: "Soportes al día", quien: "ci-2", cuando: T1 });
    expect(valor(revisarViaUrgente(enVia({ estado: "Pagada" }), ci2, "confirmada", "", T1))).toMatchObject({ estado: "Pagada", recobroPendiente: false });
  });
  it("rechazada: vuelve a Retenida si no se pagó; si ya se pagó, queda con observación y recobro", () => {
    const antes = revisarViaUrgente(enVia(), ci2, "rechazada", "No era vital", T1);
    expect(valor(antes)).toMatchObject({ estado: "Retenida", recobroPendiente: false, viaUrgente: { resultado: "rechazada", nota: "No era vital" } });
    expect(decision(antes).accion).toBe("revisar_via_urgente:rechazada");
    const despues = valor(revisarViaUrgente(enVia({ estado: "Pagada" }), ci2, "rechazada", "No era vital", T1));
    expect(despues).toMatchObject({ estado: "Pagada con observación", recobroPendiente: true });
  });
  it("vence a las 48 horas: en la hora exacta todavía no, un milisegundo después sí", () => {
    const f = factura({ estado: "Para pago", viaUrgente: via() });
    expect(venceViaUrgente(via(), par)).toBe("2026-12-15T08:00:00.000Z");
    expect(venceViaUrgente(via(), { via_urgente_horas: 1 })).toBe("2026-12-13T09:00:00.000Z");
    expect(viaUrgenteVencida(f, "2026-12-15T08:00:00.000Z", par)).toBe(false);
    expect(viaUrgenteVencida(f, "2026-12-15T08:00:00.001Z", par)).toBe(true);
    expect(viaUrgenteVencida(factura(), "2027-01-01T00:00:00.000Z", par)).toBe(false);
    expect(viaUrgenteVencida(factura({ viaUrgente: via({ resultado: "confirmada" }) }), "2027-01-01T00:00:00.000Z", par)).toBe(false);
  });
});

describe("factura En revisión: aprobar, rechazar y pedir soporte", () => {
  const enRevision = (o: Partial<FacturaFlujo> = {}) => factura({ estado: "En revisión", semaforo: "Ámbar", ...o });
  it("decide control interno, nunca quien cargó, solo En revisión y siempre con nota", () => {
    expect(error(decidirFacturaEnRevision(enRevision(), pagos, "aprobar", "Ok", T0))).toBe("Solo control interno revisa alertas.");
    expect(error(decidirFacturaEnRevision(enRevision({ cargadaPor: ci1.id }), ci1, "aprobar", "Ok", T0))).toBe("Separación de funciones: quien cargó la factura no la revisa.");
    expect(error(decidirFacturaEnRevision(factura(), ci1, "aprobar", "Ok", T0))).toBe("La factura no está En revisión.");
    expect(error(decidirFacturaEnRevision(enRevision({ estado: "Para pago" }), ci1, "rechazar", "No", T0))).toBe("La factura no está En revisión.");
    expect(error(decidirFacturaEnRevision(enRevision(), ci1, "aprobar", " ", T0))).toBe("Aprobar una factura con alertas pide una nota.");
    expect(error(decidirFacturaEnRevision(enRevision(), ci1, "rechazar", "", T0))).toBe("El rechazo pide una nota.");
  });
  it("aprobada pasa a Para pago; rechazada, a Rechazada; la decisión guarda la nota", () => {
    const a = decidirFacturaEnRevision(enRevision(), ci1, "aprobar", "Precio justificado", T0);
    expect(valor(a)).toEqual(enRevision({ estado: "Para pago" }));
    expect(decision(a)).toEqual({ objeto: "factura", id: "N1", accion: "aprobar", nota: "Precio justificado", quien: "ci-1", cuando: T0 });
    const r = decidirFacturaEnRevision(enRevision(), ci2, "rechazar", "Sin soporte", T0);
    expect(valor(r)).toEqual(enRevision({ estado: "Rechazada" }));
    expect(decision(r)).toMatchObject({ accion: "rechazar", nota: "Sin soporte", quien: "ci-2" });
  });
  it("rechazar: control interno, con nota, solo En revisión o Retenida", () => {
    expect(error(rechazarFactura(factura(), coord, "No", T0))).toBe("Solo control interno rechaza facturas.");
    expect(error(rechazarFactura(factura({ cargadaPor: ci1.id }), ci1, "No", T0))).toBe("Separación de funciones: quien cargó la factura no la revisa.");
    expect(error(rechazarFactura(factura({ estado: "Para pago" }), ci1, "No", T0))).toBe("Solo se rechaza una factura En revisión o Retenida.");
    expect(error(rechazarFactura(factura({ estado: "Pagada" }), ci1, "No", T0))).toBe("Solo se rechaza una factura En revisión o Retenida.");
    expect(error(rechazarFactura(factura(), ci1, "  ", T0))).toBe("El rechazo pide una nota.");
    const r = rechazarFactura(factura(), ci1, "Repetida de N0", T0);
    expect(valor(r)).toEqual(factura({ estado: "Rechazada" }));
    expect(decision(r)).toEqual({ objeto: "factura", id: "N1", accion: "rechazar", nota: "Repetida de N0", quien: "ci-1", cuando: T0 });
    expect(valor(rechazarFactura(enRevision(), ci1, "No procede", T0)).estado).toBe("Rechazada");
  });
  it("pedir soporte: queda registrado y la factura sigue donde estaba", () => {
    expect(error(pedirSoporte(factura(), pagos, "Acta", T0))).toBe("Solo control interno pide soporte.");
    expect(error(pedirSoporte(factura({ cargadaPor: ci1.id }), ci1, "Acta", T0))).toBe("Separación de funciones: quien cargó la factura no la revisa.");
    expect(error(pedirSoporte(factura({ estado: "Para pago" }), ci1, "Acta", T0))).toBe("Solo se pide soporte de una factura En revisión o Retenida.");
    expect(error(pedirSoporte(factura(), ci1, "", T0))).toBe("Di qué soporte hace falta.");
    const r = pedirSoporte(enRevision(), ci1, "Nota crédito por 90 kits", T0);
    expect(valor(r)).toEqual(enRevision());
    expect(decision(r)).toEqual({ objeto: "factura", id: "N1", accion: "pedir_soporte", nota: "Nota crédito por 90 kits", quien: "ci-1", cuando: T0 });
    expect(valor(pedirSoporte(factura(), ci1, "Acta", T0)).estado).toBe("Retenida");
  });
});

describe("dos firmas y pago", () => {
  it("liberar pide control interno y pagos, dos personas distintas, ninguna la que cargó, y justificación", () => {
    expect(error(liberarRetenida(factura({ estado: "En revisión" }), ci1, pagos, "Ok", T0))).toBe("La factura no está Retenida.");
    expect(error(liberarRetenida(factura(), pagos, pagos, "Ok", T0))).toBe("La primera firma es de control interno.");
    expect(error(liberarRetenida(factura(), ci1, ci2, "Ok", T0))).toBe("La segunda firma es de quien aprueba pagos.");
    expect(error(liberarRetenida(factura(), ci1, { id: "ci-1", rol: "pagos" }, "Ok", T0))).toBe("Separación de funciones: las dos firmas son de personas distintas.");
    expect(error(liberarRetenida(factura({ cargadaPor: ci1.id }), ci1, pagos, "Ok", T0))).toBe("Separación de funciones: quien cargó la factura no la libera.");
    expect(error(liberarRetenida(factura({ cargadaPor: pagos.id }), ci1, pagos, "Ok", T0))).toBe("Separación de funciones: quien cargó la factura no la libera.");
    expect(error(liberarRetenida(factura(), ci1, pagos, " ", T0))).toBe("Liberar una factura retenida pide justificación.");
  });
  it("liberada pasa a Para pago; la decisión queda a nombre de quien puso la segunda firma y nombra a las dos", () => {
    const r = liberarRetenida(factura(), ci1, pagos, "Paz y salvo presentado", T0);
    expect(valor(r)).toEqual(factura({ estado: "Para pago" }));
    expect(decision(r)).toEqual({
      objeto: "factura", id: "N1", accion: "liberar", nota: "Paz y salvo presentado (firmas: ci-1, pagos-1)", quien: "pagos-1", cuando: T0,
    });
  });
  it("solo pagos paga, nunca quien cargó, y solo lo que está Para pago", () => {
    const lista = factura({ estado: "Para pago" });
    expect(error(registrarPago(lista, ci1, T0, 100, 100))).toBe("Solo el ordenador del gasto registra pagos.");
    expect(error(registrarPago(factura({ estado: "Para pago", cargadaPor: pagos.id }), pagos, T0, 100, 100))).toBe("Separación de funciones: quien cargó la factura no aprueba su pago.");
    for (const estado of ["Retenida", "En revisión", "Pagada", "Rechazada"] as const) {
      expect(error(registrarPago(factura({ estado }), pagos, T0, 100, 100))).toBe("Solo se paga una factura Para pago.");
    }
    const r = registrarPago(lista, pagos, T0, 1_000_000, 1_000_000);
    expect(valor(r)).toEqual(factura({ estado: "Pagada", girado: 1_000_000 }));
    expect(decision(r)).toEqual({ objeto: "factura", id: "N1", accion: "registrar_pago", nota: "Girado COP 1.000.000", quien: "pagos-1", cuando: T0 });
  });
  it("con entrega parcial gira menos que lo facturado y anota la nota crédito; nunca más, nunca cero", () => {
    const lista = factura({ estado: "Para pago" });
    const r = registrarPago(lista, pagos, T0, 700, 1_000);
    expect(valor(r)).toEqual(factura({ estado: "Pagada", girado: 700 }));
    expect(decision(r).nota).toBe("Girado COP 700, solo lo recibido · nota crédito pendiente por COP 300");
    expect(error(registrarPago(lista, pagos, T0, 1_001, 1_000))).toBe("Lo girado no puede pasar de lo facturado.");
    expect(error(registrarPago(lista, pagos, T0, 1.5, 1_000))).toBe("Lo girado no puede pasar de lo facturado.");
    expect(error(registrarPago(lista, pagos, T0, 1_000, 1_000.5))).toBe("Lo girado no puede pasar de lo facturado.");
    expect(error(registrarPago(lista, pagos, T0, 0, 1_000))).toBe("En terreno no se recibió nada: no hay qué girar. Pide la entrega o la nota crédito, o recházala.");
    expect(registrarPago(lista, pagos, T0, 1, 1).ok).toBe(true);
  });
  it("valorAGirar: lo recibido × precio si llegó menos; lo facturado si llegó todo o no hay constancia", () => {
    const base = { cantidad: 300, precioUnitario: 95_000 };
    expect(valorAGirar({ ...base, recibido: true, cantidadRecibida: 210 })).toBe(19_950_000);
    expect(valorAGirar({ ...base, recibido: true, cantidadRecibida: 300 })).toBe(28_500_000);
    expect(valorAGirar({ ...base, recibido: true, cantidadRecibida: 400 })).toBe(28_500_000);
    expect(valorAGirar({ ...base, recibido: true, cantidadRecibida: 0 })).toBe(0);
    expect(valorAGirar({ ...base, recibido: false, cantidadRecibida: null })).toBe(28_500_000);
    expect(valorAGirar({ ...base, recibido: false, cantidadRecibida: 10 })).toBe(28_500_000);
    expect(valorAGirar({ ...base, recibido: true, cantidadRecibida: null })).toBe(28_500_000);
  });
});

describe("asignación En revisión", () => {
  const a: AsignacionFlujo = { id: "X2", decision: "En revisión", asignadaPor: coord.id };
  it("la decide control interno, nunca quien asignó, y solo si está En revisión", () => {
    expect(error(decidirAsignacionEnRevision(a, coord, "aprobar", "Ok", T0))).toBe("Separación de funciones: quien asignó no decide la revisión.");
    expect(error(decidirAsignacionEnRevision(a, pagos, "aprobar", "Ok", T0))).toBe("Solo control interno decide una asignación En revisión.");
    expect(error(decidirAsignacionEnRevision({ ...a, asignadaPor: ci1.id }, ci1, "aprobar", "Ok", T0))).toBe("Separación de funciones: quien asignó no decide la revisión.");
    for (const d of ["Aprobada", "Bloqueada", "Rechazada"] as const) {
      expect(error(decidirAsignacionEnRevision({ ...a, decision: d }, ci1, "aprobar", "Ok", T0))).toBe("La asignación no está En revisión.");
    }
  });
  it("aprobada conserva el cupo; rechazada lo libera", () => {
    const ok = decidirAsignacionEnRevision(a, ci1, "aprobar", "Proveedor ya explicó la sanción", T0);
    expect(valor(ok)).toEqual({ ...a, decision: "Aprobada" });
    expect(decision(ok)).toEqual({ objeto: "asignacion", id: "X2", accion: "aprobar", nota: "Proveedor ya explicó la sanción", quien: "ci-1", cuando: T0 });
    const no = decidirAsignacionEnRevision(a, ci1, "rechazar", "No procede", T0);
    expect(valor(no)).toEqual({ ...a, decision: "Rechazada" });
    expect(decision(no).accion).toBe("rechazar");
    expect((["Aprobada", "En revisión", "Bloqueada", "Rechazada"] as const).map(reservaCupo)).toEqual([true, true, false, false]);
  });
});
