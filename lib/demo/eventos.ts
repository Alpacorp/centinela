// Las decisiones de la demo como eventos que solo se agregan (docs/05: tabla `decisiones`).
// El estado nunca se guarda: se reconstruye pasando los eventos, en orden, por el motor de reglas.
// Lo usan el navegador (respuesta inmediata) y el servidor (valida antes de guardar en Supabase).
import { z } from "zod";
import {
  activarViaUrgente, cuadreRubros, decidirAsignacionEnRevision, decidirFacturaEnRevision, liberarRetenida, pedirSoporte,
  procesar, rechazarFactura, registrarPago, reservaCupo, resumenAportes, revisarCambio, revisarMovimiento, revisarViaUrgente, valorAGirar,
  type AsignacionFlujo, type CambioPorcentaje, type Decision, type FacturaEntrada, type FacturaFlujo, type Movimiento, type Proveedor, type Reserva,
  type Resultado, type SolicitudAsignacion,
} from "@/lib/reglas";
import { HOY_DEMO, parametros, semilla } from "./datos";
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

/** Una firma: el nombre de quien firma y, si la dibujó, el trazo como camino SVG en una caja de 300 × 100. */
const esquemaFirma = z.object({ nombre: z.string().max(80), trazo: z.string().max(4000).regex(/^[ML0-9 ]*$/) });
export type Firma = z.infer<typeof esquemaFirma>;
export interface FirmasEntrega { entrega: Firma; recibe: Firma }

/** Lo que Centinela trajo de las fuentes al consultar el NIT. Lo que una fuente no dio va en `sinDato` y cuenta como alerta. */
const esquemaInscripcion = z.object({
  nit: z.string().regex(/^\d{6,15}$/), nombre: z.string().min(1).max(120), correo: z.string().max(120),
  fechaMatricula: fecha, ultimoAnoRenovado: z.number().int().min(0).max(2100), contratosPrevios: entero, sanciones: entero, ingresos: entero,
  ciiu: z.string().max(10), representanteServidor: z.boolean(), rutActivo: z.boolean(), beneficiariosFinales: z.boolean(), zonaAfectada: z.boolean(),
  origen: z.enum(["croma", "ejemplo"]), sinDato: z.array(z.string().max(60)).max(10),
  /** Requisito para inscribirse: ya estar registrada como proveedor en el SECOP. */
  enSecop: z.boolean(),
});
/** Quién inscribe un proveedor con su NIT (docs/03 §7, 13 de diciembre de 2026): la empresa misma (contratista),
 * o la coordinadora o control interno, que la validan y registran desde la vista de inscripciones. Pagos no:
 * quien paga no da de alta al proveedor. */
export const ROLES_INSCRIBEN: readonly string[] = ["contratista", "coordinadora", "control_interno"];
export const ERROR_ROL_INSCRIBE = "La inscripción la hacen el contratista, la coordinadora o control interno, con el NIT.";

export const REQUISITO_SECOP = "Para inscribirse, la empresa ya debe estar registrada como proveedor en el SECOP.";
export type DatosInscripcion = z.infer<typeof esquemaInscripcion>;
/** Un proveedor inscrito en la corrida: entra al padrón con las mismas reglas que los de la hoja. */
export type ProveedorInscrito = Proveedor & { nombre: string; correo: string; origen: "croma" | "ejemplo"; sinDato: string[]; enSecop: boolean; inscritoPor: string };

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
      /** La asignación que cobra: de ella salen el rubro y el municipio (doc 03, §4). */
      asignacion: z.string().max(10).optional(),
    }),
  }),
  // El acta de entrega lleva tres firmas: la del revisor, que es quien registra el evento, la del representante
  // del proveedor (entrega) y la de quien recibe por la comunidad. El trazo es opcional; el nombre no.
  z.object({ ...base, tipo: z.literal("confirmar_entrega"), id: z.string().max(10), cantidad: entero, observacion: texto, firmas: z.object({ entrega: esquemaFirma, recibe: esquemaFirma }) }),
  // Inscripción: el contratista se inscribe solo con el NIT y un correo; los datos salen de las fuentes.
  z.object({ ...base, tipo: z.literal("inscribir_proveedor"), proveedor: esquemaInscripcion }),
  // Presupuesto: entra o sale plata del fondo, se verifica un respaldo o se pasan puntos de un rubro a otro.
  z.object({
    ...base, tipo: z.literal("registrar_movimiento"),
    movimiento: z.object({
      tipo: z.enum(["Entrada", "Salida"]), monto: entero.min(1), actor: z.string().max(80), tipoActor: z.enum(["Público", "Cooperación", "Privado"]),
      respaldo: z.boolean(), destino: z.string().max(60).nullable(), descuentaDe: z.string().max(10).nullable(), soporte: texto,
    }),
  }),
  z.object({ ...base, tipo: z.literal("verificar_respaldo"), id: z.string().max(10), soporte: texto }),
  z.object({ ...base, tipo: z.literal("repartir"), cede: z.string().max(60), recibe: z.string().max(60), puntosBp: z.number().int().min(1).max(10_000), justificacion: texto }),
  z.object({ ...base, tipo: z.literal("revisar_reparto"), id: z.string().max(10), nota: texto }),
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
  entregas: Record<string, { cantidad: number; observacion: string; revisor: string; firmas: FirmasEntrega }>;
  /** Movimientos registrados en la corrida, con quién los registró y su soporte. */
  movimientos: (Movimiento & { registradoPor: string; soporte: string })[];
  /** Respaldos verificados después de registrar el aporte: desde esa fecha el aporte suma. */
  verificados: Record<string, { quien: string; fecha: string; soporte: string }>;
  /** Cambios de porcentaje aplicados en la corrida. */
  cambios: (CambioPorcentaje & { aplicadoPor: string; justificacion: string })[];
  /** La revisión posterior de cada cambio, por una segunda persona. */
  repartosRevisados: Record<string, { quien: string; nota: string }>;
  /** Proveedores inscritos en la corrida. */
  inscritos: ProveedorInscrito[];
}

/** El padrón: los proveedores de la hoja más los inscritos en la corrida. */
export const padronDe = (g: EstadoDemo): Proveedor[] => [...semilla.proveedores, ...g.inscritos];

export const ESTADO_INICIAL: EstadoDemo = {
  facturas: {}, asignaciones: {}, nuevas: [], liberaciones: [], decisiones: [], facturasNuevas: [], noExistenDian: [], entregas: {},
  movimientos: [], verificados: {}, cambios: [], repartosRevisados: {}, 
  inscritos: [],
};

/** Quién registró los movimientos y aplicó los cambios que ya trae la hoja de la demo. */
const DE_LA_HOJA = "coord-1";

/** Los movimientos del fondo: los de la hoja más los de la corrida. Un respaldo verificado después cuenta desde ese día. */
export function movimientosDe(g: EstadoDemo) {
  return [
    ...semilla.movimientos.map((m) => ({ ...m, registradoPor: DE_LA_HOJA, soporte: "", nuevo: false })),
    ...g.movimientos.map((m) => ({ ...m, nuevo: true })),
  ].map((m) => {
    const v = g.verificados[m.id];
    return { ...m, anunciado: m.fecha, fecha: v ? v.fecha : m.fecha, respaldoVerificado: m.respaldoVerificado || Boolean(v), verificadoPor: v?.quien ?? null, soporte: v?.soporte ?? m.soporte };
  });
}

/** Los cambios de porcentaje: los de la hoja más los de la corrida, con su revisión. */
export function cambiosDe(g: EstadoDemo) {
  return [
    ...semilla.cambios.map((c) => ({ ...c, aplicadoPor: DE_LA_HOJA, justificacion: "", nuevo: false })),
    ...g.cambios.map((c) => ({ ...c, nuevo: true })),
  ].map((c) => ({ ...c, revision: g.repartosRevisados[c.id] ?? null }));
}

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
  const movimientos = movimientosDe(g);
  const cambios = cambiosDe(g);
  const padron = padronDe(g);
  const r = procesar({ ...semilla, proveedores: padron, movimientos, cambios, asignaciones: [...semilla.asignaciones, ...g.nuevas], facturas: facturasEntrada }, parametros, {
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
    movimientos, semilla.rubros, cambios, reservas,
    // Lo pagado cuenta por lo girado: con una entrega parcial, solo lo recibido.
    facturas.map((f) => ({ rubro: f.rubro, valor: f.flujo.girado ?? f.evaluacion.valor, estado: f.flujo.estado })), parametros,
  );
  return { ...r, asignaciones, facturas, reservas, cuadre, movimientos, cambios, aportes: resumenAportes(movimientos, reservas), padron, inscritos: g.inscritos };
}

export type Calculo = ReturnType<typeof calcular>;
export type FacturaDemo = Calculo["facturas"][number];
export type AsignacionDemo = Calculo["asignaciones"][number];
export type MovimientoDemo = Calculo["movimientos"][number];
export type CambioDemo = Calculo["cambios"][number];
type Objeto = Decision["objeto"];

// ---------- Aplicar un evento ----------

export type Aplicado =
  | { ok: true; estado: EstadoDemo; objeto: Objeto; id: string; decision: Decision }
  | { ok: false; error: string };

const siguienteId = (letra: string, base: number, extra: number) => `${letra}${String(base + extra + 1).padStart(2, "0")}`;

/** Aplica un evento con las reglas del motor. `datos` se puede pasar si ya está calculado para `g`. */
export function aplicarEvento(g: EstadoDemo, e: Evento, datos: Calculo = calcular(g)): Aplicado {
  const usuario = usuarioPorId(e.quien);
  if (!usuario) return { ok: false, error: "Usuario de demo desconocido." };
  const t = e.cuando;
  const listo = (estado: EstadoDemo, objeto: Objeto, id: string, decision: Decision): Aplicado => ({
    ok: true, objeto, id, decision, estado: { ...estado, decisiones: [...estado.decisiones, decision] },
  });
  const conFlujo = <T,>(r: Resultado<T>, objeto: Objeto, id: string, cambio: (v: T) => EstadoDemo): Aplicado =>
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
        case "pagar": {
          // Ningún peso sale contra una orden que control interno no ha aprobado (asignación a un proveedor en rojo).
          const asig = f.asignacion ? datos.asignaciones.find((x) => x.id === f.asignacion) : undefined;
          if (asig && asig.decisionActual !== "Aprobada") {
            return { ok: false, error: `La asignación ${asig.id} está ${asig.decisionActual}: control interno debe aprobarla antes de pagar esta factura.` };
          }
          return conFlujo(registrarPago(f.flujo, usuario, t, valorAGirar(f), f.evaluacion.valor), "factura", e.id, (v) => guardar(v));
        }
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
          // Firma 2: pagos firma con su propia nota, para que no sea un sello sobre la de control interno.
          const propia = a.justificacion.trim();
          if (usuario.rol === "pagos" && (!propia || propia === pendiente.justificacion)) {
            return { ok: false, error: "La segunda firma pide tu propia nota: qué revisaste antes de liberar el pago." };
          }
          const revisa = usuarioPorId(pendiente.revisa)!;
          return conFlujo(liberarRetenida(f.flujo, revisa, usuario, `${pendiente.justificacion} · Pagos: ${propia}`, t), "factura", e.id,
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
      if (!padronDe(g).some((p) => p.id === s.proveedor)) return { ok: false, error: "Proveedor desconocido." };
      if (!semilla.municipios.some((m) => m.nombre === s.municipio)) return { ok: false, error: "Municipio desconocido." };
      if (!datos.movimientos.some((m) => m.id === s.fuente && m.tipo === "Entrada")) return { ok: false, error: "Fuente desconocida." };
      const id = siguienteId("A", semilla.asignaciones.length, g.nuevas.length);
      return listo({ ...g, nuevas: [...g.nuevas, { ...s, id, asignadaPor: usuario.id }] }, "asignacion", id,
        { objeto: "asignacion", id, accion: "asignar", nota: "", quien: usuario.id, cuando: t });
    }
    case "cargar_factura": {
      const f = e.factura;
      if (usuario.id !== cargadaPor(f.proveedor)) return { ok: false, error: "Cada contratista carga solo sus facturas." };
      const prov = padronDe(g).find((p) => p.id === f.proveedor);
      if (!prov || prov.nit !== f.nit) return { ok: false, error: "El NIT no corresponde al proveedor." };
      // La factura cobra una asignación del mismo proveedor que reservó cupo; el rubro y el municipio salen de ella.
      const asig = datos.asignaciones.find((x) => x.id === f.asignacion);
      if (!asig) return { ok: false, error: "Elige la asignación que cobra esta factura." };
      if (asig.proveedor !== f.proveedor) return { ok: false, error: "La asignación es de otro proveedor." };
      if (!asig.revision.reservaCupo || !reservaCupo(asig.decisionActual)) return { ok: false, error: `La asignación ${asig.id} no comprometió plata (${asig.decisionActual}): no se puede facturar contra ella.` };
      const ref = semilla.precios.find((p) => p.codigo === f.item);
      if (!ref) return { ok: false, error: "Ítem de referencia desconocido." };
      if (ref.rubro !== asig.rubro) return { ok: false, error: `El ítem ${ref.item} no es del rubro de la asignación (${asig.rubro}).` };
      const id = siguienteId("F", semilla.facturas.length, g.facturasNuevas.length);
      return listo({
        ...g,
        facturasNuevas: [...g.facturasNuevas, { ...f, rubro: asig.rubro, municipio: asig.municipio, asignacion: asig.id, id, recibido: false, cantidadRecibida: null }],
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
      const firmas: FirmasEntrega = { entrega: { nombre: (e.firmas?.entrega.nombre ?? "").trim(), trazo: e.firmas?.entrega.trazo ?? "" }, recibe: { nombre: (e.firmas?.recibe.nombre ?? "").trim(), trazo: e.firmas?.recibe.trazo ?? "" } };
      if (!firmas.entrega.nombre || !firmas.recibe.nombre) return { ok: false, error: "El acta necesita tres firmas: además de la tuya, falta la del representante del proveedor o la de quien recibe." };
      return listo({ ...g, entregas: { ...g.entregas, [e.id]: { cantidad: e.cantidad, observacion: obs, revisor: usuario.id, firmas } } }, "factura", e.id,
        { objeto: "factura", id: e.id, accion: "confirmar_entrega", nota: `${e.cantidad} de ${f.cantidad}${obs ? ` · ${obs}` : ""} · 3 firmas: revisor, ${firmas.entrega.nombre} (proveedor) y ${firmas.recibe.nombre} (comunidad)`, quien: usuario.id, cuando: t });
    }
    case "registrar_movimiento": {
      if (usuario.rol !== "coordinadora") return { ok: false, error: "Solo la coordinadora registra movimientos del fondo." };
      const m = e.movimiento;
      const soporte = m.soporte.trim();
      const aporte = m.tipo === "Salida" ? datos.movimientos.find((x) => x.id === m.descuentaDe && x.tipo === "Entrada") : undefined;
      // Una salida hereda el actor y el destino de su aporte, y siempre lleva soporte.
      const nuevo: Omit<Movimiento, "id"> = m.tipo === "Entrada"
        ? { fecha: HOY_DEMO, tipo: "Entrada", monto: m.monto, actor: m.actor.trim(), tipoActor: m.tipoActor, respaldoVerificado: m.respaldo, destino: m.destino, descuentaDe: null }
        : { fecha: HOY_DEMO, tipo: "Salida", monto: m.monto, actor: aporte?.actor ?? m.actor.trim(), tipoActor: aporte?.tipoActor ?? m.tipoActor, respaldoVerificado: true, destino: aporte?.destino ?? null, descuentaDe: m.descuentaDe };
      const motivo = revisarMovimiento(nuevo, datos.movimientos, semilla.rubros);
      if (motivo) return { ok: false, error: `${motivo}.` };
      if ((nuevo.respaldoVerificado || nuevo.tipo === "Salida") && !soporte) return { ok: false, error: "Escribe el soporte: el acto administrativo o el certificado de la transferencia." };
      const id = siguienteId("M", semilla.movimientos.length, g.movimientos.length);
      return listo({ ...g, movimientos: [...g.movimientos, { ...nuevo, id, registradoPor: usuario.id, soporte }] }, "movimiento", id,
        { objeto: "movimiento", id, accion: nuevo.tipo === "Entrada" ? "registrar_entrada" : "registrar_salida", nota: soporte, quien: usuario.id, cuando: t });
    }
    case "verificar_respaldo": {
      if (usuario.rol !== "control_interno" && usuario.rol !== "operador") return { ok: false, error: "El respaldo lo verifica control interno o el operador." };
      const m = datos.movimientos.find((x) => x.id === e.id);
      if (!m || m.tipo !== "Entrada") return { ok: false, error: "Aporte desconocido." };
      if (m.respaldoVerificado) return { ok: false, error: "El respaldo ya está verificado." };
      if (usuario.id === m.registradoPor) return { ok: false, error: "Separación de funciones: quien registró el aporte no verifica su respaldo." };
      const soporte = e.soporte.trim();
      if (!soporte) return { ok: false, error: "Escribe el soporte que verificaste: el acto administrativo o el certificado de la transferencia." };
      return listo({ ...g, verificados: { ...g.verificados, [e.id]: { quien: usuario.id, fecha: HOY_DEMO, soporte } } }, "movimiento", e.id,
        { objeto: "movimiento", id: e.id, accion: "verificar_respaldo", nota: soporte, quien: usuario.id, cuando: t });
    }
    case "repartir": {
      if (usuario.rol !== "coordinadora") return { ok: false, error: "Solo la coordinadora cambia los porcentajes entre rubros." };
      const justificacion = e.justificacion.trim();
      if (!justificacion) return { ok: false, error: "Cambiar los porcentajes pide justificación." };
      const cambio = { fecha: HOY_DEMO, cede: e.cede, recibe: e.recibe, puntosBp: e.puntosBp };
      const motivo = revisarCambio(cambio, semilla.rubros, datos.cambios);
      if (motivo) return { ok: false, error: `${motivo}.` };
      const id = siguienteId("C", semilla.cambios.length, g.cambios.length);
      return listo({ ...g, cambios: [...g.cambios, { ...cambio, id, aplicadoPor: usuario.id, justificacion }] }, "reparto", id,
        { objeto: "reparto", id, accion: "repartir", nota: justificacion, quien: usuario.id, cuando: t });
    }
    case "revisar_reparto": {
      if (usuario.rol !== "control_interno" && usuario.rol !== "operador") return { ok: false, error: "El cambio lo revisa control interno o el operador." };
      const c = datos.cambios.find((x) => x.id === e.id);
      if (!c) return { ok: false, error: "Cambio desconocido." };
      if (c.revision) return { ok: false, error: "El cambio ya está revisado." };
      if (usuario.id === c.aplicadoPor) return { ok: false, error: "Separación de funciones: quien aplicó el cambio no lo revisa." };
      return listo({ ...g, repartosRevisados: { ...g.repartosRevisados, [e.id]: { quien: usuario.id, nota: e.nota.trim() } } }, "reparto", e.id,
        { objeto: "reparto", id: e.id, accion: "revisar_reparto", nota: e.nota.trim(), quien: usuario.id, cuando: t });
    }
  }
  if (e.tipo === "inscribir_proveedor") {
    if (!ROLES_INSCRIBEN.includes(usuario.rol)) return { ok: false, error: ERROR_ROL_INSCRIBE };
    const p = e.proveedor;
    const nombre = p.nombre.trim(), correo = p.correo.trim();
    if (!nombre) return { ok: false, error: "Falta la razón social: el NIT debe aparecer en el RUES." };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return { ok: false, error: "Escribe un correo válido para los avisos." };
    if (padronDe(g).some((x) => x.nit === p.nit)) return { ok: false, error: "Ese NIT ya está inscrito." };
    if (!p.enSecop) return { ok: false, error: REQUISITO_SECOP };
    if (p.fechaMatricula > HOY_DEMO) return { ok: false, error: "La fecha de matrícula no puede ser futura." };
    const id = siguienteId("P", semilla.proveedores.length, g.inscritos.length);
    // La fecha de inscripción es la de hoy: quien llega tarde tiene un límite menor (doc 03, límite del proveedor).
    const nuevo: ProveedorInscrito = { ...p, id, nombre, correo, inscripcion: HOY_DEMO, inscritoPor: usuario.id };
    return listo({ ...g, inscritos: [...g.inscritos, nuevo] }, "proveedor", id,
      { objeto: "proveedor", id, accion: "inscribir", nota: `NIT ${p.nit} · ${p.origen === "croma" ? "consultado en fuentes oficiales" : "datos de ejemplo de la demo"}`, quien: usuario.id, cuando: t });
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
