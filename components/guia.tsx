"use client";
// Guía de la vista: «En esta vista puedes ver… Como <rol>, puedes…», con un dibujo de la vista, en pantalla completa.
// Se abre sola la primera vez que se entra a cada vista con cada rol, y explica solo esa vista (13 dic 2026: a pedido
// del equipo, ya no se navega de una vista a otra dentro de la guía). Se marca como vista al abrirse; «Guía de esta
// vista», en el menú, la vuelve a abrir, y «Ver de nuevo las guías» hace que vuelvan a salir todas.
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useDemo, NOMBRE_ROL } from "@/lib/demo/estado";
import { GUIAS, PREFIJO_GUIA, VISTAS, guiaDeRuta, hacerEnGuia, llaveGuia, type QuienGuia } from "@/lib/demo/guias";
import { Icono } from "./iconos";
import { IlustracionVista } from "./ilustraciones";

const EVENTO = "centinela-guias";
const EVENTO_ABRIR = "centinela-guia-abrir";
// Guías que ya salieron en esta visita y siguen abiertas: si la vista se vuelve a montar (al hidratar o al
// volver a pintar el armazón), la guía sigue abierta hasta que se cierra, en vez de perderse sin que nadie la vea.
const abiertasEnEstaVisita = new Set<string>();

/** Borra las guías vistas para que vuelvan a salir. */
export function reiniciarGuias() {
  for (const k of Object.keys(localStorage)) if (k.startsWith(PREFIJO_GUIA)) localStorage.removeItem(k);
  abiertasEnEstaVisita.clear();
  window.dispatchEvent(new Event(EVENTO));
}

/** Abre la guía de la vista actual (botón del menú). */
export function abrirGuiaCompleta() {
  window.dispatchEvent(new Event(EVENTO_ABRIR));
}

export function GuiaVista() {
  const ruta = usePathname();
  const { usuario, listo } = useDemo();
  const clave = guiaDeRuta(ruta);
  const quien: QuienGuia = !usuario || usuario.rol === "publico" ? "sin_rol" : usuario.rol;
  const llave = clave ? llaveGuia(clave, quien) : null;
  const [abierta, setAbierta] = useState<string | null>(null);
  useEffect(() => {
    if (!listo || !llave) return;
    const revisar = () => {
      // Al llegar a otra vista, las guías que quedaron abiertas en las anteriores ya cuentan como vistas.
      for (const k of abiertasEnEstaVisita) if (k !== llave) abiertasEnEstaVisita.delete(k);
      if (localStorage.getItem(llave) && !abiertasEnEstaVisita.has(llave)) return;
      if (!localStorage.getItem(llave)) localStorage.setItem(llave, new Date().toISOString());
      abiertasEnEstaVisita.add(llave);
      setAbierta(llave);
    };
    const abrir = () => { abiertasEnEstaVisita.add(llave); setAbierta(llave); };
    const t = setTimeout(revisar, 0);
    window.addEventListener(EVENTO, revisar);
    window.addEventListener(EVENTO_ABRIR, abrir);
    return () => { clearTimeout(t); window.removeEventListener(EVENTO, revisar); window.removeEventListener(EVENTO_ABRIR, abrir); };
  }, [listo, llave]);
  if (!clave || !llave || abierta !== llave) return null;
  return <GuiaCompleta clave={clave} quien={quien} alCerrar={() => { abiertasEnEstaVisita.delete(llave); setAbierta(null); }} />;
}

/**
 * La guía de una vista en pantalla completa: un dibujo grande de la vista, qué se ve en ella y qué puede hacer el rol.
 * Es un <dialog> modal: atrapa el foco y se cierra con Escape, con la × o con «Entendido».
 */
function GuiaCompleta({ clave, quien, alCerrar }: { clave: string; quien: QuienGuia; alCerrar: () => void }) {
  const caja = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    // Sin cierre al desmontar: el <dialog> sale del documento y se cierra solo. Cerrarlo aquí dispararía «close»
    // tarde (React monta dos veces en desarrollo) y la guía se cerraría al abrirse.
    const d = caja.current;
    if (d && !d.open) d.showModal();
  }, []);
  const g = GUIAS[clave];
  const v = VISTAS[clave];
  if (!g || !v) return null;
  const rol = quien === "sin_rol" ? "Sin entrar con un rol" : quien === "otro" ? "Con tu rol" : `Como ${NOMBRE_ROL[quien]}`;
  return (
    <dialog ref={caja} className="guia-completa" aria-labelledby="guia-completa-titulo" onClose={alCerrar}>
      <header className="guia-completa-cabeza">
        <span className="guia-rotulo">Guía de esta vista</span>
        <button type="button" className="modal-cerrar guia-completa-cerrar" aria-label="Cerrar la guía" onClick={() => caja.current?.close()}><Icono nombre="cerrar" tam={18} /></button>
      </header>
      <div className="guia-completa-cuerpo">
        <div className="guia-completa-dibujo"><IlustracionVista tipo={v.ilustracion} /></div>
        <div className="guia-completa-texto">
          <h2 id="guia-completa-titulo">{v.titulo}</h2>
          <p><strong>En esta vista</strong> puedes ver {g.ver}.</p>
          <p><strong>{rol}</strong>, puedes {hacerEnGuia(g, quien)}</p>
          <div className="guia-completa-nav">
            <button type="button" className="btn btn-grande" onClick={() => caja.current?.close()}>Entendido, ir a la vista<Icono nombre="flecha" tam={18} /></button>
          </div>
          <p className="guia-completa-nota">Puedes volver a verla con «Guía de esta vista», en el menú.</p>
        </div>
      </div>
    </dialog>
  );
}
