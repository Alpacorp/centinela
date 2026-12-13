import { z } from "zod";
import { promptResumen, validarResumen } from "@/lib/ia/textos";
import { ErrorIa, iaConfigurada, pedirResumen } from "@/lib/ia/servidor";

// POST /api/ia/resumen { estado, puntaje, explicacion, alertas }: Claude resume en dos frases el hallazgo de una factura (doc 05).
// Recibe solo lo que ya calculó el motor de reglas, sin nombres ni NIT; el resumen no decide nada.
const texto = z.string().max(400);
const entrada = z.object({
  estado: z.string().max(40),
  puntaje: z.number().int().min(0).max(100),
  explicacion: texto,
  alertas: z.array(z.object({ nombre: z.string().max(80), encontrado: texto, falta: texto })).max(12),
});

export async function POST(request: Request) {
  const cuerpo = entrada.safeParse(await request.json().catch(() => null));
  if (!cuerpo.success) return Response.json({ ok: false, error: "Datos del expediente inválidos." }, { status: 400 });
  if (!iaConfigurada()) return Response.json({ ok: false, sinLlave: true, error: "La IA no está configurada en este servidor. La explicación del motor está arriba." }, { status: 503 });
  try {
    const resumen = validarResumen(await pedirResumen(promptResumen(cuerpo.data)));
    if (!resumen) return Response.json({ ok: false, error: "La IA no dio un resumen útil. La explicación del motor está arriba." }, { status: 502 });
    return Response.json({ ok: true, resumen });
  } catch (e) {
    const mensaje = e instanceof ErrorIa ? e.message : "No se pudo consultar la IA.";
    return Response.json({ ok: false, error: mensaje }, { status: 502 });
  }
}
