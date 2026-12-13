import { corridaValida, registrarEvento } from "@/lib/db/registro";
import { ErrorSupabase, repositorioSupabase } from "@/lib/db/supabase";

// GET /api/decisiones?corrida=<uuid>: los eventos guardados, en orden.
// Sin Supabase configurado responde modo "local" y la demo guarda en el navegador.
export async function GET(request: Request) {
  const corrida = new URL(request.url).searchParams.get("corrida");
  const repo = repositorioSupabase();
  if (!repo) return Response.json({ modo: "local" });
  if (!corridaValida(corrida)) return Response.json({ error: "Corrida inválida." }, { status: 400 });
  try {
    return Response.json({ modo: "supabase", eventos: await repo.listar(corrida) });
  } catch (e) {
    return Response.json({ error: e instanceof ErrorSupabase ? e.message : "Error al leer." }, { status: 502 });
  }
}

// POST /api/decisiones { corrida, posicion, evento }: valida con las reglas y agrega una fila.
export async function POST(request: Request) {
  const repo = repositorioSupabase();
  if (!repo) return Response.json({ ok: false, error: "Supabase no está configurado." }, { status: 503 });
  let cuerpo: unknown;
  try {
    cuerpo = await request.json();
  } catch {
    return Response.json({ ok: false, error: "JSON inválido." }, { status: 400 });
  }
  try {
    const r = await registrarEvento(repo, cuerpo);
    return Response.json(r.cuerpo, { status: r.estado });
  } catch (e) {
    return Response.json({ ok: false, error: e instanceof ErrorSupabase ? e.message : "Error al guardar." }, { status: 502 });
  }
}
