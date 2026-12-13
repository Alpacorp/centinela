import "server-only";
// El único sitio que lee la llave de Croma. Un cliente por instancia del servidor, con su caché y su tope.
import { cacheEnMemoria, crearCliente, type ClienteCroma } from "./cliente";

let cliente: ClienteCroma | undefined;

/** Tope de créditos por instancia del servidor (CROMA_TOPE_CREDITOS; por defecto, 20 verificaciones). */
function tope(): number {
  const n = Number(process.env.CROMA_TOPE_CREDITOS);
  return Number.isSafeInteger(n) && n >= 0 ? n : 240;
}

export function clienteCroma(): ClienteCroma {
  cliente ??= crearCliente({ llave: process.env.CROMA_API_KEY?.trim() || undefined, cache: cacheEnMemoria(), topeCreditos: tope() });
  return cliente;
}
