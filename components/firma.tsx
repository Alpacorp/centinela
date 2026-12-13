"use client";
// Firma de una entrega: se dibuja con el dedo o el mouse. El nombre escrito siempre acompaña a la firma
// y vale como firma cuando la persona no puede dibujar (teclado, lector de pantalla).
import { useId, useRef, type PointerEvent } from "react";
import type { Firma } from "@/lib/demo/eventos";

const ANCHO = 300, ALTO = 100, MAX_TRAZO = 3800;

export const FIRMA_VACIA: Firma = { nombre: "", trazo: "" };

export function FirmaPad({ rotulo, pista, valor, onCambio }: { rotulo: string; pista: string; valor: Firma; onCambio: (f: Firma) => void }) {
  const id = useId();
  const lienzo = useRef<SVGSVGElement>(null);
  const dibujando = useRef(false);
  const ultimo = useRef<[number, number] | null>(null);

  const punto = (e: PointerEvent): [number, number] => {
    const r = lienzo.current!.getBoundingClientRect();
    const x = Math.round(((e.clientX - r.left) * ANCHO) / r.width), y = Math.round(((e.clientY - r.top) * ALTO) / r.height);
    return [Math.max(0, Math.min(ANCHO, x)), Math.max(0, Math.min(ALTO, y))];
  };
  const empezar = (e: PointerEvent<SVGSVGElement>) => {
    e.preventDefault();
    lienzo.current?.setPointerCapture(e.pointerId);
    dibujando.current = true;
    const [x, y] = punto(e);
    ultimo.current = [x, y];
    if (valor.trazo.length < MAX_TRAZO) onCambio({ ...valor, trazo: `${valor.trazo}${valor.trazo ? " " : ""}M${x} ${y} L${x} ${y}` });
  };
  const seguir = (e: PointerEvent<SVGSVGElement>) => {
    if (!dibujando.current || valor.trazo.length >= MAX_TRAZO) return;
    const [x, y] = punto(e);
    const u = ultimo.current;
    // Un punto cada 2 unidades basta: el trazo queda liviano para guardarlo con la entrega.
    if (u && Math.abs(u[0] - x) < 2 && Math.abs(u[1] - y) < 2) return;
    ultimo.current = [x, y];
    onCambio({ ...valor, trazo: `${valor.trazo} L${x} ${y}` });
  };
  const soltar = () => { dibujando.current = false; ultimo.current = null; };

  return (
    <div className="firma">
      <label className="campo" htmlFor={`${id}-nombre`}>{rotulo}</label>
      <input id={`${id}-nombre`} className="firma-nombre" value={valor.nombre} maxLength={80} placeholder={pista} autoComplete="off"
        aria-describedby={`${id}-ayuda`} onChange={(e) => onCambio({ ...valor, nombre: e.target.value })} />
      <svg ref={lienzo} className="firma-lienzo" viewBox={`0 0 ${ANCHO} ${ALTO}`} role="img"
        aria-label={valor.trazo ? `Firma dibujada de ${valor.nombre || rotulo.toLowerCase()}` : `Espacio para dibujar la firma: ${rotulo.toLowerCase()}`}
        onPointerDown={empezar} onPointerMove={seguir} onPointerUp={soltar} onPointerCancel={soltar} onPointerLeave={soltar}>
        <line x1="16" y1="78" x2={ANCHO - 16} y2="78" className="firma-renglon" />
        {valor.trazo ? <path d={valor.trazo} className="firma-trazo" /> : <text x={ANCHO / 2} y="52" textAnchor="middle" className="firma-pista">{valor.nombre.trim() || "Firma aquí"}</text>}
      </svg>
      <div className="firma-pie">
        <span id={`${id}-ayuda`} className="sec">Dibuja con el dedo o el mouse. Si no puedes dibujar, el nombre escrito vale como firma.</span>
        <button type="button" className="btn btn-sec btn-chico" disabled={!valor.trazo} onClick={() => onCambio({ ...valor, trazo: "" })}>Borrar trazo</button>
      </div>
    </div>
  );
}

/** La firma ya puesta: solo consulta. */
export function FirmaVista({ rotulo, firma }: { rotulo: string; firma: Firma }) {
  return (
    <figure className="firma-vista">
      <svg className="firma-lienzo" viewBox={`0 0 ${ANCHO} ${ALTO}`} role="img" aria-label={`Firma de ${firma.nombre}${firma.trazo ? ", dibujada" : ", con su nombre"}`}>
        <line x1="16" y1="78" x2={ANCHO - 16} y2="78" className="firma-renglon" />
        {firma.trazo ? <path d={firma.trazo} className="firma-trazo" /> : <text x={ANCHO / 2} y="60" textAnchor="middle" className="firma-escrita">{firma.nombre}</text>}
      </svg>
      <figcaption><strong>{firma.nombre}</strong><span className="sec">{rotulo}</span></figcaption>
    </figure>
  );
}
