"use client";
// Guía de la vista: «En esta vista puedes ver… Como <rol>, puedes…». Sale una sola vez por vista y por rol:
// se marca como vista al mostrarse, así que al volver ya no aparece. «Ver de nuevo las guías», en el menú, las reinicia.
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useDemo, NOMBRE_ROL } from "@/lib/demo/estado";
import { GUIAS, PREFIJO_GUIA, claveGuia, hacerEnGuia, llaveGuia, type QuienGuia } from "@/lib/demo/guias";
import { Icono } from "./iconos";

const EVENTO = "centinela-guias";
// Guías que ya salieron en esta visita y siguen abiertas: si la vista se vuelve a montar (al hidratar o al
// volver a pintar el armazón), la guía sigue a la vista hasta que se cierra, en vez de perderse sin que nadie la vea.
const abiertasEnEstaVisita = new Set<string>();

/** Borra las guías vistas para que vuelvan a salir. */
export function reiniciarGuias() {
  for (const k of Object.keys(localStorage)) if (k.startsWith(PREFIJO_GUIA)) localStorage.removeItem(k);
  abiertasEnEstaVisita.clear();
  window.dispatchEvent(new Event(EVENTO));
}

/** En la portada, que no tiene menú ni migas, la guía flota abajo a la derecha. */
export function GuiaVista({ flotante }: { flotante?: boolean } = {}) {
  const ruta = usePathname();
  const { usuario, listo } = useDemo();
  const clave = claveGuia(ruta);
  const quien: QuienGuia = !usuario || usuario.rol === "publico" ? "sin_rol" : usuario.rol;
  const llave = clave ? llaveGuia(clave, quien) : null;
  const [abierta, setAbierta] = useState<string | null>(null);
  useEffect(() => {
    if (!listo || !llave) return;
    const revisar = () => {
      // Al llegar a otra vista, las guías que quedaron abiertas en las anteriores ya cuentan como vistas.
      for (const k of abiertasEnEstaVisita) if (k !== llave) abiertasEnEstaVisita.delete(k);
      if (localStorage.getItem(llave) && !abiertasEnEstaVisita.has(llave)) return;
      // Se marca al mostrarse: si se recarga o se vuelve otro día, ya no sale.
      if (!localStorage.getItem(llave)) localStorage.setItem(llave, new Date().toISOString());
      abiertasEnEstaVisita.add(llave);
      setAbierta(llave);
    };
    const t = setTimeout(revisar, 0);
    window.addEventListener(EVENTO, revisar);
    return () => { clearTimeout(t); window.removeEventListener(EVENTO, revisar); };
  }, [listo, llave]);
  if (!clave || !llave || abierta !== llave) return null;
  const g = GUIAS[clave];
  return (
    <aside className={flotante ? "guia guia-flotante" : "guia"} aria-label="Guía de esta vista">
      <span className="guia-icono" aria-hidden="true"><Icono nombre="guia" tam={18} /></span>
      <div className="guia-texto">
        <p><strong>En esta vista</strong> puedes ver {g.ver}.</p>
        <p><strong>{quien === "sin_rol" ? "Sin entrar con un rol" : `Como ${NOMBRE_ROL[quien]}`}</strong>, puedes {hacerEnGuia(g, quien)}</p>
      </div>
      <button type="button" className="btn btn-sec btn-chico guia-cerrar" onClick={() => { abiertasEnEstaVisita.delete(llave); setAbierta(null); }}>Entendido</button>
    </aside>
  );
}
