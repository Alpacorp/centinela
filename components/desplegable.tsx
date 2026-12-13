"use client";
// Menú desplegable del encabezado: un botón que abre una lista. Se cierra con Escape, al pulsar fuera o al elegir.
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

export function Desplegable({ boton, etiqueta, titulo, clase, children, alDerecha }: {
  boton: ReactNode;
  /** Nombre accesible del botón, si el texto visible no basta (debe contenerlo). */
  etiqueta?: string;
  titulo?: string;
  clase?: string;
  alDerecha?: boolean;
  children: ReactNode;
}) {
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => { if (!caja.current?.contains(e.target as Node)) setAbierto(false); };
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") { setAbierto(false); caja.current?.querySelector<HTMLButtonElement>("button")?.focus(); } };
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", tecla);
    return () => { document.removeEventListener("mousedown", fuera); document.removeEventListener("keydown", tecla); };
  }, [abierto]);
  return (
    <div className="desplegable" ref={caja}>
      <button type="button" className={clase} aria-expanded={abierto} aria-controls={id} aria-label={etiqueta} title={titulo} onClick={() => setAbierto((a) => !a)}>
        {boton}
      </button>
      {abierto && (
        <div id={id} className={`desplegable-lista${alDerecha ? " desplegable-derecha" : ""}`} onClick={(e) => { if ((e.target as HTMLElement).closest("a, button")) setAbierto(false); }}>
          {children}
        </div>
      )}
    </div>
  );
}
