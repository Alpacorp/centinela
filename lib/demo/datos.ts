// Datos de la demo: la semilla de la hoja. Cuando entre Supabase, esto sale de la base.
import parametrosJson from "@/tests/fixtures/parametros.json";
import semillaJson from "@/tests/fixtures/semilla.json";
import { validarParametros } from "@/lib/reglas/parametros";
import type { Semilla } from "@/lib/reglas/motor";

export const parametros = validarParametros(parametrosJson.valores);
export const etiquetasParametros = parametrosJson.etiquetas as Record<string, string>;
export const semilla = semillaJson as unknown as Semilla;

/** Razón social ficticia. Los NIT ficticios empiezan por 999. */
export function nombreProveedor(id: string): string {
  return semilla.proveedores.find((p) => p.id === id)?.nombre ?? id;
}

export function item(codigo: string) {
  return semilla.precios.find((p) => p.codigo === codigo);
}

/** Fecha «de hoy» en la demo: el día siguiente al último dato de la semilla. */
export const HOY_DEMO = "2026-10-27";
