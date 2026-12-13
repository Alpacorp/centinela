"use client";
import { useEffect } from "react";

/**
 * Título de la pestaña para las pantallas cuyo nombre depende del dato que se abre (un expediente, un proveedor).
 * Las demás lo ponen con `metadata` en su `layout.tsx`. Aquí el id llega del navegador y Next no deja leerlo
 * al generar los metadatos de una ruta que no se prerenderiza, así que se pone en el cliente (WCAG 2.4.2).
 * Next escribe su propio título después de hidratar: por eso se vuelve a poner si cambia, y al salir se deja el que había.
 */
export function useTituloPestana(titulo: string) {
  useEffect(() => {
    let deNext = document.title;
    const poner = () => {
      if (document.title === titulo) return;
      deNext = document.title;
      document.title = titulo;
    };
    poner();
    const o = new MutationObserver(poner);
    o.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => { o.disconnect(); if (document.title === titulo) document.title = deNext; };
  }, [titulo]);
}
