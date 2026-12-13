// Iconos de línea del menú y de los controles. Dibujados a mano para no traer una librería.
import type { ReactNode } from "react";

const TRAZOS: Record<string, ReactNode> = {
  bandeja: <><polyline points="22 12 16 12 14 15 10 15 8 12 2 12" /><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" /></>,
  presupuesto: <><path d="M21.21 15.89A10 10 0 1 1 8 2.83" /><path d="M22 12A10 10 0 0 0 12 2v10z" /></>,
  asignaciones: <><rect x="8" y="2" width="8" height="4" rx="1" /><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" /><path d="M12 11h4M12 16h4M8 11h.01M8 16h.01" /></>,
  facturas: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><path d="M16 13H8M16 17H8M10 9H8" /></>,
  proveedores: <><rect x="4" y="2" width="16" height="20" rx="2" /><path d="M9 22v-4h6v4M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01" /></>,
  control: <><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="m9 12 2 2 4-4" /></>,
  publico: <><circle cx="12" cy="12" r="10" /><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></>,
  simulacion: <><circle cx="12" cy="12" r="10" /><polygon points="10 8 16 12 10 16 10 8" /></>,
  entregas: <><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" /><polyline points="3.27 6.96 12 12.01 20.73 6.96" /><path d="M12 22.08V12" /></>,
  salir: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><path d="M21 12H9" /></>,
  plegar: <polyline points="15 18 9 12 15 6" />,
  guia: <><circle cx="12" cy="12" r="9" /><line x1="12" y1="11" x2="12" y2="16.5" /><circle cx="12" cy="7.6" r="0.6" fill="currentColor" /></>,
  buscar: <><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></>,
  arriba: <polyline points="6 15 12 9 18 15" />,
  abajo: <polyline points="6 9 12 15 18 9" />,
  orden: <><polyline points="8 10 12 6 16 10" /><polyline points="8 14 12 18 16 14" /></>,
  firma: <><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z" /></>,
  pago: <><rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /><path d="M6 12h.01M18 12h.01" /></>,
  dian: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><path d="m9 15 2 2 4-4" /></>,
  reloj: <><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></>,
  repartir: <><path d="M4 8h13" /><polyline points="14 5 17 8 14 11" /><path d="M20 16H7" /><polyline points="10 13 7 16 10 19" /></>,
  movimientos: <><path d="M7 20V5" /><polyline points="3 9 7 5 11 9" /><path d="M17 4v15" /><polyline points="13 15 17 19 21 15" /></>,
  mapa: <><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21 3 6" /><line x1="9" y1="3" x2="9" y2="18" /><line x1="15" y1="6" x2="15" y2="21" /></>,
  inscripcion: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><line x1="19" y1="8" x2="19" y2="14" /><line x1="22" y1="11" x2="16" y2="11" /></>,
  copiar: <><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 0 1 2-2h9" /></>,
  atras: <><path d="M19 12H5" /><polyline points="11 18 5 12 11 6" /></>,
  listo: <polyline points="20 6 9 17 4 12" />,
  alerta: <><path d="M12 3 2 20h20L12 3z" /><line x1="12" y1="10" x2="12" y2="14" /><line x1="12" y1="17" x2="12.01" y2="17" /></>,
  menu: <><path d="M4 7h16" /><path d="M4 12h16" /><path d="M4 17h16" /></>,
  cerrar: <><path d="M6 6l12 12" /><path d="M18 6L6 18" /></>,
  flecha: <><path d="M5 12h14" /><polyline points="13 6 19 12 13 18" /></>,
};

export type NombreIcono = keyof typeof TRAZOS;

export function Icono({ nombre, tam = 18 }: { nombre: string; tam?: number }) {
  return (
    <svg className="icono" width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {TRAZOS[nombre]}
    </svg>
  );
}

/** Marca de Centinela: un escudo con un ojo vigía que a la vez es la C, en amarillo, azul y rojo. No copia el escudo nacional ni el de ninguna entidad. */
export function Logo({ tam = 28 }: { tam?: number }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 1.5 28.5 6v9.2c0 7.6-5.1 12.9-12.5 15.3C8.6 28.1 3.5 22.8 3.5 15.2V6z" fill="#FFD100" />
      <path d="M20.6 10.4a6.5 6.5 0 1 0 0 9.2" fill="none" stroke="#0A2240" strokeWidth="3" strokeLinecap="round" />
      <circle cx="16" cy="15" r="2.4" fill="#CE1126" />
    </svg>
  );
}
