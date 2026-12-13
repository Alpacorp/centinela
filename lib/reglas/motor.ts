// Recorre la semilla en orden: asignaciones, proveedores y facturas. Es lo que la aplicación recalcula desde la base.
import { decidirAsignacion, revisarAsignacion, type RevisionAsignacion } from "./asignacion";
import { evaluarFactura, type EvaluacionFactura, type FacturaPrevia } from "./factura";
import { cuadreRubros, resumenAportes, type Reserva } from "./presupuesto";
import { evaluarProveedor, limiteProveedor, semaforoAlAsignar } from "./proveedor";
import type {
  CambioPorcentaje, DecisionAsignacion, FacturaEntrada, Movimiento, Municipio, Parametros, PrecioReferencia, Proveedor, Rubro,
  Semaforo, SolicitudAsignacion,
} from "./tipos";

export interface Semilla {
  movimientos: Movimiento[];
  cambios: CambioPorcentaje[];
  rubros: Rubro[];
  proveedores: Proveedor[];
  precios: PrecioReferencia[];
  municipios: Municipio[];
  asignaciones: SolicitudAsignacion[];
  facturas: FacturaEntrada[];
}

export interface Opciones {
  /** CUFE que la DIAN (simulada) no reconoce. Por defecto, todos existen. */
  existeEnDian?: (cufe: string) => boolean;
  /**
   * Asignaciones En revisión que control interno rechazó, con cuántas asignaciones había cuando se rechazó.
   * El cupo y el saldo se liberan para las asignaciones que llegan después; las decisiones anteriores no cambian.
   */
  rechazadas?: ReadonlyMap<string, number>;
}

export function procesar(s: Semilla, par: Parametros, op: Opciones = {}) {
  const prov = new Map(s.proveedores.map((p) => [p.id, p]));
  const getProv = (id: string) => {
    const p = prov.get(id);
    if (!p) throw new Error(`Proveedor desconocido: ${id}`);
    return p;
  };

  // 1. Cada asignación, en orden de solicitud: su revisión y el semáforo del proveedor en ese momento, con lo que
  // tenía comprometido hasta entonces más esta. La decisión queda así y no cambia con las asignaciones que vienen después.
  const conId: (Reserva & { id: string; fecha: string })[] = [];
  const liberada = (id: string, i: number) => {
    const desde = op.rechazadas?.get(id);
    return desde !== undefined && i >= desde;
  };
  const asignaciones: (SolicitudAsignacion & { revision: RevisionAsignacion; semaforoProveedor: Semaforo; decision: DecisionAsignacion })[] = [];
  s.asignaciones.forEach((a, i) => {
    const activas = conId.filter((r) => !liberada(r.id, i));
    const revision = revisarAsignacion(a, {
      movimientos: s.movimientos, rubros: s.rubros, cambios: s.cambios, municipios: s.municipios,
      reservas: activas, limiteProveedor: limiteProveedor(getProv(a.proveedor), par),
    });
    const semaforoProveedor = semaforoAlAsignar(getProv(a.proveedor), revision.comprometidoProveedor, a.monto, revision.reservaCupo, par);
    if (revision.reservaCupo) conId.push({ id: a.id, fecha: a.fecha, rubro: a.rubro, proveedor: a.proveedor, monto: a.monto, fuente: a.fuente });
    asignaciones.push({ ...a, revision, semaforoProveedor, decision: decidirAsignacion(revision, semaforoProveedor) });
  });
  const vigentes = conId.filter((r) => !op.rechazadas?.has(r.id));
  const reservas: Reserva[] = vigentes.map((r) => ({ rubro: r.rubro, proveedor: r.proveedor, monto: r.monto, fuente: r.fuente }));

  // 2. Cada proveedor hoy, con todo lo comprometido con él (la ficha del proveedor).
  const proveedores = s.proveedores.map((p) => ({
    id: p.id,
    ...evaluarProveedor(p, reservas.filter((r) => r.proveedor === p.id).reduce((t, r) => t + r.monto, 0), par),
  }));
  /** Semáforo del proveedor en la fecha de una factura: con lo comprometido con él hasta ese día. */
  const semaforoEnFecha = (proveedor: string, fecha: string) =>
    evaluarProveedor(getProv(proveedor), vigentes.filter((r) => r.proveedor === proveedor && r.fecha <= fecha).reduce((t, r) => t + r.monto, 0), par).semaforo;

  // 3. Las facturas, en orden de carga, con el semáforo del proveedor en su fecha.
  const previas: FacturaPrevia[] = [];
  const facturas: (FacturaEntrada & { evaluacion: EvaluacionFactura })[] = [];
  for (const f of s.facturas) {
    const evaluacion = evaluarFactura(f, {
      previas: [...previas], reservas, semaforoProveedor: semaforoEnFecha(f.proveedor, f.fecha), ciiuProveedor: getProv(f.proveedor).ciiu,
      precios: s.precios, existeEnDian: op.existeEnDian ? op.existeEnDian(f.cufe) : true,
    }, par);
    previas.push({ ...f, valor: evaluacion.valor, estado: evaluacion.estado });
    facturas.push({ ...f, evaluacion });
  }

  const cuadre = cuadreRubros(s.movimientos, s.rubros, s.cambios, reservas, previas, par);
  return { asignaciones, proveedores, facturas, reservas, cuadre, aportes: resumenAportes(s.movimientos, reservas) };
}
