"use client";
// Guía de la vista: «En esta vista puedes ver… Como <rol>, puedes…». Sale una sola vez por vista y por rol:
// se marca como vista al mostrarse, así que al volver ya no aparece. «Ver de nuevo las guías», en el menú, las reinicia.
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useDemo, NOMBRE_ROL } from "@/lib/demo/estado";
import { GUIAS, PREFIJO_GUIA, claveGuia, hacerEnGuia, llaveGuia, type QuienGuia } from "@/lib/demo/guias";
import { Icono } from "./iconos";

const EVENTO = "centinela-guias";

/** Borra las guías vistas para que vuelvan a salir. */
export function reiniciarGuias() {
  for (const k of Object.keys(localStorage)) if (k.startsWith(PREFIJO_GUIA)) localStorage.removeItem(k);
  window.dispatchEvent(new Event(EVENTO));
}

export function GuiaVista() {
  const ruta = usePathname();
  const { usuario, listo } = useDemo();
  const clave = claveGuia(ruta);
  const quien: QuienGuia = !usuario || usuario.rol === "publico" ? "sin_rol" : usuario.rol;
  const llave = clave ? llaveGuia(clave, quien) : null;
  const [abierta, setAbierta] = useState<string | null>(null);
  useEffect(() => {
    if (!listo || !llave) return;
    const revisar = () => {
      if (localStorage.getItem(llave)) return;
      // Se marca al mostrarse: si se sale sin cerrarla, tampoco vuelve.
      localStorage.setItem(llave, new Date().toISOString());
      setAbierta(llave);
    };
    const t = setTimeout(revisar, 0);
    window.addEventListener(EVENTO, revisar);
    return () => { clearTimeout(t); window.removeEventListener(EVENTO, revisar); };
  }, [listo, llave]);
  if (!clave || !llave || abierta !== llave) return null;
  const g = GUIAS[clave];
  return (
    <aside className="guia" aria-label="Guía de esta vista">
      <span className="guia-icono" aria-hidden="true"><Icono nombre="guia" tam={18} /></span>
      <div className="guia-texto">
        <p><strong>En esta vista</strong> puedes ver {g.ver}.</p>
        <p><strong>{quien === "sin_rol" ? "Sin entrar con un rol" : `Como ${NOMBRE_ROL[quien]}`}</strong>, puedes {hacerEnGuia(g, quien)}</p>
      </div>
      <button type="button" className="btn btn-sec btn-chico guia-cerrar" onClick={() => setAbierta(null)}>Entendido</button>
    </aside>
  );
}
