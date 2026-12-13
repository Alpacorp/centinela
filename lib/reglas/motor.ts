// Recorre la semilla en orden: asignaciones, proveedores y facturas. Es lo que la aplicación recalcula desde la base.
import { decidirAsignacion, revisarAsignacion, type RevisionAsignacion } from "./asignacion";
import { evaluarFactura, type EvaluacionFactura, type FacturaPrevia } from "./factura";
import { cuadreRubros, resumenAportes, type Reserva } from "./presupuesto";
import { evaluarProveedor, limiteProveedor } from "./proveedor";
import type {
  CambioPorcentaje, DecisionAsignacion, FacturaEntrada, Movimiento, Municipio, Parametros, PrecioReferencia, Proveedor, Rubro,
  SolicitudAsignacion,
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

  // 1. Las revisiones de cada asignación, en orden de solicitud.
  const conId: (Reserva & { id: string })[] = [];
  const liberada = (id: string, i: number) => {
    const desde = op.rechazadas?.get(id);
    return desde !== undefined && i >= desde;
  };
  const revisiones: (SolicitudAsignacion & { revision: RevisionAsignacion })[] = [];
  s.asignaciones.forEach((a, i) => {
    const revision = revisarAsignacion(a, {
      movimientos: s.movimientos, rubros: s.rubros, cambios: s.cambios, municipios: s.municipios,
      reservas: conId.filter((r) => !liberada(r.id, i)), limiteProveedor: limiteProveedor(getProv(a.proveedor), par),
    });
    if (revision.reservaCupo) conId.push({ id: a.id, rubro: a.rubro, proveedor: a.proveedor, monto: a.monto, fuente: a.fuente });
    revisiones.push({ ...a, revision });
  });
  const reservas: Reserva[] = conId.filter((r) => !op.rechazadas?.has(r.id)).map((r) => ({ rubro: r.rubro, proveedor: r.proveedor, monto: r.monto, fuente: r.fuente }));

  // 2. Cada proveedor con lo comprometido con él.
  const proveedores = s.proveedores.map((p) => ({
    id: p.id,
    ...evaluarProveedor(p, reservas.filter((r) => r.proveedor === p.id).reduce((t, r) => t + r.monto, 0), par),
  }));
  const semaforo = new Map(proveedores.map((p) => [p.id, p.semaforo]));

  // 3. La decisión de cada asignación.
  const asignaciones = revisiones.map((a) => ({
    ...a,
    semaforoProveedor: semaforo.get(a.proveedor)!,
    decision: decidirAsignacion(a.revision, semaforo.get(a.proveedor)!) as DecisionAsignacion,
  }));

  // 4. Las facturas, en orden de carga.
  const previas: FacturaPrevia[] = [];
  const facturas: (FacturaEntrada & { evaluacion: EvaluacionFactura })[] = [];
  for (const f of s.facturas) {
    const evaluacion = evaluarFactura(f, {
      previas: [...previas], reservas, semaforoProveedor: semaforo.get(f.proveedor)!, ciiuProveedor: getProv(f.proveedor).ciiu,
      precios: s.precios, existeEnDian: op.existeEnDian ? op.existeEnDian(f.cufe) : true,
    }, par);
    previas.push({ ...f, valor: evaluacion.valor, estado: evaluacion.estado });
    facturas.push({ ...f, evaluacion });
  }

  const cuadre = cuadreRubros(s.movimientos, s.rubros, s.cambios, reservas, previas, par);
  return { asignaciones, proveedores, facturas, reservas, cuadre, aportes: resumenAportes(s.movimientos, reservas) };
}
