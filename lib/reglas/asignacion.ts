// Asignación: compromiso con un proveedor (doc 03, sección 3).
import { esEnteroPositivo, pesos } from "./numeros";
import { revisarFuente, topeRubro, type MotivoFuente, type Reserva } from "./presupuesto";
import type { CambioPorcentaje, DecisionAsignacion, Movimiento, Municipio, Rubro, Semaforo, SolicitudAsignacion } from "./tipos";

export interface ContextoAsignacion {
  movimientos: Movimiento[];
  rubros: Rubro[];
  cambios: CambioPorcentaje[];
  municipios: Municipio[];
  /** Asignaciones anteriores que reservaron cupo (Aprobadas o En revisión). */
  reservas: Reserva[];
  limiteProveedor: number;
}

export interface RevisionAsignacion {
  presupuestoLibre: number;
  porcentajeBp: number;
  destino: number;
  tope: number;
  comprometidoRubro: number;
  cabeTope: boolean;
  en054: boolean;
  limite: number;
  comprometidoProveedor: number;
  cabeLimite: boolean;
  /** El monto es un entero mayor que cero. Si no, nada más se evalúa a favor. */
  montoValido: boolean;
  saldoFuente: number;
  fuenteSirve: boolean;
  motivoFuente: MotivoFuente | null;
  /** Pasa las cuatro revisiones: reserva cupo y saldo de la fuente. */
  reservaCupo: boolean;
  porQue: string;
}

/** Las cuatro revisiones, en orden. No depende del semáforo del proveedor. */
export function revisarAsignacion(s: SolicitudAsignacion, ctx: ContextoAsignacion): RevisionAsignacion {
  const t = topeRubro(s.rubro, ctx.movimientos, ctx.rubros, ctx.cambios, s.fecha);
  const comprometidoRubro = ctx.reservas.filter((r) => r.rubro === s.rubro).reduce((a, r) => a + r.monto, 0);
  const comprometidoProveedor = ctx.reservas.filter((r) => r.proveedor === s.proveedor).reduce((a, r) => a + r.monto, 0);
  const cabeTope = comprometidoRubro + s.monto <= t.tope;
  const en054 = ctx.municipios.find((m) => m.nombre === s.municipio)?.enReporte054 ?? false;
  const cabeLimite = comprometidoProveedor + s.monto <= ctx.limiteProveedor;
  const f = revisarFuente(s.fuente, s.rubro, s.monto, s.fecha, ctx.movimientos, ctx.reservas);

  const montoValido = esEnteroPositivo(s.monto);
  let porQue: string;
  if (!montoValido) porQue = "Monto inválido: debe ser un número entero de pesos mayor que cero";
  else if (!cabeTope) porQue = `No cabe: el rubro ya tenía COP ${pesos(comprometidoRubro)} de un tope de COP ${pesos(t.tope)}`;
  else if (!en054) porQue = `Fuera del Reporte 054: ${s.municipio} no tiene afectación reportada`;
  else if (!cabeLimite) porQue = `Supera el límite del proveedor: ya tenía COP ${pesos(comprometidoProveedor)} de un límite de COP ${pesos(ctx.limiteProveedor)}`;
  else if (!f.sirve) {
    const razon = f.motivo === "no_ha_llegado" ? "todavía no había llegado"
      : f.motivo === "destino" ? `solo financia ${f.destino}`
      : `le quedaban COP ${pesos(f.saldo)} y no alcanza`;
    porQue = `La fuente ${s.fuente} no sirve: ${razon}`;
  } else porQue = `Cabe: quedan COP ${pesos(t.tope - comprometidoRubro - s.monto)} en el rubro. La paga ${s.fuente}`;

  return {
    presupuestoLibre: t.presupuestoLibre, porcentajeBp: t.porcentajeBp, destino: t.destino, tope: t.tope,
    comprometidoRubro, cabeTope, en054, limite: ctx.limiteProveedor, comprometidoProveedor, cabeLimite, montoValido,
    saldoFuente: f.saldo, fuenteSirve: f.sirve, motivoFuente: f.motivo,
    reservaCupo: montoValido && cabeTope && en054 && cabeLimite && f.sirve, porQue,
  };
}

/** Alguna revisión falla → Bloqueada. Pasan y el proveedor está en rojo → En revisión. Si no → Aprobada. */
export function decidirAsignacion(r: Pick<RevisionAsignacion, "reservaCupo">, semaforo: Semaforo): DecisionAsignacion {
  if (!r.reservaCupo) return "Bloqueada";
  return semaforo === "Rojo" ? "En revisión" : "Aprobada";
}
