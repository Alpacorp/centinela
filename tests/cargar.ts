// Carga los casos de la hoja (tests/fixtures, generados con herramientas/extraer_fixtures.py).
import parametrosJson from "./fixtures/parametros.json";
import semillaJson from "./fixtures/semilla.json";
import { validarParametros } from "../lib/reglas/parametros";
import type { Semilla } from "../lib/reglas/motor";

export const par = validarParametros(parametrosJson.valores);
export const casos = semillaJson;
export const semilla = semillaJson as unknown as Semilla;

/** La hoja escribe miles con coma y sin «COP»; la aplicación, con punto y con «COP». */
export const normalizarHoja = (t: string) => t.replace(/,/g, ".");
export const quitarCop = (t: string) => t.replace(/COP /g, "");
