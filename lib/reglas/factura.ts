// Validación de la factura (doc 03, sección 4) y su puntaje (sección 5).
import { BP, diasEntre, esEnteroPositivo } from "./numeros";
import {
  ALERTAS_FACTURA, estadoInicial, porcentajeSobreReferencia, puntosFijos, puntosSobreprecio, semaforoFactura,
  type AlertaFactura,
} from "./puntaje";
import type { Reserva } from "./presupuesto";
import type { EstadoFactura, FacturaEntrada, Parametros, PrecioReferencia, Semaforo, SemaforoFactura } from "./tipos";

/** Una factura cargada antes, con el estado que tiene ahora. */
export interface FacturaPrevia extends FacturaEntrada {
  valor: number;
  estado: EstadoFactura | string;
}

export interface ContextoFactura {
  /** Facturas cargadas antes que esta, en cualquier estado, en orden de carga. */
  previas: FacturaPrevia[];
  /** Asignaciones que reservaron cupo. */
  reservas: Reserva[];
  semaforoProveedor: Semaforo;
  ciiuProveedor: string;
  precios: PrecioReferencia[];
  /** Lo que responde la DIAN (simulada en la demo). */
  existeEnDian: boolean;
}

export interface EvaluacionFactura {
  valor: number;
  alertas: Record<AlertaFactura, boolean>;
  puntos: Partial<Record<AlertaFactura, number>>;
  puntaje: number;
  semaforo: SemaforoFactura;
  estado: EstadoFactura;
  explicacion: string;
}

/** Estados en los que una factura ya gastó cupo del proveedor: aprobada para pago o pagada. */
const GASTA_CUPO: ReadonlySet<string> = new Set(["Para pago", "Pagada", "Pagada con observación"]);

export function valorFactura(f: Pick<FacturaEntrada, "cantidad" | "precioUnitario">): number {
  return f.cantidad * f.precioUnitario;
}

/**
 * Lo que se gira por una factura (doc 03, §6, «Pago de una entrega parcial»): si el revisor confirmó en terreno
 * menos de lo facturado, solo lo recibido × el precio unitario. La diferencia queda como nota crédito pendiente.
 * Sin constancia de recibido (por ejemplo, por la vía urgente) se gira lo facturado.
 */
export function valorAGirar(f: Pick<FacturaEntrada, "cantidad" | "precioUnitario" | "recibido" | "cantidadRecibida">): number {
  const recibida = f.recibido && f.cantidadRecibida !== null ? Math.min(f.cantidadRecibida, f.cantidad) : f.cantidad;
  return recibida * f.precioUnitario;
}

export function evaluarFactura(f: FacturaEntrada, ctx: ContextoFactura, par: Parametros): EvaluacionFactura {
  if (!esEnteroPositivo(f.cantidad) || !esEnteroPositivo(f.precioUnitario)) {
    throw new Error(`Factura ${f.numero}: la cantidad y el precio unitario deben ser enteros mayores que cero`);
  }
  const valor = valorFactura(f);
  const ref = ctx.precios.find((p) => p.codigo === f.item);
  if (!ref) throw new Error(`Ítem sin precio de referencia: ${f.item}`);
  const previas = ctx.previas;

  const repetida = previas.some((p) =>
    (p.nit === f.nit && p.numero === f.numero) || (p.nit === f.nit && p.valor === valor && p.fecha === f.fecha) || p.cufe === f.cufe);

  const sobreprecio = f.precioUnitario * BP > ref.precio * (BP + par.umbral_sobreprecio_bp);

  const paraPagoPrevio = previas
    .filter((p) => p.proveedor === f.proveedor && p.rubro === f.rubro && GASTA_CUPO.has(p.estado))
    .reduce((s, p) => s + p.valor, 0);
  const comprometido = ctx.reservas
    .filter((r) => r.proveedor === f.proveedor && r.rubro === f.rubro)
    .reduce((s, r) => s + r.monto, 0);
  const superaAsignado = paraPagoPrevio + valor > comprometido;

  // Las ventanas miran hacia atrás: desde N días antes de esta factura hasta su fecha.
  const dentro = (fecha: string, dias: number) => { const d = diasEntre(f.fecha, fecha); return d >= 0 && d <= dias; };
  const justoDebajo = (v: number) => v * BP >= par.monto_aprobacion * par.partida_justo_bp && v < par.monto_aprobacion;
  const enVentana = [...previas, { ...f, valor }].filter((p) =>
    p.proveedor === f.proveedor && p.rubro === f.rubro && dentro(p.fecha, par.partida_ventana_dias) && justoDebajo(p.valor));
  const compraPartida = justoDebajo(valor) && enVentana.length >= par.partida_min_facturas && enVentana.reduce((s, p) => s + p.valor, 0) > par.monto_aprobacion;

  const duplicadaEntreActores = previas.some((p) =>
    p.item === f.item && p.municipio === f.municipio && p.entidad !== f.entidad && dentro(p.fecha, par.duplicada_ventana_dias));

  const alertas: Record<AlertaFactura, boolean> = {
    repetida,
    sobreprecio,
    proveedorRojo: ctx.semaforoProveedor === "Rojo",
    superaAsignado,
    sinConstancia: !f.recibido,
    compraPartida,
    actividadNoCorresponde: !ref.ciiu.includes(ctx.ciiuProveedor),
    entregaParcial: f.recibido && f.cantidadRecibida !== null && f.cantidadRecibida < f.cantidad,
    duplicadaEntreActores,
    noExisteDian: !ctx.existeEnDian,
  };

  const fijos = puntosFijos(par);
  const puntos: Partial<Record<AlertaFactura, number>> = {};
  const partes: string[] = [];
  for (const a of ALERTAS_FACTURA) {
    if (!alertas[a]) continue;
    if (a === "sobreprecio") {
      puntos[a] = puntosSobreprecio(f.precioUnitario, ref.precio, par);
      partes.push(`sobreprecio de ${porcentajeSobreReferencia(f.precioUnitario, ref.precio)} % +${puntos[a]}`);
    } else {
      puntos[a] = fijos[a];
      partes.push(`${EXPLICA[a]} +${puntos[a]}`);
    }
  }
  const suma = Object.values(puntos).reduce((s, n) => s + (n ?? 0), 0);
  const puntaje = Math.min(par.puntaje_maximo, suma);
  const semaforo = semaforoFactura(puntaje, par);
  const explicacion = puntaje === 0 ? "Sin alertas"
    : partes.join(", ") + (suma > par.puntaje_maximo ? ` (tope de ${par.puntaje_maximo})` : "");
  return { valor, alertas, puntos, puntaje, semaforo, estado: estadoInicial(semaforo), explicacion };
}

const EXPLICA: Record<Exclude<AlertaFactura, "sobreprecio">, string> = {
  repetida: "repetida",
  proveedorRojo: "proveedor en rojo",
  superaAsignado: "supera lo asignado",
  sinConstancia: "sin constancia",
  compraPartida: "compra partida",
  actividadNoCorresponde: "actividad no corresponde",
  entregaParcial: "entrega parcial",
  duplicadaEntreActores: "compra duplicada entre actores",
  noExisteDian: "no existe en la DIAN",
};
