import "server-only";
// El único sitio que llama a Claude. La llave es ANTHROPIC_API_KEY, solo en el servidor; sin ella la IA se apaga y la demo sigue.
// Cada respuesta pasa por una caché en memoria y descuenta de un tope de llamadas por instancia (IA_TOPE_LLAMADAS).
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod/v4";

const MODELO = "claude-opus-5-5";
const cache = new Map<string, unknown>();
let usadas = 0;
let cliente: Anthropic | undefined;

function tope(): number {
  const n = Number(process.env.IA_TOPE_LLAMADAS);
  return Number.isSafeInteger(n) && n >= 0 ? n : 200;
}

export function iaConfigurada(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY?.trim());
}

export class ErrorIa extends Error {
  constructor(public tipo: "sin_llave" | "tope" | "fuente", mensaje: string) {
    super(mensaje);
  }
}

async function conCache<T>(clave: string, llamar: (c: Anthropic) => Promise<T>): Promise<T> {
  if (cache.has(clave)) return cache.get(clave) as T;
  if (!iaConfigurada()) throw new ErrorIa("sin_llave", "La IA no está configurada en este servidor.");
  if (usadas >= tope()) throw new ErrorIa("tope", "Se acabó el cupo de consultas a la IA de este servidor.");
  usadas += 1;
  cliente ??= new Anthropic({ timeout: 30_000, maxRetries: 1 });
  try {
    const valor = await llamar(cliente);
    cache.set(clave, valor);
    return valor;
  } catch (e) {
    if (e instanceof Anthropic.APIError) throw new ErrorIa("fuente", `La IA respondió con error ${e.status ?? ""}.`.trim());
    throw new ErrorIa("fuente", "No se pudo consultar la IA.");
  }
}

// Si un filtro de seguridad rechaza la respuesta, la API la repite con el modelo de respaldo que elija.
const respaldo = () => ({ betas: ["server-side-fallback-2026-07-01" as const], fallbacks: "default" as const });

const esquemaItem = z.object({ codigo: z.string().nullable(), motivo: z.string() });

export function pedirItem(prompt: string): Promise<{ codigo: string | null; motivo: string } | null> {
  return conCache(`item:${prompt}`, async (c) => {
    const r = await c.beta.messages.parse({
      model: MODELO, max_tokens: 2000, ...respaldo(),
      output_config: { effort: "low", format: betaZodOutputFormat(esquemaItem) },
      messages: [{ role: "user", content: prompt }],
    });
    return r.stop_reason === "refusal" ? null : (r.parsed_output ?? null);
  });
}

export function pedirResumen(prompt: string): Promise<string | null> {
  return conCache(`resumen:${prompt}`, async (c) => {
    const r = await c.beta.messages.create({
      model: MODELO, max_tokens: 2000, ...respaldo(),
      output_config: { effort: "low" },
      messages: [{ role: "user", content: prompt }],
    });
    if (r.stop_reason === "refusal") return null;
    return r.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join(" ") || null;
  });
}
