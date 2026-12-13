// Datos de la demo: la semilla de la hoja. Cuando entre Supabase, esto sale de la base.
import parametrosJson from "@/tests/fixtures/parametros.json";
import semillaJson from "@/tests/fixtures/semilla.json";
import { validarParametros } from "@/lib/reglas/parametros";
import { sumarDias } from "@/lib/reglas/numeros";
import type { Semilla } from "@/lib/reglas/motor";

export const parametros = validarParametros(parametrosJson.valores);
export const etiquetasParametros = parametrosJson.etiquetas as Record<string, string>;
export const semilla = semillaJson as unknown as Semilla;

/** Razón social ficticia. Los NIT ficticios empiezan por 999. */
export function nombreProveedor(id: string): string {
  return semilla.proveedores.find((p) => p.id === id)?.nombre ?? inscritos.get(id) ?? id;
}

// Razón social de los proveedores inscritos en la corrida que está en pantalla (no están en la semilla).
const inscritos = new Map<string, string>();
/** La pantalla avisa aquí qué proveedores se inscribieron en la corrida, para poder nombrarlos. */
export function recordarInscritos(lista: { id: string; nombre?: string }[]) {
  inscritos.clear();
  for (const p of lista) if (p.nombre) inscritos.set(p.id, p.nombre);
}

export function item(codigo: string) {
  return semilla.precios.find((p) => p.codigo === codigo);
}

/** Fecha de corte que muestra el encabezado: la del último dato de la semilla. */
export const CORTE_DEMO = [...semilla.movimientos, ...semilla.asignaciones, ...semilla.facturas].reduce((m, x) => (x.fecha > m ? x.fecha : m), "");

/** Fecha «de hoy» en la demo: el día siguiente al corte. Se calcula, para que nunca quede antes de un dato de la semilla. */
export const HOY_DEMO = sumarDias(CORTE_DEMO, 1);
