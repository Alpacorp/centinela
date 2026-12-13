// Simulación de la emergencia para la demo: la semilla de la hoja, puesta en orden de fecha.
// Es puro y no decide nada: cada resultado es el que ya dio el motor (lib/reglas) con la semilla sin decisiones.
import { calcular, ESTADO_INICIAL } from "./eventos";
import { nombreProveedor, semilla } from "./datos";

/** Fecha del sismo (docs/02-producto.md). */
export const FECHA_SISMO = "2026-08-10";

export interface Acumulado {
  /** Fondo que cuenta en el presupuesto: entradas con respaldo menos salidas. */
  vigente: number;
  comprometido: number;
  bloqueadas: number;
  pasaron: number;
  enRevision: number;
  retenidas: number;
  /** Pesos retenidos antes de pagarse. */
  retenido: number;
  facturas: number;
  /** Pesos de todas las facturas cargadas, sea cual sea su resultado. */
  facturado: number;
}

export interface Suceso {
  clave: string;
  fecha: string;
  clase: "sismo" | "movimiento" | "cambio" | "asignacion" | "factura";
  que: string;
  detalle: string;
  /** Monto en pesos, con signo; null si el suceso no mueve plata. */
  monto: number | null;
  /** Palabra del resultado (Para pago, Retenida, Aprobada, Bloqueada…), o null. */
  resultado: string | null;
  /** Estado del libro después de este suceso. */
  acumulado: Acumulado;
}

const ORDEN: Record<Suceso["clase"], number> = { sismo: 0, movimiento: 1, cambio: 2, asignacion: 3, factura: 4 };

export function lineaDeTiempo(): Suceso[] {
  const d = calcular(ESTADO_INICIAL);
  type Suelto = Omit<Suceso, "acumulado"> & { reserva?: boolean };
  const sueltos: Suelto[] = [
    {
      clave: "sismo", fecha: FECHA_SISMO, clase: "sismo", que: "Sismo en el Eje Cafetero",
      detalle: "Se declara la emergencia y se abre el libro de control del fondo", monto: null, resultado: null,
    },
    ...semilla.movimientos.map((m): Omit<Suceso, "acumulado"> => ({
      clave: m.id, fecha: m.fecha, clase: "movimiento",
      que: m.tipo === "Salida" ? `Sale plata del fondo (${m.id})` : `Entra plata al fondo (${m.id})`,
      detalle: `${m.actor}${m.destino ? ` · solo para ${m.destino}` : ""}${m.respaldoVerificado ? "" : " · sin respaldo verificado: no suma al presupuesto"}`,
      monto: m.tipo === "Salida" ? -m.monto : m.monto, resultado: m.respaldoVerificado ? null : "Sin respaldo",
    })),
    ...semilla.cambios.map((c): Omit<Suceso, "acumulado"> => ({
      clave: c.id, fecha: c.fecha, clase: "cambio", que: `Se reasigna porcentaje entre rubros (${c.id})`,
      detalle: `${(c.puntosBp / 100).toLocaleString("es-CO")} puntos de ${c.cede} a ${c.recibe}, con justificación`, monto: null, resultado: null,
    })),
    ...d.asignaciones.map((a): Suelto => ({
      clave: a.id, fecha: a.fecha, clase: "asignacion", que: `Asignación ${a.id} · ${nombreProveedor(a.proveedor)}`,
      detalle: `${a.rubro}, ${a.municipio} · ${a.revision.porQue}`, monto: a.monto, resultado: a.decision, reserva: a.revision.reservaCupo,
    })),
    ...d.facturas.map((f): Omit<Suceso, "acumulado"> => ({
      clave: f.id, fecha: f.fecha, clase: "factura", que: `Factura ${f.id} · ${nombreProveedor(f.proveedor)}`,
      detalle: `${f.rubro} · ${f.evaluacion.explicacion}`, monto: f.evaluacion.valor, resultado: f.evaluacion.estado,
    })),
  ];
  // Orden estable: por fecha y, el mismo día, primero la plata, luego las asignaciones y al final las facturas.
  const orden = sueltos
    .map((s, i) => ({ s, i }))
    .sort((a, b) => a.s.fecha.localeCompare(b.s.fecha) || ORDEN[a.s.clase] - ORDEN[b.s.clase] || a.i - b.i)
    .map((x) => x.s);

  let ac: Acumulado = { vigente: 0, comprometido: 0, bloqueadas: 0, pasaron: 0, enRevision: 0, retenidas: 0, retenido: 0, facturas: 0, facturado: 0 };
  return orden.map((s) => {
    const m = s.monto ?? 0;
    if (s.clase === "movimiento" && s.resultado === null) ac = { ...ac, vigente: ac.vigente + m };
    // Reserva cupo lo aprobado y lo que espera a control interno; lo bloqueado no compromete nada.
    if (s.clase === "asignacion") ac = s.reserva ? { ...ac, comprometido: ac.comprometido + m } : { ...ac, bloqueadas: ac.bloqueadas + 1 };
    if (s.clase === "factura") {
      ac = { ...ac, facturas: ac.facturas + 1, facturado: ac.facturado + m };
      if (s.resultado === "Para pago") ac = { ...ac, pasaron: ac.pasaron + 1 };
      else if (s.resultado === "En revisión") ac = { ...ac, enRevision: ac.enRevision + 1 };
      else if (s.resultado === "Retenida") ac = { ...ac, retenidas: ac.retenidas + 1, retenido: ac.retenido + m };
    }
    const { reserva: _reserva, ...suceso } = s;
    void _reserva;
    return { ...suceso, acumulado: ac };
  });
}
