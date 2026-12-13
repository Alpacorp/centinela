// Guardar decisiones sin depender de Next ni de Supabase: el repositorio se inyecta.
// El servidor no confía en el navegador: rehace el estado con los eventos guardados y aplica las reglas otra vez.
import { aplicarEvento, esquemaEvento, reconstruir, type Evento } from "@/lib/demo/eventos";

export interface FilaDecision {
  corrida: string;
  posicion: number;
  objeto: "factura" | "asignacion" | "movimiento" | "reparto" | "proveedor";
  objeto_id: string;
  accion: string;
  nota: string;
  quien: string;
  cuando: string;
  evento: Evento;
}

export interface RepositorioDecisiones {
  listar(corrida: string): Promise<Evento[]>;
  /** Inserta una fila. Devuelve "conflicto" si la posición ya está ocupada (otra pestaña escribió antes). */
  agregar(fila: FilaDecision): Promise<"ok" | "conflicto">;
}

export type RespuestaRegistro =
  | { estado: 200; cuerpo: { ok: true; id: string; posicion: number } }
  | { estado: 400 | 409 | 422; cuerpo: { ok: false; error: string; eventos?: Evento[] } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const corridaValida = (c: unknown): c is string => typeof c === "string" && UUID.test(c);

/** Tolerancia para la hora que manda el navegador; si se pasa, manda la del servidor. */
const DESFASE_MS = 5 * 60 * 1000;

export async function registrarEvento(repo: RepositorioDecisiones, cuerpo: unknown, ahora = new Date()): Promise<RespuestaRegistro> {
  const c = cuerpo as { corrida?: unknown; posicion?: unknown; evento?: unknown } | null;
  if (!c || !corridaValida(c.corrida)) return { estado: 400, cuerpo: { ok: false, error: "Corrida inválida." } };
  if (typeof c.posicion !== "number" || !Number.isInteger(c.posicion) || c.posicion < 0) return { estado: 400, cuerpo: { ok: false, error: "Posición inválida." } };
  const leido = esquemaEvento.safeParse(c.evento);
  if (!leido.success) return { estado: 400, cuerpo: { ok: false, error: "Evento con forma inválida." } };
  let evento = leido.data;
  if (Math.abs(Date.parse(evento.cuando) - ahora.getTime()) > DESFASE_MS) evento = { ...evento, cuando: ahora.toISOString() };

  const eventos = await repo.listar(c.corrida);
  if (c.posicion !== eventos.length) return { estado: 409, cuerpo: { ok: false, error: "Alguien guardó antes en esta corrida. Tu última decisión no se guardó: se recargó lo guardado, revisa y vuelve a decidir.", eventos } };
  const previo = reconstruir(eventos);
  if (previo.error) return { estado: 409, cuerpo: { ok: false, error: `La corrida guardada no pasa las reglas (${previo.error}).`, eventos } };
  const r = aplicarEvento(previo.estado, evento);
  if (!r.ok) return { estado: 422, cuerpo: { ok: false, error: r.error } };

  const res = await repo.agregar({
    corrida: c.corrida, posicion: c.posicion, objeto: r.objeto, objeto_id: r.id, accion: r.decision.accion,
    nota: r.decision.nota, quien: evento.quien, cuando: evento.cuando, evento,
  });
  if (res === "conflicto") return { estado: 409, cuerpo: { ok: false, error: "Alguien guardó antes en esta corrida. Tu última decisión no se guardó: se recargó lo guardado, revisa y vuelve a decidir.", eventos: await repo.listar(c.corrida) } };
  return { estado: 200, cuerpo: { ok: true, id: r.id, posicion: c.posicion } };
}

/** Repositorio en memoria para las pruebas. */
export function repositorioEnMemoria(): RepositorioDecisiones & { filas: FilaDecision[] } {
  const filas: FilaDecision[] = [];
  return {
    filas,
    async listar(corrida) {
      return filas.filter((f) => f.corrida === corrida).sort((a, b) => a.posicion - b.posicion).map((f) => f.evento);
    },
    async agregar(fila) {
      if (filas.some((f) => f.corrida === fila.corrida && f.posicion === fila.posicion)) return "conflicto";
      filas.push(fila);
      return "ok";
    },
  };
}
