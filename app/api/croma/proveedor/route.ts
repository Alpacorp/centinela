import { ErrorCroma } from "@/lib/croma/cliente";
import { COSTO_VERIFICACION, nitFicticio, nitValido, verificarProveedor } from "@/lib/croma/proveedor";
import { clienteCroma } from "@/lib/croma/servidor";
import { parametros } from "@/lib/demo/datos";

// POST /api/croma/proveedor { nit, refrescar? }: verifica una empresa en RUES y SECOP por medio de Croma.
// La llave vive solo aquí, en el servidor. Un NIT ya consultado sale de la caché y no gasta créditos.
export async function POST(request: Request) {
  let cuerpo: { nit?: unknown; refrescar?: unknown };
  try {
    cuerpo = (await request.json()) as typeof cuerpo;
  } catch {
    return Response.json({ ok: false, error: "JSON inválido." }, { status: 400 });
  }
  const nit = typeof cuerpo?.nit === "string" ? cuerpo.nit.replace(/[\s.]/g, "").replace(/-\d$/, "") : cuerpo?.nit;
  if (!nitValido(nit)) return Response.json({ ok: false, error: "Escribe el NIT sin dígito de verificación: de 6 a 15 números." }, { status: 400 });
  if (nitFicticio(nit)) {
    return Response.json({ ok: false, ficticio: true, error: "Ese NIT es de la demo (empieza por 999) y no existe en el RUES. No se consulta para no gastar créditos." }, { status: 422 });
  }
  const cliente = clienteCroma();
  if (!cliente.configurado()) {
    return Response.json({ ok: false, sinLlave: true, error: "Croma no está configurado en este servidor. La demo sigue con los datos de ejemplo." }, { status: 503 });
  }
  try {
    const verificacion = await verificarProveedor(cliente, nit, parametros, { refrescar: cuerpo.refrescar === true });
    return Response.json({ ok: true, verificacion, costoSinCache: COSTO_VERIFICACION });
  } catch (e) {
    if (e instanceof ErrorCroma) return Response.json({ ok: false, error: e.message }, { status: e.tipo === "parametro" ? 400 : 502 });
    return Response.json({ ok: false, error: "No se pudo verificar el NIT." }, { status: 500 });
  }
}
