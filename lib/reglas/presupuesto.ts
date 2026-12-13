// Presupuesto, rubros, fuentes y cuadre (doc 03, sección 1 y paso 5 de la sección 3).
import { aplicarBp, BP } from "./numeros";
import type { CambioPorcentaje, EstadoRubro, Movimiento, Parametros, Rubro } from "./tipos";

/** Lo que el movimiento suma o resta al presupuesto. Sin respaldo verificado no cuenta. */
export function cuentaEnPresupuesto(m: Movimiento): number {
  if (!m.respaldoVerificado) return 0;
  return m.tipo === "Salida" ? -m.monto : m.monto;
}

/** Los recursos públicos se registran por obligación; cooperación y privados, de forma voluntaria. */
export function registro(m: Movimiento): "Obligatorio" | "Voluntario" {
  return m.tipoActor === "Público" ? "Obligatorio" : "Voluntario";
}

const hasta = (fecha?: string) => (m: { fecha: string }) => fecha === undefined || m.fecha <= fecha;

export function presupuestoVigente(movs: Movimiento[], fecha?: string): number {
  return movs.filter(hasta(fecha)).reduce((s, m) => s + cuentaEnPresupuesto(m), 0);
}

/** Lo que se reparte por porcentaje: entradas y salidas libres. */
export function presupuestoLibre(movs: Movimiento[], fecha?: string): number {
  return movs.filter(hasta(fecha)).filter((m) => m.destino === null).reduce((s, m) => s + cuentaEnPresupuesto(m), 0);
}

export function aportesConDestino(rubro: string, movs: Movimiento[], fecha?: string): number {
  return movs.filter(hasta(fecha)).filter((m) => m.destino === rubro).reduce((s, m) => s + cuentaEnPresupuesto(m), 0);
}

/** Porcentaje inicial más los cambios con fecha hasta la indicada, en puntos básicos. */
export function porcentajeVigenteBp(rubro: string, rubros: Rubro[], cambios: CambioPorcentaje[], fecha?: string): number {
  const r = rubros.find((x) => x.nombre === rubro);
  if (!r) throw new Error(`Rubro desconocido: ${rubro}`);
  return cambios.filter(hasta(fecha)).reduce(
    (p, c) => p + (c.recibe === rubro ? c.puntosBp : 0) - (c.cede === rubro ? c.puntosBp : 0),
    r.porcentajeInicialBp,
  );
}

export interface CalculoTope {
  presupuestoLibre: number;
  porcentajeBp: number;
  destino: number;
  tope: number;
}

/** Tope = porcentaje vigente × presupuesto libre (redondeado al peso) + aportes con destino al rubro. */
export function topeRubro(rubro: string, movs: Movimiento[], rubros: Rubro[], cambios: CambioPorcentaje[], fecha?: string): CalculoTope {
  const libre = presupuestoLibre(movs, fecha);
  const porcentajeBp = porcentajeVigenteBp(rubro, rubros, cambios, fecha);
  const destino = aportesConDestino(rubro, movs, fecha);
  return { presupuestoLibre: libre, porcentajeBp, destino, tope: aplicarBp(libre, porcentajeBp) + destino };
}

/** Lo mínimo que se necesita de una asignación que ya reservó cupo. */
export interface Reserva {
  rubro: string;
  proveedor: string;
  monto: number;
  fuente: string;
}

/** Saldo de un aporte = lo que cuenta − salidas que se descuentan de él hasta la fecha − asignaciones que lo usaron. */
export function saldoFuente(fuente: string, fecha: string | undefined, movs: Movimiento[], reservas: Reserva[]): number {
  const m = movs.find((x) => x.id === fuente);
  if (!m) throw new Error(`Movimiento desconocido: ${fuente}`);
  const salidas = movs.filter(hasta(fecha)).filter((x) => x.descuentaDe === fuente).reduce((s, x) => s + cuentaEnPresupuesto(x), 0);
  const asignado = reservas.filter((r) => r.fuente === fuente).reduce((s, r) => s + r.monto, 0);
  return cuentaEnPresupuesto(m) + salidas - asignado;
}

export type MotivoFuente = "no_ha_llegado" | "destino" | "saldo";

export interface RevisionFuente {
  sirve: boolean;
  saldo: number;
  motivo: MotivoFuente | null;
  destino: string | null;
}

export function revisarFuente(fuente: string, rubro: string, monto: number, fecha: string, movs: Movimiento[], reservas: Reserva[]): RevisionFuente {
  const m = movs.find((x) => x.id === fuente);
  if (!m) throw new Error(`Movimiento desconocido: ${fuente}`);
  const saldo = saldoFuente(fuente, fecha, movs, reservas);
  let motivo: MotivoFuente | null = null;
  if (m.fecha > fecha) motivo = "no_ha_llegado";
  else if (m.destino !== null && m.destino !== rubro) motivo = "destino";
  else if (saldo < monto) motivo = "saldo";
  return { sirve: motivo === null, saldo, motivo, destino: m.destino };
}

/** La fuente que propone la aplicación: el aporte libre más antiguo que ya llegó y cuyo saldo alcanza. */
export function proponerFuente(monto: number, fecha: string, movs: Movimiento[], reservas: Reserva[]): string | null {
  const candidatos = movs
    .filter((m) => m.tipo === "Entrada" && m.destino === null && m.fecha <= fecha && cuentaEnPresupuesto(m) > 0)
    .sort((a, b) => (a.fecha === b.fecha ? a.id.localeCompare(b.id) : a.fecha.localeCompare(b.fecha)));
  const elegido = candidatos.find((m) => saldoFuente(m.id, fecha, movs, reservas) >= monto);
  return elegido ? elegido.id : null;
}

/** Estado del rubro: se revisa en este orden. */
export function estadoRubro(comprometido: number, tope: number, par: Pick<Parametros, "alerta_bp">): EstadoRubro {
  if (comprometido > tope) return "Sobrecomprometido";
  if (comprometido === tope) return "Bloqueado";
  if (comprometido * BP >= par.alerta_bp * tope) return "En alerta";
  return "Abierto";
}

export interface FacturaParaCuadre {
  rubro: string;
  valor: number;
  estado: string;
}

export interface FilaRubro {
  nombre: string;
  porcentajeVigenteBp: number;
  destino: number;
  tope: number;
  comprometido: number;
  saldo: number;
  /** Facturas que siguen vivas: todas menos las rechazadas, que no consumen cupo. */
  facturado: number;
  paraPago: number;
  pagado: number;
  revisionORetenido: number;
  rechazado: number;
  estado: EstadoRubro;
}

const ESTADOS_PAGADA: ReadonlySet<string> = new Set(["Pagada", "Pagada con observación"]);

/** El cuadre de la hoja Rubros: saldos calculados, nunca guardados. */
export function cuadreRubros(
  movs: Movimiento[], rubros: Rubro[], cambios: CambioPorcentaje[], reservas: Reserva[], facturas: FacturaParaCuadre[],
  par: Pick<Parametros, "alerta_bp">, fecha?: string,
): { filas: FilaRubro[]; total: Omit<FilaRubro, "nombre" | "estado"> } {
  const filas = rubros.map((r): FilaRubro => {
    const t = topeRubro(r.nombre, movs, rubros, cambios, fecha);
    const comprometido = reservas.filter((a) => a.rubro === r.nombre).reduce((s, a) => s + a.monto, 0);
    const delRubro = facturas.filter((f) => f.rubro === r.nombre);
    const sumar = (lista: FacturaParaCuadre[]) => lista.reduce((s, f) => s + f.valor, 0);
    const rechazado = sumar(delRubro.filter((f) => f.estado === "Rechazada"));
    const facturado = sumar(delRubro) - rechazado;
    const paraPago = sumar(delRubro.filter((f) => f.estado === "Para pago"));
    const pagado = sumar(delRubro.filter((f) => ESTADOS_PAGADA.has(f.estado)));
    return {
      nombre: r.nombre, porcentajeVigenteBp: t.porcentajeBp, destino: t.destino, tope: t.tope, comprometido,
      saldo: t.tope - comprometido, facturado, paraPago, pagado, revisionORetenido: facturado - paraPago - pagado, rechazado,
      estado: estadoRubro(comprometido, t.tope, par),
    };
  });
  const suma = (k: keyof Omit<FilaRubro, "nombre" | "estado">) => filas.reduce((s, f) => s + f[k], 0);
  const total = {
    porcentajeVigenteBp: suma("porcentajeVigenteBp"), destino: suma("destino"), tope: suma("tope"), comprometido: suma("comprometido"),
    saldo: suma("saldo"), facturado: suma("facturado"), paraPago: suma("paraPago"), pagado: suma("pagado"),
    revisionORetenido: suma("revisionORetenido"), rechazado: suma("rechazado"),
  };
  return { filas, total };
}

/** De dónde salió la plata: por cada entrada, lo asignado con ella y lo que le queda. */
export function resumenAportes(movs: Movimiento[], reservas: Reserva[]) {
  return movs.map((m) => ({
    id: m.id,
    cuenta: cuentaEnPresupuesto(m),
    registro: registro(m),
    asignado: reservas.filter((r) => r.fuente === m.id).reduce((s, r) => s + r.monto, 0),
    saldo: m.tipo === "Entrada" ? saldoFuente(m.id, undefined, movs, reservas) : null,
  }));
}
