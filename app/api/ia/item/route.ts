import { z } from "zod";
import { semilla } from "@/lib/demo/datos";
import { itemsPermitidos, limpiarDescripcion, promptItem, validarSugerencia } from "@/lib/ia/textos";
import { ErrorIa, iaConfigurada, pedirItem } from "@/lib/ia/servidor";

// POST /api/ia/item { descripcion, rubro }: Claude sugiere el ítem de referencia de una línea de factura (doc 05).
// Solo puede escoger entre los ítems del rubro, y una persona confirma la sugerencia antes de cargar la factura.
const entrada = z.object({ descripcion: z.string().min(3).max(1000), rubro: z.string().min(1).max(60) });

export async function POST(request: Request) {
  const cuerpo = entrada.safeParse(await request.json().catch(() => null));
  if (!cuerpo.success) return Response.json({ ok: false, error: "Escribe la descripción de la línea de la factura." }, { status: 400 });
  const items = itemsPermitidos(semilla.precios, cuerpo.data.rubro);
  if (items.length === 0) return Response.json({ ok: false, error: "Ese rubro no tiene ítems de referencia." }, { status: 400 });
  if (!iaConfigurada()) return Response.json({ ok: false, sinLlave: true, error: "La IA no está configurada en este servidor. Elige el ítem de la lista." }, { status: 503 });
  try {
    const respuesta = await pedirItem(promptItem(limpiarDescripcion(cuerpo.data.descripcion), items));
    return Response.json({ ok: true, sugerencia: validarSugerencia(respuesta, items) });
  } catch (e) {
    const mensaje = e instanceof ErrorIa ? e.message : "No se pudo consultar la IA.";
    return Response.json({ ok: false, error: `${mensaje} Elige el ítem de la lista.` }, { status: 502 });
  }
}
