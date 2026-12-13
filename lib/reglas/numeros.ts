// Aritmética exacta: montos en pesos enteros y porcentajes en puntos básicos (1 % = 100).
// Ningún umbral vive aquí: solo herramientas de cálculo.

export const BP = 10_000; // 100 % en puntos básicos

/** Redondea num/den a entero, la mitad hacia arriba (den > 0). */
export function redondeoMitadArriba(num: number, den: number): number {
  if (den <= 0) throw new Error("El denominador debe ser positivo");
  if (!Number.isSafeInteger(num) || !Number.isSafeInteger(den)) {
    throw new Error("Cálculo fuera del rango de enteros exactos");
  }
  return Math.floor((2 * num + den) / (2 * den));
}

/** monto × bp / 10.000, redondeado al peso. */
export function aplicarBp(monto: number, bp: number): number {
  return redondeoMitadArriba(monto * bp, BP);
}

/** Días de b a a (a − b), con fechas ISO AAAA-MM-DD. */
export function diasEntre(a: string, b: string): number {
  return Math.round((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 86_400_000);
}

export function sumarDias(fecha: string, dias: number): string {
  const d = new Date(Date.parse(`${fecha}T00:00:00Z`) + dias * 86_400_000);
  return d.toISOString().slice(0, 10);
}

export function anio(fecha: string): number {
  return Number(fecha.slice(0, 4));
}

/** Pesos con punto de miles: 1234567 → «1.234.567». */
export function pesos(monto: number): string {
  const signo = monto < 0 ? "−" : "";
  return signo + Math.abs(monto).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}
