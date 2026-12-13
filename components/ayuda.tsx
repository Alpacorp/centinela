"use client";
import { useEffect, useId, useRef, useState } from "react";
import { GLOSARIO, type Termino } from "@/lib/demo/glosario";

/**
 * Ayuda emergente: un «?» junto a un término que explica qué es, en una frase.
 * Se abre al pasar el cursor, al enfocarla o al tocarla; se cierra con Escape, al salir o al desplazar la página.
 * El globo va en posición fija para que no lo recorte una tabla que se desliza (WCAG 1.4.13: se puede cerrar,
 * se puede pasar el cursor por encima y no desaparece solo). El lector de pantalla la lee siempre: no depende del globo.
 */
export function Ayuda({ de, termino, texto }: { de: string; termino?: Termino; texto?: string }) {
  const contenido = texto ?? (termino ? GLOSARIO[termino] : "");
  const id = useId();
  const boton = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number; ancho: number; arriba: boolean } | null>(null);
  const abrir = () => {
    const r = boton.current?.getBoundingClientRect();
    if (!r) return;
    const ancho = Math.min(280, window.innerWidth - 16);
    const x = Math.min(Math.max(8, r.left + r.width / 2 - ancho / 2), window.innerWidth - ancho - 8);
    const arriba = r.bottom + 150 > window.innerHeight;
    setPos({ x, y: arriba ? r.top - 4 : r.bottom + 4, ancho, arriba });
  };
  const cerrar = () => setPos(null);
  const abierto = pos !== null;
  useEffect(() => {
    if (!abierto) return;
    window.addEventListener("scroll", cerrar, true);
    window.addEventListener("resize", cerrar);
    return () => { window.removeEventListener("scroll", cerrar, true); window.removeEventListener("resize", cerrar); };
  }, [abierto]);
  if (!contenido) return null;
  return (
    <span className="ayuda-caja" onMouseEnter={abrir} onMouseLeave={cerrar}>
      <button ref={boton} type="button" className="ayuda" aria-label={`Qué es: ${de}`} aria-describedby={id} aria-expanded={abierto}
        onFocus={abrir} onBlur={cerrar}
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); abrir(); }}
        onKeyDown={(e) => { if (e.key === "Escape" && abierto) { e.stopPropagation(); cerrar(); } }}><span aria-hidden="true">?</span></button>
      <span id={id} className="solo-lector">{contenido}</span>
      {pos && (
        <span className="ayuda-globo" data-arriba={pos.arriba ? "" : undefined} aria-hidden="true"
          style={{ left: pos.x, top: pos.y, width: pos.ancho }}>
          <strong>{de}</strong>{contenido}
        </span>
      )}
    </span>
  );
}
