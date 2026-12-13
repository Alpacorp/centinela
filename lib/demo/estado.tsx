"use client";
// Estado de la demo: quién entró y la lista de eventos (decisiones) de esta corrida.
// El estado se rehace con el motor desde los eventos. Si el servidor tiene Supabase, cada evento se guarda allí
// (el servidor lo vuelve a validar); si no, la corrida vive en este navegador.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { FacturaEntrada, SolicitudAsignacion } from "@/lib/reglas";
import {
  aplicarEvento, calcular, reconstruir, type AccionFactura, type Calculo, type EstadoDemo, type Evento, type EventoSinFirma,
} from "./eventos";
import { usuarioPorId, type UsuarioDemo } from "./usuarios";

export { INICIO_ROL, NOMBRE_ROL, USUARIOS, cargadaPor, type UsuarioDemo } from "./usuarios";
export type { AccionFactura, AsignacionDemo, Calculo, FacturaDemo } from "./eventos";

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
  /** Devuelve el id nuevo, o el error de la regla. */
  asignar: (s: Omit<SolicitudAsignacion, "id">) => { id: string } | { error: string };
  cargarFactura: (f: Omit<FacturaEntrada, "id" | "recibido" | "cantidadRecibida">, existeEnDian: boolean) => { id: string } | { error: string };
  confirmarEntrega: (id: string, cantidad: number, observacion: string) => string | null;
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
    const propios = Array.isArray(local?.eventos) ? local.eventos : [];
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
  const datos = useMemo(() => calcular(guardado), [guardado]);
  const usuario = usuarioPorId(usuarioId ?? "") ?? null;

  /** Aplica un evento con las reglas; si pasa, lo agrega y lo manda al servidor. */
  const ejecutar = useCallback(
    (parcial: EventoSinFirma): { ok: true; id: string } | { ok: false; error: string } => {
      if (!usuario) return { ok: false, error: "Entra con un rol." };
      const evento = { ...parcial, quien: usuario.id, cuando: ahora() } as Evento;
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
    confirmarEntrega: (id, cantidad, observacion) => err(ejecutar({ tipo: "confirmar_entrega", id, cantidad, observacion })),
  };
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useDemo(): Contexto {
  const c = useContext(Ctx);
  if (!c) throw new Error("useDemo fuera de ProveedorDemo");
  return c;
}
