// Usuarios de demo, uno por botón de la portada (docs/05: tabla `usuarios`). Sin contraseña.
import type { Rol, Usuario } from "@/lib/reglas";

export interface UsuarioDemo extends Usuario {
  nombre: string;
}

export const USUARIOS: UsuarioDemo[] = [
  { id: "coord-1", rol: "coordinadora", nombre: "Coordinadora de la emergencia" },
  { id: "ci-1", rol: "control_interno", nombre: "Control interno 1" },
  { id: "ci-2", rol: "control_interno", nombre: "Control interno 2" },
  { id: "pagos-1", rol: "pagos", nombre: "Pagos (ordenador del gasto)" },
  { id: "contratista-P06", rol: "contratista", nombre: "Contratista · Suministros Médicos La Cumbre" },
  { id: "revisor-1", rol: "revisor", nombre: "Revisor en terreno" },
  { id: "publico", rol: "publico", nombre: "Ciudadanía" },
];

export const usuarioPorId = (id: string) => USUARIOS.find((u) => u.id === id);

/** Nombre para mostrar de quien hizo algo. Un contratista sin usuario de demo se nombra por su empresa. */
export function nombreDeUsuario(id: string, nombreProveedor: (p: string) => string): string {
  const u = usuarioPorId(id);
  if (u) return u.nombre;
  return id.startsWith("contratista-") ? `Contratista · ${nombreProveedor(id.slice("contratista-".length))}` : id;
}

export const NOMBRE_ROL: Record<Rol, string> = {
  coordinadora: "Coordinadora",
  operador: "Operador",
  contratista: "Contratista",
  revisor: "Revisor",
  control_interno: "Control interno",
  pagos: "Pagos",
  publico: "Público",
};

export const INICIO_ROL: Record<Rol, string> = {
  coordinadora: "/coordinadora",
  operador: "/presupuesto",
  contratista: "/contratista",
  revisor: "/revisor",
  control_interno: "/pendientes",
  pagos: "/pagos",
  publico: "/publico",
};

export const cargadaPor = (proveedor: string) => `contratista-${proveedor}`;
