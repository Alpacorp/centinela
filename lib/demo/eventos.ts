// Las decisiones de la demo como eventos que solo se agregan (docs/05: tabla `decisiones`).
// El estado nunca se guarda: se reconstruye pasando los eventos, en orden, por el motor de reglas.
// Lo usan el navegador (respuesta inmediata) y el servidor (valida antes de guardar en Supabase).
import { z } from "zod";
import {
  activarViaUrgente, cuadreRubros, decidirAsignacionEnRevision, decidirFacturaEnRevision, liberarRetenida, pedirSoporte,
  procesar, rechazarFactura, registrarPago, reservaCupo, resumenAportes, revisarViaUrgente,
  type AsignacionFlujo, type Decision, type FacturaEntrada, type FacturaFlujo, type Reserva, type Resultado, type SolicitudAsignacion,
} from "@/lib/reglas";
import { parametros, semilla } from "./datos";
import { cargadaPor, usuarioPorId } from "./usuarios";

// ---------- Forma de los eventos ----------

const texto = z.string().max(500);
const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const entero = z.number().int().min(0).max(1e13);

const accionFactura = z.discriminatedUnion("tipo", [
  z.object({ tipo: z.enum(["aprobar", "rechazar", "soporte"]), nota: texto }),
  z.object({ tipo: z.literal("via_urgente"), justificacion: texto }),
  z.object({ tipo: z.literal("revisar_via_urgente"), resultado: z.enum(["confirmada", "rechazada"]), nota: texto }),
  z.object({ tipo: z.literal("firmar_liberacion"), justificacion: texto }),
  z.object({ tipo: z.literal("pagar") }),
]);

const base = { quien: z.string().max(40), cuando: z.iso.datetime() };

export const esquemaEvento = z.discriminatedUnion("tipo", [
  z.object({ ...base, tipo: z.literal("factura"), id: z.string().max(10), accion: accionFactura }),
  z.object({ ...base, tipo: z.literal("decidir_asignacion"), id: z.string().max(10), accion: z.enum(["aprobar", "rechazar"]), nota: texto }),
  z.object({
    ...base, tipo: z.literal("asignar"),
    solicitud: z.object({ fecha, rubro: z.string().max(60), proveedor: z.string().max(10), monto: entero.min(1), municipio: z.string().max(60), fuente: z.string().max(10) }),
  }),
  z.object({
    ...base, tipo: z.literal("cargar_factura"), existeEnDian: z.boolean(),
    factura: z.object({
      fecha, proveedor: z.string().max(10), nit: z.string().max(20), numero: z.string().max(30), rubro: z.string().max(60),
      item: z.string().max(10), cantidad: entero.min(1), precioUnitario: entero.min(1), municipio: z.string().max(60),
      entidad: z.string().max(80), cufe: z.string().min(1).max(120),
    }),
  }),
  z.object({ ...base, tipo: z.literal("confirmar_entrega"), id: z.string().max(10), cantidad: entero, observacion: texto }),
]);

export type Evento = z.infer<typeof esquemaEvento>;
/** Un evento sin quién ni cuándo (los pone quien lo ejecuta). */
export type EventoSinFirma = Evento extends infer E ? (E extends Evento ? Omit<E, "quien" | "cuando"> : never) : never;
export type AccionFactura = z.infer<typeof accionFactura>;

// ---------- Estado reconstruido ----------

export interface Liberacion {
  factura: string;
  revisa: string;
  justificacion: string;
  cuando: string;
}

export interface EstadoDemo {
  facturas: Record<string, FacturaFlujo>;
  asignaciones: Record<string, { decision: AsignacionFlujo["decision"]; liberadaDesde?: number }>;
  nuevas: (SolicitudAsignacion & { asignadaPor: string })[];
  liberaciones: Liberacion[];
  /** Bitácora legible de lo decidido, con quién y cuándo. */
  decisiones: Decision[];
  facturasNuevas: FacturaEntrada[];
  /** CUFE que la DIAN simulada no reconoce (se elige al cargar). */
  noExistenDian: string[];
  entregas: Record<string, { cantidad: number; observacion: string; revisor: string }>;
}

export const ESTADO_INICIAL: EstadoDemo = {
  facturas: {}, asignaciones: {}, nuevas: [], liberaciones: [], decisiones: [], facturasNuevas: [], noExistenDian: [], entregas: {},
};

export function calcular(g: EstadoDemo) {
  const rechazadas = new Map(
    Object.entries(g.asignaciones)
      .filter(([, v]) => v.decision === "Rechazada")
      .map(([id, v]) => [id, v.liberadaDesde ?? Number.MAX_SAFE_INTEGER] as [string, number]),
  );
  const facturasEntrada = [...semilla.facturas, ...g.facturasNuevas].map((f) => {
    const e = g.entregas[f.id];
    return e ? { ...f, recibido: true, cantidadRecibida: e.cantidad } : f;
  });
  const noExisten = new Set(g.noExistenDian);
  const r = procesar({ ...semilla, asignaciones: [...semilla.asignaciones, ...g.nuevas], facturas: facturasEntrada }, parametros, {
    rechazadas, existeEnDian: (cufe) => !noExisten.has(cufe),
  });
  const asignaciones = r.asignaciones.map((a) => ({
    ...a,
    decisionActual: (g.asignaciones[a.id]?.decision ?? a.decision) as AsignacionFlujo["decision"],
    asignadaPor: g.nuevas.find((n) => n.id === a.id)?.asignadaPor ?? "coord-1",
  }));
  const facturas = r.facturas.map((f) => {
    const flujo: FacturaFlujo = g.facturas[f.id] ?? {
      id: f.id, estado: f.evaluacion.estado, semaforo: f.evaluacion.semaforo, cargadaPor: cargadaPor(f.proveedor),
      viaUrgente: null, recobroPendiente: false,
    };
    return { ...f, flujo };
  });
  const reservas: Reserva[] = asignaciones
    .filter((a) => a.revision.reservaCupo && reservaCupo(a.decisionActual))
    .map((a) => ({ rubro: a.rubro, proveedor: a.proveedor, monto: a.monto, fuente: a.fuente }));
  const cuadre = cuadreRubros(
    semilla.movimientos, semilla.rubros, semilla.cambios, reservas,
    facturas.map((f) => ({ rubro: f.rubro, valor: f.evaluacion.valor, estado: f.flujo.estado })), parametros,
  );
  return { ...r, asignaciones, facturas, reservas, cuadre, aportes: resumenAportes(semilla.movimientos, reservas) };
}

export type Calculo = ReturnType<typeof calcular>;
export type FacturaDemo = Calculo["facturas"][number];
export type AsignacionDemo = Calculo["asignaciones"][number];

// ---------- Aplicar un evento ----------

export type Aplicado =
  | { ok: true; estado: EstadoDemo; objeto: "factura" | "asignacion"; id: string; decision: Decision }
  | { ok: false; error: string };

const siguienteId = (letra: string, base: number, extra: number) => `${letra}${String(base + extra + 1).padStart(2, "0")}`;

/** Aplica un evento con las reglas del motor. `datos` se puede pasar si ya está calculado para `g`. */
export function aplicarEvento(g: EstadoDemo, e: Evento, datos: Calculo = calcular(g)): Aplicado {
  const usuario = usuarioPorId(e.quien);
  if (!usuario) return { ok: false, error: "Usuario de demo desconocido." };
  const t = e.cuando;
  const listo = (estado: EstadoDemo, objeto: "factura" | "asignacion", id: string, decision: Decision): Aplicado => ({
    ok: true, objeto, id, decision, estado: { ...estado, decisiones: [...estado.decisiones, decision] },
  });
  const conFlujo = <T,>(r: Resultado<T>, objeto: "factura" | "asignacion", id: string, cambio: (v: T) => EstadoDemo): Aplicado =>
    r.ok ? listo(cambio(r.valor), objeto, id, r.decision) : { ok: false, error: r.error };

  switch (e.tipo) {
    case "factura": {
      const f = datos.facturas.find((x) => x.id === e.id);
      if (!f) return { ok: false, error: "Factura desconocida." };
      const a = e.accion;
      const guardar = (v: FacturaFlujo, extra: Partial<EstadoDemo> = {}): EstadoDemo => ({ ...g, ...extra, facturas: { ...g.facturas, [e.id]: v } });
      switch (a.tipo) {
        case "aprobar": return conFlujo(decidirFacturaEnRevision(f.flujo, usuario, "aprobar", a.nota, t), "factura", e.id, (v) => guardar(v));
        case "rechazar": return conFlujo(rechazarFactura(f.flujo, usuario, a.nota, t), "factura", e.id, (v) => guardar(v));
        case "soporte": return conFlujo(pedirSoporte(f.flujo, usuario, a.nota, t), "factura", e.id, (v) => guardar(v));
        case "via_urgente": return conFlujo(activarViaUrgente(f.flujo, usuario, a.justificacion, t), "factura", e.id, (v) => guardar(v));
        case "revisar_via_urgente": return conFlujo(revisarViaUrgente(f.flujo, usuario, a.resultado, a.nota, t), "factura", e.id, (v) => guardar(v));
        case "pagar": return conFlujo(registrarPago(f.flujo, usuario, t), "factura", e.id, (v) => guardar(v));
        case "firmar_liberacion": {
          const pendiente = g.liberaciones.find((l) => l.factura === e.id);
          if (!pendiente) {
            // Firma 1: control interno. La 2 la pone pagos con liberarRetenida.
            if (usuario.rol !== "control_interno") return { ok: false, error: "La primera firma es de control interno." };
            if (usuario.id === f.flujo.cargadaPor) return { ok: false, error: "Separación de funciones: quien cargó la factura no la libera." };
            if (f.flujo.estado !== "Retenida") return { ok: false, error: "La factura no está Retenida." };
            const j = a.justificacion.trim();
            if (!j) return { ok: false, error: "Liberar una factura retenida pide justificación." };
            return listo({ ...g, liberaciones: [...g.liberaciones, { factura: e.id, revisa: usuario.id, justificacion: j, cuando: t }] },
              "factura", e.id, { objeto: "factura", id: e.id, accion: "liberar:firma_1", nota: j, quien: usuario.id, cuando: t });
          }
          const revisa = usuarioPorId(pendiente.revisa)!;
          return conFlujo(liberarRetenida(f.flujo, revisa, usuario, pendiente.justificacion, t), "factura", e.id,
            (v) => guardar(v, { liberaciones: g.liberaciones.filter((l) => l.factura !== e.id) }));
        }
      }
      break;
    }
    case "decidir_asignacion": {
      const a = datos.asignaciones.find((x) => x.id === e.id);
      if (!a) return { ok: false, error: "Asignación desconocida." };
      const flujo: AsignacionFlujo = { id: e.id, decision: a.decisionActual, asignadaPor: a.asignadaPor };
      return conFlujo(decidirAsignacionEnRevision(flujo, usuario, e.accion, e.nota, t), "asignacion", e.id, (v) => ({
        ...g,
        asignaciones: { ...g.asignaciones, [e.id]: { decision: v.decision, liberadaDesde: semilla.asignaciones.length + g.nuevas.length } },
      }));
    }
    case "asignar": {
      if (usuario.rol !== "coordinadora") return { ok: false, error: "Solo la coordinadora asigna." };
      const s = e.solicitud;
      if (!semilla.rubros.some((r) => r.nombre === s.rubro)) return { ok: false, error: "Rubro desconocido." };
      if (!semilla.proveedores.some((p) => p.id === s.proveedor)) return { ok: false, error: "Proveedor desconocido." };
      if (!semilla.municipios.some((m) => m.nombre === s.municipio)) return { ok: false, error: "Municipio desconocido." };
      if (!semilla.movimientos.some((m) => m.id === s.fuente && m.tipo === "Entrada")) return { ok: false, error: "Fuente desconocida." };
      const id = siguienteId("A", semilla.asignaciones.length, g.nuevas.length);
      return listo({ ...g, nuevas: [...g.nuevas, { ...s, id, asignadaPor: usuario.id }] }, "asignacion", id,
        { objeto: "asignacion", id, accion: "asignar", nota: "", quien: usuario.id, cuando: t });
    }
    case "cargar_factura": {
      const f = e.factura;
      if (usuario.id !== cargadaPor(f.proveedor)) return { ok: false, error: "Cada contratista carga solo sus facturas." };
      const prov = semilla.proveedores.find((p) => p.id === f.proveedor);
      if (!prov || prov.nit !== f.nit) return { ok: false, error: "El NIT no corresponde al proveedor." };
      if (!semilla.precios.some((p) => p.codigo === f.item)) return { ok: false, error: "Ítem de referencia desconocido." };
      const id = siguienteId("F", semilla.facturas.length, g.facturasNuevas.length);
      return listo({
        ...g,
        facturasNuevas: [...g.facturasNuevas, { ...f, id, recibido: false, cantidadRecibida: null }],
        noExistenDian: e.existeEnDian ? g.noExistenDian : [...g.noExistenDian, f.cufe],
      }, "factura", id, { objeto: "factura", id, accion: "cargar", nota: `CUFE ${f.cufe}`, quien: usuario.id, cuando: t });
    }
    case "confirmar_entrega": {
      if (usuario.rol !== "revisor") return { ok: false, error: "Solo el revisor en terreno confirma la entrega." };
      const f = datos.facturas.find((x) => x.id === e.id);
      if (!f) return { ok: false, error: "Factura desconocida." };
      if (usuario.id === f.flujo.cargadaPor) return { ok: false, error: "Separación de funciones: el contratista no confirma su propia entrega." };
      if (g.entregas[e.id] || f.recibido) return { ok: false, error: "La entrega ya está confirmada." };
      if (e.cantidad > f.cantidad) return { ok: false, error: "La cantidad recibida no puede pasar de la facturada." };
      const obs = e.observacion.trim();
      if (e.cantidad < f.cantidad && !obs) return { ok: false, error: "Si falta algo, escribe la observación." };
      return listo({ ...g, entregas: { ...g.entregas, [e.id]: { cantidad: e.cantidad, observacion: obs, revisor: usuario.id } } }, "factura", e.id,
        { objeto: "factura", id: e.id, accion: "confirmar_entrega", nota: `${e.cantidad} de ${f.cantidad}${obs ? ` · ${obs}` : ""}`, quien: usuario.id, cuando: t });
    }
  }
  return { ok: false, error: "Evento desconocido." };
}

/** Rehace el estado desde cero. Si un evento guardado ya no pasa las reglas, se detiene y lo dice. */
export function reconstruir(eventos: readonly Evento[]): { estado: EstadoDemo; error: string | null; aplicados: number } {
  let estado = ESTADO_INICIAL;
  for (let i = 0; i < eventos.length; i++) {
    const r = aplicarEvento(estado, eventos[i]);
    if (!r.ok) return { estado, error: `Evento ${i + 1}: ${r.error}`, aplicados: i };
    estado = r.estado;
  }
  return { estado, error: null, aplicados: eventos.length };
}
