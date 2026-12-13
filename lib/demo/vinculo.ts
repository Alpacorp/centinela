"use client";
// Vínculo entre el usuario del contratista y su empresa. El contratista se inscribe primero (NIT y correo) y solo
// después ve sus facturas (13 dic 2026, a pedido del equipo, siguiendo los wireframes «Vincular: NIT y correo»).
// Se guarda en este navegador por corrida: al reiniciar la demo, el contratista vuelve a vincularse.
import { useEffect, useState } from "react";
import { useDemo } from "./estado";

const PREFIJO = "centinela-vinculo-v1:";
const EVENTO = "centinela-vinculo";

export function useVinculo() {
  const { corrida, usuario, listo } = useDemo();
  const llave = corrida && usuario ? `${PREFIJO}${corrida}:${usuario.id}` : null;
  const [vinculo, setVinculo] = useState<{ nit: string; correo: string } | null | undefined>(undefined);
  useEffect(() => {
    if (!listo || !llave) return;
    const leer = () => {
      try { setVinculo(JSON.parse(localStorage.getItem(llave) ?? "null")); } catch { setVinculo(null); }
    };
    const t = setTimeout(leer, 0);
    window.addEventListener(EVENTO, leer);
    return () => { clearTimeout(t); window.removeEventListener(EVENTO, leer); };
  }, [listo, llave]);
  const vincular = (nit: string, correo: string) => {
    if (!llave) return;
    localStorage.setItem(llave, JSON.stringify({ nit, correo }));
    window.dispatchEvent(new Event(EVENTO));
  };
  /** undefined mientras se lee; null si todavía no se vinculó. */
  return { vinculo, vincular };
}
