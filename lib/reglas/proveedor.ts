// Validación del proveedor y su límite (doc 03, sección 2).
import { anio, aplicarBp, BP, diasEntre } from "./numeros";
import type { Parametros, Proveedor, Semaforo } from "./tipos";

export interface AlertasProveedor {
  recienCreado: boolean;
  sinRenovar: boolean;
  sinTrayectoria: boolean;
  sancionado: boolean;
  conflictoInteres: boolean;
  tamanoAtipico: boolean;
  sinRutOBeneficiarios: boolean;
}

export const NOMBRES_ALERTA_PROVEEDOR: Record<keyof AlertasProveedor, string> = {
  recienCreado: "Recién creado",
  sinRenovar: "Matrícula sin renovar",
  sinTrayectoria: "Sin trayectoria",
  sancionado: "Sancionado",
  conflictoInteres: "Conflicto de interés",
  tamanoAtipico: "Tamaño atípico",
  sinRutOBeneficiarios: "Sin RUT o beneficiarios finales",
};

/** Límite = base × factor tardío (si se inscribió después del plazo) × factor local (si es de la zona afectada). */
export function limiteProveedor(p: Proveedor, par: Parametros): number {
  let limite = par.limite_base;
  if (diasEntre(p.inscripcion, par.fecha_emergencia) > par.tarde_dias) limite = aplicarBp(limite, par.factor_tarde_bp);
  if (p.zonaAfectada) limite = aplicarBp(limite, par.factor_local_bp);
  return limite;
}

/** comprometido: lo asignado al proveedor que reservó cupo (Aprobadas y En revisión). */
export function alertasProveedor(p: Proveedor, comprometido: number, par: Parametros): AlertasProveedor {
  return {
    recienCreado: diasEntre(par.fecha_emergencia, p.fechaMatricula) < par.dias_recien_creado,
    sinRenovar: p.ultimoAnoRenovado < anio(par.fecha_emergencia),
    sinTrayectoria: p.contratosPrevios === 0,
    sancionado: p.sanciones > 0,
    conflictoInteres: p.representanteServidor,
    tamanoAtipico: comprometido === 0 ? false : p.ingresos === 0 ? true : comprometido * BP > p.ingresos * par.tamano_atipico_bp,
    sinRutOBeneficiarios: !p.rutActivo || !p.beneficiariosFinales,
  };
}

export function semaforoProveedor(a: AlertasProveedor, par: Pick<Parametros, "alertas_rojo_proveedor">): Semaforo {
  const n = Object.values(a).filter(Boolean).length;
  if (a.sancionado || a.conflictoInteres || n >= par.alertas_rojo_proveedor) return "Rojo";
  return n >= 1 ? "Amarillo" : "Verde";
}

export function evaluarProveedor(p: Proveedor, comprometido: number, par: Parametros) {
  const alertas = alertasProveedor(p, comprometido, par);
  return {
    limite: limiteProveedor(p, par),
    comprometido,
    alertas,
    numeroAlertas: Object.values(alertas).filter(Boolean).length,
    semaforo: semaforoProveedor(alertas, par),
  };
}

/**
 * Semáforo del proveedor en el momento de una asignación (doc 03, §2): con lo que ya tenía comprometido más esta
 * asignación, si reserva cupo. Así el tamaño atípico se mide en cada asignación y no cambia hacia atrás las anteriores.
 */
export function semaforoAlAsignar(p: Proveedor, comprometidoPrevio: number, monto: number, reservaCupo: boolean, par: Parametros): Semaforo {
  return evaluarProveedor(p, comprometidoPrevio + (reservaCupo ? monto : 0), par).semaforo;
}
