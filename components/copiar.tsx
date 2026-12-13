"use client";
// Botón de copiar junto a un NIT, un CUFE o un número largo: un clic y queda en el portapapeles.
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Icono } from "./iconos";

/** Copia `valor`. `de` nombra el dato para el lector de pantalla y el título: «NIT 900123456». */
export function Copiar({ valor, de }: { valor: string; de: string }) {
  const [hecho, setHecho] = useState(false);
  const reloj = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (reloj.current) clearTimeout(reloj.current); }, []);

  const copiar = async (e: MouseEvent) => {
    // El botón puede vivir dentro de una fila o de un enlace: el clic no debe abrir nada más.
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(valor);
    } catch {
      // Sin permiso o sin contexto seguro: se copia con un campo temporal.
      const t = document.createElement("textarea");
      t.value = valor;
      t.setAttribute("readonly", "");
      t.style.position = "fixed";
      t.style.opacity = "0";
      document.body.appendChild(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    setHecho(true);
    if (reloj.current) clearTimeout(reloj.current);
    reloj.current = setTimeout(() => setHecho(false), 1800);
  };

  return (
    <button type="button" className="copiar" data-hecho={hecho ? "" : undefined} aria-label={`Copiar ${de}`} title={hecho ? "Copiado" : `Copiar ${de}`} onClick={copiar}>
      <Icono nombre={hecho ? "listo" : "copiar"} tam={14} />
      <span className="solo-lector" role="status">{hecho ? "Copiado" : ""}</span>
    </button>
  );
}

/** El dato en letra de cifras, con su botón de copiar al lado. */
export function Copiable({ valor, de }: { valor: string; de: string }) {
  return <span className="copiable"><span className="mono">{valor}</span><Copiar valor={valor} de={`${de} ${valor}`} /></span>;
}
