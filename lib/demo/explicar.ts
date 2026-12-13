// «Por qué» de cada alerta, con su dato y su fuente (docs/06-diseno.md, detalle de una alerta).
// Es presentación: las reglas viven en lib/reglas.
import { BP, diasEntre, pesos } from "@/lib/reglas/numeros";
import { NOMBRES_ALERTA_FACTURA, NOMBRES_ALERTA_PROVEEDOR, porcentajeSobreReferencia, type AlertaFactura } from "@/lib/reglas";
import type { Calculo, FacturaDemo } from "./estado";
import { item, nombreProveedor, parametros as par, semilla } from "./datos";

export interface Motivo {
  alerta: AlertaFactura;
  nombre: string;
  puntos: number;
  dato: string;
  fuente: string;
  /** Qué falta para resolverla o qué revisar antes de decidir. */
  falta: string;
}

/** Qué falta, por alerta: lo que quien decide debe tener a la vista antes de aprobar, pedir soporte o rechazar. */
export const QUE_FALTA: Record<AlertaFactura, string> = {
  repetida: "Confirmar si es la misma compra que ya se cargó. Si lo es, se rechaza: no se paga dos veces.",
  sobreprecio: "Un soporte que explique el precio: cotizaciones o condiciones de la emergencia que lo justifiquen.",
  proveedorRojo: "Revisar las alertas del proveedor en su ficha antes de liberar el pago.",
  superaAsignado: "Una asignación que cubra la diferencia, o rechazar lo que pasa de lo asignado.",
  sinConstancia: "La constancia de recibido: el evento 032 en la DIAN o la confirmación del revisor en terreno.",
  compraPartida: "Una justificación de por qué se facturó por partes, cada una justo debajo del monto que pide aprobación.",
  actividadNoCorresponde: "Un soporte de que el proveedor puede vender ese ítem: su actividad en el RUES no corresponde.",
  entregaParcial: "La entrega de lo que falta o una nota crédito por lo que no llegó.",
  duplicadaEntreActores: "Confirmar con la otra entidad que no se está atendiendo dos veces la misma necesidad.",
  noExisteDian: "Una factura válida en la DIAN: sin un CUFE que exista no se puede pagar.",
};

export function motivosFactura(f: FacturaDemo, d: Calculo): Motivo[] {
  const ev = f.evaluacion;
  const idx = d.facturas.findIndex((x) => x.id === f.id);
  const previas = d.facturas.slice(0, idx);
  const ref = item(f.item);
  const out: Motivo[] = [];
  const add = (alerta: AlertaFactura, dato: string, fuente: string) =>
    out.push({ alerta, nombre: NOMBRES_ALERTA_FACTURA[alerta], puntos: ev.puntos[alerta] ?? 0, dato, fuente, falta: QUE_FALTA[alerta] });

  if (ev.alertas.repetida) {
    const o = previas.find((p) => p.cufe === f.cufe || (p.nit === f.nit && (p.numero === f.numero || (p.evaluacion.valor === ev.valor && p.fecha === f.fecha))));
    const como = !o ? "" : o.cufe === f.cufe ? "mismo CUFE" : o.numero === f.numero ? "mismo NIT y número" : "mismo NIT, valor y fecha";
    add("repetida", o ? `Ya se cargó como ${o.id} (${como}: ${o.numero}, ${o.fecha})` : "Coincide con una factura anterior", "Facturas ya cargadas en Centinela");
  }
  if (ev.alertas.sobreprecio && ref) {
    add("sobreprecio",
      `Precio unitario COP ${pesos(f.precioUnitario)}, referencia COP ${pesos(ref.precio)} (+${porcentajeSobreReferencia(f.precioUnitario, ref.precio)} %)`,
      "Mediana del precio unitario en SECOP II (en la demo, valor de ejemplo de la hoja)");
  }
  if (ev.alertas.proveedorRojo) {
    const p = d.proveedores.find((x) => x.id === f.proveedor)!;
    const cuales = (Object.keys(p.alertas) as (keyof typeof p.alertas)[]).filter((k) => p.alertas[k]).map((k) => NOMBRES_ALERTA_PROVEEDOR[k]);
    add("proveedorRojo", `${nombreProveedor(f.proveedor)} está en rojo: ${cuales.join(", ")}`, "RUES, SECOP, Procuraduría y SIGEP (en la demo, datos ficticios)");
  }
  if (ev.alertas.superaAsignado) {
    const previo = previas.filter((p) => p.proveedor === f.proveedor && p.rubro === f.rubro && p.evaluacion.estado === "Para pago").reduce((s, p) => s + p.evaluacion.valor, 0);
    const comp = d.reservas.filter((r) => r.proveedor === f.proveedor && r.rubro === f.rubro).reduce((s, r) => s + r.monto, 0);
    add("superaAsignado", `Ya para pago COP ${pesos(previo)} + esta COP ${pesos(ev.valor)} = COP ${pesos(previo + ev.valor)}, y lo asignado al proveedor en ${f.rubro} es COP ${pesos(comp)}`, "Asignaciones y facturas en Centinela");
  }
  if (ev.alertas.sinConstancia) add("sinConstancia", "No hay evento 032 de recibido en la DIAN ni confirmación en terreno", "DIAN, eventos de la factura (simulado en la demo)");
  if (ev.alertas.compraPartida) {
    const banda = (v: number) => v * BP >= par.monto_aprobacion * par.partida_justo_bp && v < par.monto_aprobacion;
    const grupo = [...previas, f].filter((p) => p.proveedor === f.proveedor && p.rubro === f.rubro && diasEntre(f.fecha, p.fecha) <= par.partida_ventana_dias && banda(p.evaluacion.valor));
    add("compraPartida", `${grupo.map((g) => g.id).join(", ")}: cada una justo debajo de COP ${pesos(par.monto_aprobacion)} y juntas suman COP ${pesos(grupo.reduce((s, g) => s + g.evaluacion.valor, 0))} en ${par.partida_ventana_dias} días`, "Facturas del mismo proveedor y rubro");
  }
  if (ev.alertas.actividadNoCorresponde && ref) {
    const ciiu = semilla.proveedores.find((p) => p.id === f.proveedor)?.ciiu ?? "";
    add("actividadNoCorresponde", `El proveedor tiene CIIU ${ciiu}; para «${ref.item}» corresponden ${ref.ciiu.join(", ")}`, "RUES, actividad económica");
  }
  if (ev.alertas.entregaParcial) add("entregaParcial", `Recibido ${f.cantidadRecibida} de ${f.cantidad} facturados`, "Confirmación en terreno del revisor");
  if (ev.alertas.duplicadaEntreActores) {
    const o = previas.find((p) => p.item === f.item && p.municipio === f.municipio && p.entidad !== f.entidad && diasEntre(f.fecha, p.fecha) <= par.duplicada_ventana_dias);
    add("duplicadaEntreActores", o ? `${o.entidad} ya compró ${ref?.item ?? f.item} para ${f.municipio} el ${o.fecha} (${o.id})` : "Otra entidad compró lo mismo para el mismo municipio", "Facturas de otras entidades en Centinela");
  }
  if (ev.alertas.noExisteDian) add("noExisteDian", `El CUFE ${f.cufe} no aparece en la DIAN`, "DIAN, documento electrónico (simulado en la demo)");
  return out;
}

/** Una línea para las bandejas: la explicación del puntaje. */
export function razon(f: FacturaDemo): string {
  return f.evaluacion.explicacion;
}
