// Aritmética exacta: montos en pesos enteros y porcentajes en puntos básicos (1 % = 100).
// Ningún umbral vive aquí: solo herramientas de cálculo.

export const BP = 10_000; // 100 % en puntos básicos

/** Redondea num/den a entero, la mitad hacia arriba (den > 0). */
export function redondeoMitadArriba(num: number, den: number): number {
  if (den <= 0) throw new Error("El denominador debe ser positivo");
  if (!Number.isSafeInteger(num) || !Number.isSafeInteger(den)) {
    throw new Error("Cálculo fuera del rango de enteros exactos");
  }
  // Con resto entero y sin dividir en coma flotante: el cociente es exacto.
  const resto = ((num % den) + den) % den;
  const cociente = (num - resto) / den;
  return 2 * resto >= den ? cociente + 1 : cociente;
}

/** monto × bp / 10.000, redondeado al peso. */
export function aplicarBp(monto: number, bp: number): number {
  return redondeoMitadArriba(monto * bp, BP);
}

const FECHA_ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Una fecha de calendario real escrita AAAA-MM-DD (sin hora). */
export function esFechaIso(fecha: unknown): fecha is string {
  if (typeof fecha !== "string" || !FECHA_ISO.test(fecha)) return false;
  const t = Date.parse(`${fecha}T00:00:00Z`);
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === fecha;
}

/** Milisegundos de una fecha AAAA-MM-DD. Otra forma de fecha es un error: no se calcula en silencio. */
function instante(fecha: string): number {
  if (!esFechaIso(fecha)) throw new Error(`Fecha inválida: «${fecha}». Se espera AAAA-MM-DD`);
  return Date.parse(`${fecha}T00:00:00Z`);
}

/** Días de b a a (a − b), con fechas ISO AAAA-MM-DD. */
export function diasEntre(a: string, b: string): number {
  return Math.round((instante(a) - instante(b)) / 86_400_000);
}

export function sumarDias(fecha: string, dias: number): string {
  return new Date(instante(fecha) + dias * 86_400_000).toISOString().slice(0, 10);
}

/** Entero exacto mayor que cero: lo que debe ser un monto, una cantidad o un precio. */
export function esEnteroPositivo(n: unknown): n is number {
  return typeof n === "number" && Number.isSafeInteger(n) && n > 0;
}

export function anio(fecha: string): number {
  return Number(fecha.slice(0, 4));
}

/** Pesos con punto de miles: 1234567 → «1.234.567». */
export function pesos(monto: number): string {
  const signo = monto < 0 ? "−" : "";
  return signo + Math.abs(monto).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}
