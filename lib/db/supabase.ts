import "server-only";
// Acceso a Supabase solo desde el servidor, con la llave secreta en variables de entorno.
// El navegador nunca habla con Supabase: las tablas tienen RLS sin políticas para anon y authenticated.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Evento } from "@/lib/demo/eventos";
import type { FilaDecision, RepositorioDecisiones } from "./registro";

let cliente: SupabaseClient | null | undefined;

function conectar(): SupabaseClient | null {
  if (cliente !== undefined) return cliente;
  const url = process.env.SUPABASE_URL;
  const llave = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  cliente = url && llave ? createClient(url, llave, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
  return cliente;
}

export const supabaseConfigurado = () => conectar() !== null;

/** Error sin datos sensibles: nunca incluye la llave ni la URL. */
export class ErrorSupabase extends Error {}

export function repositorioSupabase(): RepositorioDecisiones | null {
  const db = conectar();
  if (!db) return null;
  return {
    async listar(corrida) {
      const { data, error } = await db.from("decisiones").select("evento").eq("corrida", corrida).order("posicion", { ascending: true });
      if (error) throw new ErrorSupabase(`No se pudieron leer las decisiones (${error.code ?? "sin código"}).`);
      return (data ?? []).map((f) => f.evento as Evento);
    },
    async agregar(fila: FilaDecision) {
      const { error } = await db.from("decisiones").insert(fila);
      if (!error) return "ok";
      if (error.code === "23505") return "conflicto"; // posición repetida en la corrida
      throw new ErrorSupabase(`No se pudo guardar la decisión (${error.code ?? "sin código"}).`);
    },
  };
}
