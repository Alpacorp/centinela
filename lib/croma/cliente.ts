// Cliente de Croma (docs/04-datos-y-croma.md). Sin Next ni variables de entorno: la llave, la caché y `fetch` se inyectan,
// así se prueba sin red. Reglas: toda respuesta pasa por la caché, cada consulta nueva descuenta de un tope de créditos
// y la llave nunca aparece en un error ni en un registro.

export const ENDPOINTS = {
  rues: { ruta: "/co/rues/entity-by-nit/v1", creditos: 10, fuente: "RUES" },
  perfilSecop: { ruta: "/co/secop/profile/v1", creditos: 1, fuente: "SECOP" },
  sancionesSecop: { ruta: "/co/secop/sanctions-search/v1", creditos: 1, fuente: "SECOP, sanciones" },
  sigep: { ruta: "/co/sigep/servants-search/v1", creditos: 1, fuente: "SIGEP" },
  dian: { ruta: "/co/dian/electronic-document/v1", creditos: 10, fuente: "DIAN" },
} as const;
export type Endpoint = keyof typeof ENDPOINTS;

export type TipoErrorCroma = "sin_llave" | "parametro" | "llave" | "limite" | "fuente" | "red" | "tope" | "en_cola";

const MENSAJES: Record<TipoErrorCroma, string> = {
  sin_llave: "Croma no está configurado en este servidor.",
  parametro: "Croma rechazó la consulta: revisa el dato enviado.",
  llave: "Croma rechazó la llave del servidor.",
  limite: "Croma pide esperar: se alcanzó el límite de consultas.",
  fuente: "La fuente oficial no respondió. Se puede intentar más tarde.",
  red: "No se pudo llegar a Croma.",
  tope: "Se alcanzó el tope de créditos de esta demostración. Lo ya consultado sigue en caché.",
  en_cola: "La consulta quedó en cola y no terminó a tiempo.",
};

/** Error de Croma sin datos sensibles: ni la llave ni el cuerpo enviado. */
export class ErrorCroma extends Error {
  constructor(readonly tipo: TipoErrorCroma, readonly codigo: string | null = null, readonly estado: number | null = null) {
    super(MENSAJES[tipo]);
    this.name = "ErrorCroma";
  }
}

export interface EntradaCache {
  datos: unknown;
  asOf: string | null;
  consultadoEn: string;
  creditos: number;
}

export interface CacheCroma {
  leer(clave: string): Promise<EntradaCache | null>;
  guardar(clave: string, entrada: EntradaCache): Promise<void>;
}

export function cacheEnMemoria(): CacheCroma & { claves(): string[] } {
  const m = new Map<string, EntradaCache>();
  return {
    leer: async (clave) => m.get(clave) ?? null,
    guardar: async (clave, entrada) => void m.set(clave, entrada),
    claves: () => [...m.keys()],
  };
}

/** La clave de caché: endpoint más parámetros en orden, sin `cache` (que solo decide si se refresca). */
export function claveCache(ruta: string, cuerpo: Record<string, unknown>): string {
  const orden = Object.keys(cuerpo).filter((k) => k !== "cache").sort();
  return `${ruta}?${orden.map((k) => `${k}=${JSON.stringify(cuerpo[k])}`).join("&")}`;
}

export interface RespuestaCroma<T> {
  datos: T;
  /** Fecha del dato según la fuente, si la informa. */
  asOf: string | null;
  consultadoEn: string;
  deCache: boolean;
  /** Créditos que costó esta llamada (0 si salió de la caché). */
  creditos: number;
}

export interface OpcionesCliente {
  llave: string | undefined;
  cache: CacheCroma;
  fetch?: typeof fetch;
  base?: string;
  /** Créditos que este cliente puede gastar en total. */
  topeCreditos: number;
  ahora?: () => Date;
  /** Espera entre consultas de un trabajo en cola y cuántas veces se consulta. */
  esperaColaMs?: number;
  intentosCola?: number;
  tiempoMaximoMs?: number;
  /** Cuánto se recuerda que una fuente no respondió, para no hacer esperar otra vez a quien consulta lo mismo. */
  recordarFalloMs?: number;
}

const ERROR_POR_ESTADO = (estado: number): TipoErrorCroma =>
  estado === 400 || estado === 404 || estado === 422 ? "parametro" : estado === 401 || estado === 403 ? "llave" : estado === 429 ? "limite" : "fuente";

export function crearCliente(op: OpcionesCliente) {
  const pedir = op.fetch ?? fetch;
  const base = op.base ?? "https://api.croma.run";
  const ahora = op.ahora ?? (() => new Date());
  let gastado = 0;
  const fallos = new Map<string, { error: ErrorCroma; hasta: number }>();

  async function leerJson(r: Response): Promise<Record<string, unknown>> {
    try {
      return (await r.json()) as Record<string, unknown>;
    } catch {
      return {};
    }
  }

  async function llamar(url: string, init: RequestInit): Promise<Response> {
    try {
      return await pedir(url, { ...init, signal: AbortSignal.timeout(op.tiempoMaximoMs ?? 30_000) });
    } catch {
      throw new ErrorCroma("red");
    }
  }

  /** Un trabajo en cola se consulta en /jobs/<id>, sin costo, hasta que termina. */
  async function esperarTrabajo(sobre: Record<string, unknown>, cabeceras: HeadersInit): Promise<Record<string, unknown>> {
    const trabajo = (sobre.job ?? {}) as { id?: string; status_url?: string };
    const url = trabajo.status_url ?? (trabajo.id ? `${base}/jobs/${trabajo.id}` : null);
    if (!url || !url.startsWith(`${base}/jobs/`)) throw new ErrorCroma("en_cola");
    for (let i = 0; i < (op.intentosCola ?? 10); i++) {
      await new Promise((r) => setTimeout(r, op.esperaColaMs ?? 2_000));
      const r = await llamar(url, { method: "GET", headers: cabeceras });
      const j = await leerJson(r);
      const estado = ((j.job ?? {}) as { status?: string }).status ?? (j.status as string | undefined);
      if (estado === "completed") return j;
      if (estado === "failed") throw new ErrorCroma("fuente", "job_failed", r.status);
    }
    throw new ErrorCroma("en_cola");
  }

  return {
    /** Créditos gastados por este cliente desde que se creó. */
    gastado: () => gastado,
    configurado: () => Boolean(op.llave),

    async consultar<T>(endpoint: Endpoint, cuerpo: Record<string, unknown>, opciones: { refrescar?: boolean } = {}): Promise<RespuestaCroma<T>> {
      const { ruta, creditos } = ENDPOINTS[endpoint];
      const clave = claveCache(ruta, cuerpo);
      if (!opciones.refrescar) {
        const guardado = await op.cache.leer(clave);
        if (guardado) return { datos: guardado.datos as T, asOf: guardado.asOf, consultadoEn: guardado.consultadoEn, deCache: true, creditos: 0 };
      }
      if (!op.llave) throw new ErrorCroma("sin_llave");
      const fallo = fallos.get(clave);
      if (fallo && !opciones.refrescar && fallo.hasta > ahora().getTime()) throw fallo.error;
      if (gastado + creditos > op.topeCreditos) throw new ErrorCroma("tope");
      const recordar = (error: ErrorCroma): ErrorCroma => {
        if (error.tipo === "fuente" || error.tipo === "red" || error.tipo === "en_cola") fallos.set(clave, { error, hasta: ahora().getTime() + (op.recordarFalloMs ?? 120_000) });
        return error;
      };

      const cabeceras = { Authorization: `Bearer ${op.llave}`, "Content-Type": "application/json" };
      const r = await llamar(`${base}${ruta}`, { method: "POST", headers: cabeceras, body: JSON.stringify(opciones.refrescar ? { ...cuerpo, cache: false } : cuerpo) }).catch((e: ErrorCroma) => { throw recordar(e); });
      let sobre = await leerJson(r);
      // Una consulta mal formada o con la llave mala no llega a la fuente: no se cuenta contra el tope.
      if (r.status !== 400 && r.status !== 401 && r.status !== 403 && r.status !== 422) gastado += creditos;
      if (r.status === 202) sobre = await esperarTrabajo(sobre, cabeceras).catch((e: ErrorCroma) => { throw recordar(e); });
      else if (!r.ok) {
        const e = (sobre.error ?? {}) as { code?: string };
        throw recordar(new ErrorCroma(ERROR_POR_ESTADO(r.status), typeof e.code === "string" ? e.code : null, r.status));
      }
      const datos = sobre.data as T;
      if (datos === undefined || datos === null) throw recordar(new ErrorCroma("fuente", "sin_datos", r.status));
      fallos.delete(clave);
      const fecha = (datos as { as_of?: unknown }).as_of;
      const asOf = typeof fecha === "string" ? fecha : null;
      const entrada: EntradaCache = { datos, asOf, consultadoEn: ahora().toISOString(), creditos };
      await op.cache.guardar(clave, entrada);
      return { datos, asOf, consultadoEn: entrada.consultadoEn, deCache: false, creditos };
    },
  };
}

export type ClienteCroma = ReturnType<typeof crearCliente>;
