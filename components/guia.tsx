"use client";
// Guía de la vista: «En esta vista puedes ver… Como <rol>, puedes…». Sale una sola vez por vista y por rol:
// se marca como vista al mostrarse, así que al volver ya no aparece. «Ver de nuevo las guías», en el menú, las reinicia.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useDemo, NOMBRE_ROL } from "@/lib/demo/estado";
import { GUIAS, PREFIJO_GUIA, RECORRIDO, VISTAS, claveGuia, hacerEnGuia, llaveGuia, type QuienGuia } from "@/lib/demo/guias";
import { Icono } from "./iconos";
import { IlustracionVista } from "./ilustraciones";

const EVENTO = "centinela-guias";
const EVENTO_COMPLETA = "centinela-guia-completa";

/** Abre la guía en pantalla completa en la vista actual (botón del menú). */
export function abrirGuiaCompleta() {
  window.dispatchEvent(new Event(EVENTO_COMPLETA));
}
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
  const [completa, setCompleta] = useState<number | null>(null);
  // Si la vista no está en el recorrido del rol, la guía grande la pone de primera.
  const pasos = useMemo(() => {
    const recorrido = RECORRIDO[quien] ?? RECORRIDO.otro;
    return clave && !recorrido.includes(clave) ? [clave, ...recorrido] : recorrido;
  }, [clave, quien]);
  useEffect(() => {
    const abrir = () => setCompleta(Math.max(0, clave ? pasos.indexOf(clave) : 0));
    window.addEventListener(EVENTO_COMPLETA, abrir);
    return () => window.removeEventListener(EVENTO_COMPLETA, abrir);
  }, [clave, pasos]);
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
  const cerrar = () => { if (llave) abiertasEnEstaVisita.delete(llave); setAbierta(null); };
  const enLinea = clave && llave && abierta === llave ? GUIAS[clave] : null;
  return (
    <>
      {enLinea && clave && (
        <aside className={flotante ? "guia guia-flotante" : "guia"} aria-label="Guía de esta vista">
          <IlustracionVista tipo={VISTAS[clave]?.ilustracion ?? "tabla"} className="guia-dibujo" />
          <div className="guia-texto">
            <span className="guia-rotulo">Guía de esta vista</span>
            <p><strong>En esta vista</strong> puedes ver {enLinea.ver}.</p>
            <p><strong>{quien === "sin_rol" ? "Sin entrar con un rol" : `Como ${NOMBRE_ROL[quien]}`}</strong>, puedes {hacerEnGuia(enLinea, quien)}</p>
            <div className="guia-acciones">
              <button type="button" className="btn btn-chico" onClick={() => setCompleta(Math.max(0, pasos.indexOf(clave)))}>
                <Icono nombre="guia" tam={16} />Ver la guía en pantalla completa
              </button>
              <button type="button" className="btn btn-sec btn-chico" onClick={cerrar}>Entendido</button>
            </div>
          </div>
        </aside>
      )}
      {completa !== null && <GuiaCompleta pasos={pasos} inicio={completa} quien={quien} actual={clave} alCerrar={() => { setCompleta(null); cerrar(); }} />}
    </>
  );
}

/**
 * Guía en pantalla completa: un dibujo grande de cada vista, qué se ve en ella y qué puede hacer el rol, con
 * anterior y siguiente por las vistas del rol. Es un <dialog> modal: atrapa el foco y se cierra con Escape.
 */
function GuiaCompleta({ pasos, inicio, quien, actual, alCerrar }: { pasos: string[]; inicio: number; quien: QuienGuia; actual: string | null; alCerrar: () => void }) {
  const caja = useRef<HTMLDialogElement>(null);
  const [i, setI] = useState(inicio);
  useEffect(() => {
    const d = caja.current;
    // Sin cierre al desmontar: el <dialog> sale del documento y se cierra solo. Cerrarlo aquí dispararía «close»
    // tarde (React monta dos veces en desarrollo) y la guía se cerraría al abrirse.
    if (d && !d.open) d.showModal();
  }, []);
  const clave = pasos[i];
  const g = GUIAS[clave];
  const v = VISTAS[clave];
  if (!g || !v) return null;
  const destino = v.ejemplo ?? clave;
  const ir = (j: number) => setI((j + pasos.length) % pasos.length);
  return (
    <dialog ref={caja} className="guia-completa" aria-labelledby="guia-completa-titulo" onClose={alCerrar}
      onKeyDown={(e) => { if (e.key === "ArrowRight") ir(i + 1); else if (e.key === "ArrowLeft") ir(i - 1); }}>
      <header className="guia-completa-cabeza">
        <span className="guia-rotulo">Guía de Centinela · {quien === "sin_rol" ? "sin entrar con un rol" : quien === "otro" ? "tu rol" : NOMBRE_ROL[quien]}</span>
        <span className="guia-completa-paso mono" aria-live="polite">Vista {i + 1} de {pasos.length}</span>
        <button type="button" className="modal-cerrar guia-completa-cerrar" aria-label="Cerrar la guía" onClick={() => caja.current?.close()}>×</button>
      </header>
      <div className="guia-completa-cuerpo">
        <div className="guia-completa-dibujo"><IlustracionVista tipo={v.ilustracion} /></div>
        <div className="guia-completa-texto">
          <h2 id="guia-completa-titulo">{v.titulo}{clave === actual && <span className="etq etq-azul guia-aqui">Estás aquí</span>}</h2>
          <p><strong>En esta vista</strong> puedes ver {g.ver}.</p>
          <p><strong>{quien === "sin_rol" ? "Sin entrar con un rol" : `Como ${quien === "otro" ? "tu rol" : NOMBRE_ROL[quien]}`}</strong>, puedes {hacerEnGuia(g, quien)}</p>
          {clave !== actual && (
            <Link className="etapa-enlace" href={destino} onClick={() => caja.current?.close()}>Ir a esta vista<Icono nombre="flecha" tam={16} /></Link>
          )}
          <div className="guia-completa-nav">
            <button type="button" className="btn btn-sec" onClick={() => ir(i - 1)}><Icono nombre="atras" tam={16} />Anterior</button>
            {i < pasos.length - 1
              ? <button type="button" className="btn" onClick={() => ir(i + 1)}>Siguiente<Icono nombre="flecha" tam={16} /></button>
              : <button type="button" className="btn" onClick={() => caja.current?.close()}>Terminar</button>}
          </div>
          <nav aria-label="Vistas de la guía">
            <ol className="guia-completa-indice">
              {pasos.map((p, j) => (
                <li key={p}>
                  <button type="button" aria-current={j === i ? "step" : undefined} onClick={() => setI(j)}>{VISTAS[p]?.titulo ?? p}</button>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      </div>
    </dialog>
  );
}
