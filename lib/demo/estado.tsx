"use client";
// Estado de la demo: quién entró y la lista de eventos (decisiones) de esta corrida.
// El estado se rehace con el motor desde los eventos. Si el servidor tiene Supabase, cada evento se guarda allí
// (el servidor lo vuelve a validar); si no, la corrida vive en este navegador.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { FacturaEntrada, SolicitudAsignacion } from "@/lib/reglas";
import {
  aplicarEvento, calcular, reconstruir, type AccionFactura, type Calculo, type EstadoDemo, type Evento, type DatosInscripcion, type EventoSinFirma, type FirmasEntrega,
} from "./eventos";
import { HOY_DEMO, recordarInscritos, semilla } from "./datos";
import { cargadaPor, usuarioPorId, type UsuarioDemo } from "./usuarios";

/** El único contratista con usuario en la demo: a su nombre se cargan las entregas de ejemplo. */
const PROVEEDOR_DEMO = "P06";

export { INICIO_ROL, NOMBRE_ROL, USUARIOS, cargadaPor, type UsuarioDemo } from "./usuarios";
export type { AccionFactura, AsignacionDemo, Calculo, CambioDemo, FacturaDemo, Firma, FirmasEntrega, MovimientoDemo } from "./eventos";
export type MovimientoNuevo = Extract<EventoSinFirma, { tipo: "registrar_movimiento" }>["movimiento"];

interface Local {
  version: 2;
  usuario: string | null;
  corrida: string;
  eventos: Evento[];
}

const CLAVE = "centinela-demo-v2";
const ahora = () => new Date().toISOString();
const nuevaCorrida = () => crypto.randomUUID();
/** Compara eventos sin importar el orden de las claves (el servidor las puede devolver en otro orden). */
const estable = (v: unknown): string =>
  v && typeof v === "object" && !Array.isArray(v)
    ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${estable((v as Record<string, unknown>)[k])}`).join(",")}}`
    : JSON.stringify(v);

export type GuardadoEn = "cargando" | "navegador" | "supabase";

interface Contexto {
  listo: boolean;
  usuario: UsuarioDemo | null;
  datos: Calculo;
  guardado: EstadoDemo;
  corrida: string;
  guardadoEn: GuardadoEn;
  /** Eventos que todavía no confirmó el servidor. */
  pendientes: number;
  aviso: string | null;
  entrarComo: (id: string | null) => void;
  reiniciar: () => void;
  /** Devuelve el error de la regla, o null si se aplicó. */
  facturaAccion: (id: string, accion: AccionFactura) => string | null;
  decidirAsignacion: (id: string, accion: "aprobar" | "rechazar", nota: string) => string | null;
  registrarMovimiento: (m: MovimientoNuevo) => { id: string } | { error: string };
  verificarRespaldo: (id: string, soporte: string) => string | null;
  repartir: (cede: string, recibe: string, puntosBp: number, justificacion: string) => { id: string } | { error: string };
  revisarReparto: (id: string, nota: string) => string | null;
  /** Devuelve el id nuevo, o el error de la regla. */
  asignar: (s: Omit<SolicitudAsignacion, "id">) => { id: string } | { error: string };
  cargarFactura: (f: Omit<FacturaEntrada, "id" | "recibido" | "cantidadRecibida">, existeEnDian: boolean) => { id: string } | { error: string };
  confirmarEntrega: (id: string, cantidad: number, observacion: string, firmas: FirmasEntrega) => string | null;
  /** El contratista inscribe una empresa con los datos que Centinela trajo de las fuentes al consultar su NIT. */
  inscribirProveedor: (proveedor: DatosInscripcion) => { id: string } | { error: string };
  /** Solo para la demo: deja tres entregas por confirmar, como si el contratista hubiera cargado tres facturas. */
  entregasDeEjemplo: () => string | null;
}

const Ctx = createContext<Contexto | null>(null);

type Pendiente = { corrida: string; posicion: number; evento: Evento };

export function ProveedorDemo({ children }: { children: ReactNode }) {
  const [usuarioId, setUsuarioId] = useState<string | null>(null);
  const [corrida, setCorrida] = useState("");
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [listo, setListo] = useState(false);
  const [guardadoEn, setGuardadoEn] = useState<GuardadoEn>("cargando");
  const [aviso, setAviso] = useState<string | null>(null);
  const [pendientes, setPendientes] = useState(0);

  // Referencias para que dos clics seguidos no trabajen sobre un estado viejo.
  const eventosRef = useRef<Evento[]>([]);
  const cola = useRef<Pendiente[]>([]);
  const enviando = useRef(false);

  const fijarEventos = useCallback((e: Evento[]) => {
    eventosRef.current = e;
    setEventos(e);
  }, []);

  const recargar = useCallback(async (c: string, mensaje: string | null) => {
    try {
      const r = await fetch(`/api/decisiones?corrida=${c}`, { cache: "no-store" });
      const j = (await r.json()) as { modo?: string; eventos?: Evento[]; error?: string };
      if (j.modo === "supabase" && j.eventos) fijarEventos(j.eventos);
      setAviso(mensaje ?? j.error ?? null);
    } catch {
      setAviso("Sin conexión con el servidor: las decisiones quedan en este navegador.");
    }
  }, [fijarEventos]);

  const vaciarCola = useCallback(async () => {
    if (enviando.current) return;
    enviando.current = true;
    try {
      while (cola.current.length > 0) {
        const p = cola.current[0];
        let r: Response;
        try {
          r = await fetch("/api/decisiones", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(p) });
        } catch {
          setAviso("No se pudo guardar en Supabase. Queda en este navegador y se reintenta con la próxima decisión.");
          break;
        }
        const j = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string; eventos?: Evento[] };
        if (r.ok && j.ok) {
          cola.current.shift();
          setAviso(null);
          setPendientes(cola.current.length);
          continue;
        }
        if (r.status === 409 && j.eventos) {
          // Otra pestaña o persona escribió en la misma corrida: manda lo guardado.
          cola.current = [];
          setPendientes(0);
          fijarEventos(j.eventos);
          setAviso(j.error ?? "Se recargaron las decisiones guardadas.");
          break;
        }
        if (r.status === 422 || r.status === 400) {
          // El servidor no aceptó el evento: se descarta y se vuelve a lo guardado.
          cola.current = [];
          setPendientes(0);
          await recargar(p.corrida, `El servidor no guardó la decisión: ${j.error ?? "no pasó las reglas"}.`);
          break;
        }
        setAviso(`No se pudo guardar en Supabase (${j.error ?? r.status}). Queda en este navegador y se reintenta con la próxima decisión.`);
        break;
      }
    } finally {
      enviando.current = false;
    }
  }, [fijarEventos, recargar]);

  // Al montar: se lee lo local y se pregunta al servidor si guarda en Supabase.
  useEffect(() => {
    let local: Local | null = null;
    try {
      localStorage.removeItem("centinela-demo-v1"); // formato anterior, sin eventos
      const t = localStorage.getItem(CLAVE);
      if (t) local = JSON.parse(t) as Local;
    } catch {
      /* estado dañado: se empieza de cero */
    }
    const c = local?.corrida && /^[0-9a-f-]{36}$/i.test(local.corrida) ? local.corrida : nuevaCorrida();
    // Las entregas confirmadas antes de que se pidieran firmas se conservan, marcadas como «sin firma registrada».
    const sinFirma = { nombre: "Sin firma registrada", trazo: "" };
    const propios = (Array.isArray(local?.eventos) ? local.eventos : []).map((e) =>
      e.tipo === "confirmar_entrega" && !e.firmas ? { ...e, firmas: { entrega: sinFirma, recibe: sinFirma } } : e);
    /* eslint-disable react-hooks/set-state-in-effect -- se lee una sola vez al montar */
    setUsuarioId(local?.usuario ?? null);
    setCorrida(c);
    fijarEventos(propios);
    setListo(true);
    /* eslint-enable react-hooks/set-state-in-effect */

    (async () => {
      try {
        const r = await fetch(`/api/decisiones?corrida=${c}`, { cache: "no-store" });
        const j = (await r.json()) as { modo?: string; eventos?: Evento[]; error?: string };
        if (j.modo !== "supabase" || !j.eventos) {
          setGuardadoEn("navegador");
          if (j.error) setAviso(j.error);
          return;
        }
        setGuardadoEn("supabase");
        const servidor = j.eventos;
        const esPrefijo = servidor.length <= propios.length && servidor.every((e, i) => estable(e) === estable(propios[i]));
        if (esPrefijo && propios.length > servidor.length) {
          // Decisiones tomadas antes de conectar o sin red: se suben en orden.
          cola.current = propios.slice(servidor.length).map((evento, k) => ({ corrida: c, posicion: servidor.length + k, evento }));
          setPendientes(cola.current.length);
          void vaciarCola();
        } else if (!esPrefijo) {
          fijarEventos(servidor);
        }
      } catch {
        setGuardadoEn("navegador");
      }
    })();
  }, [fijarEventos, vaciarCola]);

  useEffect(() => {
    if (!listo) return;
    const l: Local = { version: 2, usuario: usuarioId, corrida, eventos };
    localStorage.setItem(CLAVE, JSON.stringify(l));
  }, [usuarioId, corrida, eventos, listo]);

  const { estado: guardado, error: errorReconstruir } = useMemo(() => reconstruir(eventos), [eventos]);
  const datos = useMemo(() => {
    // Antes de calcular, deja los nombres de los inscritos donde las pantallas los buscan (`nombreProveedor`).
    recordarInscritos(guardado.inscritos);
    return calcular(guardado);
  }, [guardado]);
  const usuario = usuarioPorId(usuarioId ?? "") ?? null;

  /** Aplica un evento con las reglas; si pasa, lo agrega y lo manda al servidor. */
  const ejecutar = useCallback(
    (parcial: EventoSinFirma, quien?: string): { ok: true; id: string } | { ok: false; error: string } => {
      if (!usuario) return { ok: false, error: "Entra con un rol." };
      const evento = { ...parcial, quien: quien ?? usuario.id, cuando: ahora() } as Evento;
      const actuales = eventosRef.current;
      const base = actuales === eventos ? guardado : reconstruir(actuales).estado;
      const r = aplicarEvento(base, evento, actuales === eventos ? datos : undefined);
      if (!r.ok) return r;
      fijarEventos([...actuales, evento]);
      if (guardadoEn === "supabase") {
        cola.current.push({ corrida, posicion: actuales.length, evento });
        setPendientes(cola.current.length);
        void vaciarCola();
      }
      return { ok: true, id: r.id };
    },
    [usuario, eventos, guardado, datos, guardadoEn, corrida, fijarEventos, vaciarCola],
  );

  const err = (r: { ok: boolean; error?: string }) => (r.ok ? null : r.error ?? "Error");

  const valor: Contexto = {
    listo, usuario, datos, guardado, corrida, guardadoEn, pendientes,
    aviso: aviso ?? (errorReconstruir ? `Hay decisiones guardadas que ya no pasan las reglas: ${errorReconstruir}` : null),
    entrarComo: (id) => setUsuarioId(id),
    reiniciar: () => {
      // No se borra nada: se abre una corrida nueva y la anterior queda guardada.
      cola.current = [];
      setPendientes(0);
      setAviso(null);
      setCorrida(nuevaCorrida());
      fijarEventos([]);
    },
    facturaAccion: (id, accion) => err(ejecutar({ tipo: "factura", id, accion })),
    decidirAsignacion: (id, accion, nota) => err(ejecutar({ tipo: "decidir_asignacion", id, accion, nota })),
    asignar: (solicitud) => {
      const r = ejecutar({ tipo: "asignar", solicitud });
      return r.ok ? { id: r.id } : { error: r.error };
    },
    cargarFactura: (factura, existeEnDian) => {
      const r = ejecutar({ tipo: "cargar_factura", factura, existeEnDian });
      return r.ok ? { id: r.id } : { error: r.error };
    },
    inscribirProveedor: (proveedor) => {
      const r = ejecutar({ tipo: "inscribir_proveedor", proveedor });
      return r.ok ? { id: r.id } : { error: r.error };
    },
    entregasDeEjemplo: () => {
      // Solo para la demo: simula que el contratista de la demo cargó tres facturas, para que el revisor tenga qué confirmar.
      const prov = semilla.proveedores.find((p) => p.id === PROVEEDOR_DEMO);
      const asignacion = datos.asignaciones.find((a) => a.proveedor === PROVEEDOR_DEMO && a.revision.reservaCupo && a.decisionActual !== "Rechazada");
      if (!prov || !asignacion) return "No hay una asignación aprobada para las entregas de ejemplo.";
      const serie = guardado.facturasNuevas.length;
      for (const [k, [item, cantidad]] of ([["R09", 60], ["R09", 40], ["R10", 1]] as const).entries()) {
        const precio = semilla.precios.find((p) => p.codigo === item)!.precio;
        const r = ejecutar({ tipo: "cargar_factura", existeEnDian: true, factura: {
          fecha: HOY_DEMO, proveedor: prov.id, nit: prov.nit, numero: `EJ-${serie + k + 1}`, rubro: asignacion.rubro, item, cantidad, precioUnitario: precio,
          municipio: asignacion.municipio, entidad: "UNGRD (coordinador)", cufe: `cufe-ej-${corrida.slice(0, 4)}-${serie + k + 1}`, asignacion: asignacion.id,
        } }, cargadaPor(prov.id));
        if (!r.ok) return r.error;
      }
      return null;
    },
    confirmarEntrega: (id, cantidad, observacion, firmas) => err(ejecutar({ tipo: "confirmar_entrega", id, cantidad, observacion, firmas })),
    registrarMovimiento: (movimiento) => {
      const r = ejecutar({ tipo: "registrar_movimiento", movimiento });
      return r.ok ? { id: r.id } : { error: r.error };
    },
    verificarRespaldo: (id, soporte) => err(ejecutar({ tipo: "verificar_respaldo", id, soporte })),
    repartir: (cede, recibe, puntosBp, justificacion) => {
      const r = ejecutar({ tipo: "repartir", cede, recibe, puntosBp, justificacion });
      return r.ok ? { id: r.id } : { error: r.error };
    },
    revisarReparto: (id, nota) => err(ejecutar({ tipo: "revisar_reparto", id, nota })),
  };
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useDemo(): Contexto {
  const c = useContext(Ctx);
  if (!c) throw new Error("useDemo fuera de ProveedorDemo");
  return c;
}
