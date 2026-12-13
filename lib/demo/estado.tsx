"use client";
// Estado de la demo en el navegador: quién entró y las decisiones tomadas.
// Todo se recalcula con el motor de reglas. Cuando entre Supabase, las decisiones van a la tabla `decisiones`.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  activarViaUrgente, cuadreRubros, decidirAsignacionEnRevision, decidirFacturaEnRevision, liberarRetenida, pedirSoporte,
  procesar, rechazarFactura, registrarPago, reservaCupo, resumenAportes, revisarViaUrgente,
  type AsignacionFlujo, type Decision, type FacturaEntrada, type FacturaFlujo, type Reserva, type Resultado, type Rol, type SolicitudAsignacion,
  type Usuario,
} from "@/lib/reglas";
import { parametros, semilla } from "./datos";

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
  control_interno: "/control",
  pagos: "/pagos",
  publico: "/publico",
};

interface Liberacion {
  factura: string;
  revisa: string;
  justificacion: string;
  cuando: string;
}

interface Guardado {
  version: 1;
  usuario: string | null;
  facturas: Record<string, FacturaFlujo>;
  asignaciones: Record<string, { decision: AsignacionFlujo["decision"]; liberadaDesde?: number }>;
  nuevas: (SolicitudAsignacion & { asignadaPor: string })[];
  liberaciones: Liberacion[];
  decisiones: Decision[];
  /** Facturas cargadas en la demo por el contratista. */
  facturasNuevas: FacturaEntrada[];
  /** CUFE que la DIAN simulada no reconoce (se elige al cargar). */
  noExistenDian: string[];
  /** Entregas confirmadas en terreno: cantidad recibida por factura. */
  entregas: Record<string, { cantidad: number; observacion: string; revisor: string }>;
}

const VACIO: Guardado = {
  version: 1, usuario: null, facturas: {}, asignaciones: {}, nuevas: [], liberaciones: [], decisiones: [],
  facturasNuevas: [], noExistenDian: [], entregas: {},
};
const CLAVE = "centinela-demo-v1";
const ahora = () => new Date().toISOString();

export const cargadaPor = (proveedor: string) => `contratista-${proveedor}`;

function calcular(g: Guardado) {
  const rechazadas = new Map(
    Object.entries(g.asignaciones)
      .filter(([, v]) => v.decision === "Rechazada")
      .map(([id, v]) => [id, v.liberadaDesde ?? Number.MAX_SAFE_INTEGER] as [string, number]),
  );
  const todas = [...semilla.asignaciones, ...g.nuevas];
  const facturasEntrada = [...semilla.facturas, ...g.facturasNuevas].map((f) => {
    const e = g.entregas[f.id];
    return e ? { ...f, recibido: true, cantidadRecibida: e.cantidad } : f;
  });
  const noExisten = new Set(g.noExistenDian);
  const r = procesar({ ...semilla, asignaciones: todas, facturas: facturasEntrada }, parametros, {
    rechazadas, existeEnDian: (cufe) => !noExisten.has(cufe),
  });
  const asignaciones = r.asignaciones.map((a) => ({
    ...a,
    decisionActual: (g.asignaciones[a.id]?.decision ?? a.decision) as AsignacionFlujo["decision"],
    asignadaPor: g.nuevas.find((n) => n.id === a.id)?.asignadaPor ?? "coord-1",
  }));
  const facturas = r.facturas.map((f) => {
    const flujo: FacturaFlujo = g.facturas[f.id] ?? {
      id: f.id, estado: f.evaluacion.estado, semaforo: f.evaluacion.semaforo, cargadaPor: cargadaPor(f.proveedor),
      viaUrgente: null, recobroPendiente: false,
    };
    return { ...f, flujo };
  });
  const reservas: Reserva[] = asignaciones
    .filter((a) => a.revision.reservaCupo && reservaCupo(a.decisionActual))
    .map((a) => ({ rubro: a.rubro, proveedor: a.proveedor, monto: a.monto, fuente: a.fuente }));
  const cuadre = cuadreRubros(
    semilla.movimientos, semilla.rubros, semilla.cambios, reservas,
    facturas.map((f) => ({ rubro: f.rubro, valor: f.evaluacion.valor, estado: f.flujo.estado })), parametros,
  );
  return { ...r, asignaciones, facturas, reservas, cuadre, aportes: resumenAportes(semilla.movimientos, reservas) };
}

export type Calculo = ReturnType<typeof calcular>;
export type FacturaDemo = Calculo["facturas"][number];
export type AsignacionDemo = Calculo["asignaciones"][number];

interface Contexto {
  listo: boolean;
  usuario: UsuarioDemo | null;
  datos: Calculo;
  guardado: Guardado;
  entrarComo: (id: string | null) => void;
  reiniciar: () => void;
  /** Devuelve el error de la regla, o null si se aplicó. */
  facturaAccion: (id: string, accion: AccionFactura) => string | null;
  decidirAsignacion: (id: string, accion: "aprobar" | "rechazar", nota: string) => string | null;
  asignar: (s: Omit<SolicitudAsignacion, "id">) => string;
  cargarFactura: (f: Omit<FacturaEntrada, "id" | "recibido" | "cantidadRecibida">, existeEnDian: boolean) => string;
  confirmarEntrega: (id: string, cantidad: number, observacion: string) => string | null;
}

export type AccionFactura =
  | { tipo: "aprobar" | "rechazar" | "soporte"; nota: string }
  | { tipo: "via_urgente"; justificacion: string }
  | { tipo: "revisar_via_urgente"; resultado: "confirmada" | "rechazada"; nota: string }
  | { tipo: "firmar_liberacion"; justificacion: string }
  | { tipo: "pagar" };

const Ctx = createContext<Contexto | null>(null);

export function ProveedorDemo({ children }: { children: ReactNode }) {
  const [g, setG] = useState<Guardado>(VACIO);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    try {
      const t = localStorage.getItem(CLAVE);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- se lee una sola vez al montar
      if (t) setG({ ...VACIO, ...(JSON.parse(t) as Guardado) });
    } catch {
      /* estado dañado: se empieza de cero */
    }
    setListo(true);
  }, []);

  useEffect(() => {
    if (listo) localStorage.setItem(CLAVE, JSON.stringify(g));
  }, [g, listo]);

  const datos = useMemo(() => calcular(g), [g]);
  const usuario = USUARIOS.find((u) => u.id === g.usuario) ?? null;

  const aplicar = useCallback(
    <T,>(r: Resultado<T>, cambio: (g: Guardado, v: T) => Guardado): string | null => {
      if (!r.ok) return r.error;
      setG((prev) => ({ ...cambio(prev, r.valor), decisiones: [...prev.decisiones, r.decision] }));
      return null;
    },
    [],
  );

  const facturaAccion = useCallback(
    (id: string, a: AccionFactura): string | null => {
      if (!usuario) return "Entra con un rol.";
      const f = datos.facturas.find((x) => x.id === id);
      if (!f) return "Factura desconocida.";
      const t = ahora();
      const guardar = (gg: Guardado, v: FacturaFlujo) => ({ ...gg, facturas: { ...gg.facturas, [id]: v } });
      switch (a.tipo) {
        case "aprobar":
          return aplicar(decidirFacturaEnRevision(f.flujo, usuario, "aprobar", a.nota, t), guardar);
        case "rechazar":
          return aplicar(rechazarFactura(f.flujo, usuario, a.nota, t), guardar);
        case "soporte":
          return aplicar(pedirSoporte(f.flujo, usuario, a.nota, t), guardar);
        case "via_urgente":
          return aplicar(activarViaUrgente(f.flujo, usuario, a.justificacion, t), guardar);
        case "revisar_via_urgente":
          return aplicar(revisarViaUrgente(f.flujo, usuario, a.resultado, a.nota, t), guardar);
        case "pagar":
          return aplicar(registrarPago(f.flujo, usuario, t), guardar);
        case "firmar_liberacion": {
          const pendiente = g.liberaciones.find((l) => l.factura === id);
          if (!pendiente) {
            // Firma 1: control interno.
            if (usuario.rol !== "control_interno") return "La primera firma es de control interno.";
            if (usuario.id === f.flujo.cargadaPor) return "Separación de funciones: quien cargó la factura no la libera.";
            if (f.flujo.estado !== "Retenida") return "La factura no está Retenida.";
            if (!a.justificacion.trim()) return "Liberar una factura retenida pide justificación.";
            setG((prev) => ({
              ...prev,
              liberaciones: [...prev.liberaciones, { factura: id, revisa: usuario.id, justificacion: a.justificacion.trim(), cuando: t }],
              decisiones: [...prev.decisiones, { objeto: "factura", id, accion: "liberar:firma_1", nota: a.justificacion.trim(), quien: usuario.id, cuando: t }],
            }));
            return null;
          }
          // Firma 2: pagos.
          const revisa = USUARIOS.find((u) => u.id === pendiente.revisa)!;
          return aplicar(liberarRetenida(f.flujo, revisa, usuario, pendiente.justificacion, t), (gg, v) => ({
            ...guardar(gg, v),
            liberaciones: gg.liberaciones.filter((l) => l.factura !== id),
          }));
        }
      }
    },
    [usuario, datos, g.liberaciones, aplicar],
  );

  const decidirAsignacion = useCallback(
    (id: string, accion: "aprobar" | "rechazar", nota: string): string | null => {
      if (!usuario) return "Entra con un rol.";
      const a = datos.asignaciones.find((x) => x.id === id);
      if (!a) return "Asignación desconocida.";
      const flujo: AsignacionFlujo = { id, decision: a.decisionActual, asignadaPor: a.asignadaPor };
      return aplicar(decidirAsignacionEnRevision(flujo, usuario, accion, nota, ahora()), (gg, v) => ({
        ...gg,
        asignaciones: {
          ...gg.asignaciones,
          [id]: { decision: v.decision, liberadaDesde: semilla.asignaciones.length + gg.nuevas.length },
        },
      }));
    },
    [usuario, datos, aplicar],
  );

  const asignar = useCallback(
    (s: Omit<SolicitudAsignacion, "id">): string => {
      const id = `A${String(semilla.asignaciones.length + g.nuevas.length + 1).padStart(2, "0")}`;
      const quien = usuario?.id ?? "coord-1";
      setG((prev) => ({
        ...prev,
        nuevas: [...prev.nuevas, { ...s, id, asignadaPor: quien }],
        decisiones: [...prev.decisiones, { objeto: "asignacion", id, accion: "asignar", nota: "", quien, cuando: ahora() }],
      }));
      return id;
    },
    [usuario, g.nuevas.length],
  );

  const cargarFactura = useCallback(
    (f: Omit<FacturaEntrada, "id" | "recibido" | "cantidadRecibida">, existeEnDian: boolean): string => {
      const id = `F${String(semilla.facturas.length + g.facturasNuevas.length + 1).padStart(2, "0")}`;
      const quien = usuario?.id ?? cargadaPor(f.proveedor);
      setG((prev) => ({
        ...prev,
        facturasNuevas: [...prev.facturasNuevas, { ...f, id, recibido: false, cantidadRecibida: null }],
        noExistenDian: existeEnDian ? prev.noExistenDian : [...prev.noExistenDian, f.cufe],
        decisiones: [...prev.decisiones, { objeto: "factura", id, accion: "cargar", nota: `CUFE ${f.cufe}`, quien, cuando: ahora() }],
      }));
      return id;
    },
    [usuario, g.facturasNuevas.length],
  );

  const confirmarEntrega = useCallback(
    (id: string, cantidad: number, observacion: string): string | null => {
      if (!usuario) return "Entra con un rol.";
      if (usuario.rol !== "revisor") return "Solo el revisor en terreno confirma la entrega.";
      const f = datos.facturas.find((x) => x.id === id);
      if (!f) return "Factura desconocida.";
      if (usuario.id === f.flujo.cargadaPor) return "Separación de funciones: el contratista no confirma su propia entrega.";
      if (!Number.isInteger(cantidad) || cantidad < 0) return "La cantidad recibida debe ser un número entero.";
      if (cantidad < f.cantidad && !observacion.trim()) return "Si falta algo, escribe la observación.";
      setG((prev) => ({
        ...prev,
        entregas: { ...prev.entregas, [id]: { cantidad, observacion: observacion.trim(), revisor: usuario.id } },
        decisiones: [...prev.decisiones, { objeto: "factura", id, accion: "confirmar_entrega", nota: `${cantidad} de ${f.cantidad}${observacion ? ` · ${observacion}` : ""}`, quien: usuario.id, cuando: ahora() }],
      }));
      return null;
    },
    [usuario, datos],
  );

  const valor: Contexto = {
    listo, usuario, datos, guardado: g,
    entrarComo: (id) => setG((prev) => ({ ...prev, usuario: id })),
    reiniciar: () => setG({ ...VACIO, usuario: g.usuario }),
    facturaAccion, decidirAsignacion, asignar, cargarFactura, confirmarEntrega,
  };
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useDemo(): Contexto {
  const c = useContext(Ctx);
  if (!c) throw new Error("useDemo fuera de ProveedorDemo");
  return c;
}
