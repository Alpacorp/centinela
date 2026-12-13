// Geografía de la demo: dónde queda cada municipio de la muestra del Reporte 054 y qué gasto tiene.
// Las coordenadas son las de la cabecera municipal. El epicentro es ilustrativo: la demo no usa un sismo real.
import { reservaCupo } from "@/lib/reglas";
import { semilla } from "./datos";
import type { Calculo } from "./eventos";

/** Latitud y longitud por código DIVIPOLA. */
export const COORDENADAS: Record<string, [number, number]> = {
  "27001": [5.6919, -76.6583], // Quibdó
  "27660": [4.8964, -76.2342], // San José del Palmar
  "27361": [5.1606, -76.6853], // Istmina
  "66001": [4.8143, -75.6946], // Pereira
  "66170": [4.8361, -75.6722], // Dosquebradas
  "76147": [4.7464, -75.9117], // Cartago
  "76001": [3.4372, -76.5225], // Cali
  "63001": [4.5339, -75.6811], // Armenia
  "17001": [5.0689, -75.5174], // Manizales
  "91001": [-4.215, -69.9406], // Leticia
};

export const EPICENTRO = { lat: 4.8, lon: -76.05, rotulo: "Epicentro (simulado)", fecha: "10 de agosto de 2026" } as const;

export type EstadoMunicipio = "Con retenidas" | "En revisión" | "Al día" | "Sin gasto" | "Fuera del Reporte 054";

export interface ResumenMunicipio {
  divipola: string;
  nombre: string;
  departamento: string;
  enReporte054: boolean;
  lat: number;
  lon: number;
  /** Lo asignado que reservó cupo (Aprobadas y En revisión). */
  comprometido: number;
  asignaciones: number;
  bloqueadas: number;
  facturas: number;
  facturado: number;
  /** Valor de las facturas en estado Retenida. */
  retenido: number;
  retenidas: number;
  enRevision: number;
  entregasConfirmadas: number;
  estado: EstadoMunicipio;
}

/** Tono del semáforo para cada estado del municipio. */
export const TONO_MUNICIPIO: Record<EstadoMunicipio, "rojo" | "ambar" | "verde" | "neutro"> = {
  "Con retenidas": "rojo", "En revisión": "ambar", "Al día": "verde", "Sin gasto": "neutro", "Fuera del Reporte 054": "neutro",
};

/** Signo que acompaña al color en el marcador: nada se entiende solo por el color. */
export const SIGNO_MUNICIPIO: Record<EstadoMunicipio, string> = {
  "Con retenidas": "!", "En revisión": "?", "Al día": "✓", "Sin gasto": "–", "Fuera del Reporte 054": "×",
};

export function estadoMunicipio(m: Pick<ResumenMunicipio, "enReporte054" | "retenidas" | "enRevision" | "comprometido" | "facturas">): EstadoMunicipio {
  if (!m.enReporte054) return "Fuera del Reporte 054";
  if (m.retenidas > 0) return "Con retenidas";
  if (m.enRevision > 0) return "En revisión";
  return m.comprometido > 0 || m.facturas > 0 ? "Al día" : "Sin gasto";
}

/** Por municipio de la muestra: si está en el Reporte 054 y cómo va su gasto. Función pura sobre el cálculo de la demo. */
export function resumenPorMunicipio(datos: Pick<Calculo, "asignaciones" | "facturas">): ResumenMunicipio[] {
  return semilla.municipios.map((m) => {
    const asignaciones = datos.asignaciones.filter((a) => a.municipio === m.nombre);
    const facturas = datos.facturas.filter((f) => f.municipio === m.nombre);
    const retenidas = facturas.filter((f) => f.flujo.estado === "Retenida");
    const [lat, lon] = COORDENADAS[m.divipola] ?? [EPICENTRO.lat, EPICENTRO.lon];
    const base = {
      divipola: m.divipola, nombre: m.nombre, departamento: m.departamento, enReporte054: m.enReporte054, lat, lon,
      comprometido: asignaciones.filter((a) => a.revision.reservaCupo && reservaCupo(a.decisionActual)).reduce((s, a) => s + a.monto, 0),
      asignaciones: asignaciones.length,
      bloqueadas: asignaciones.filter((a) => a.decisionActual === "Bloqueada").length,
      facturas: facturas.length,
      facturado: facturas.reduce((s, f) => s + f.evaluacion.valor, 0),
      retenido: retenidas.reduce((s, f) => s + f.evaluacion.valor, 0),
      retenidas: retenidas.length,
      enRevision: facturas.filter((f) => f.flujo.estado === "En revisión").length,
      entregasConfirmadas: facturas.filter((f) => f.recibido).length,
    };
    return { ...base, estado: estadoMunicipio(base) };
  });
}
