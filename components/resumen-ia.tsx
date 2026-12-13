"use client";
// Resumen del hallazgo con IA, a pedido (doc 05). Manda solo lo que calculó el motor, con el nombre del proveedor tapado.
// El texto se marca como generado por IA: no reemplaza la explicación del motor ni decide nada.
import { useState } from "react";

export interface AlertaParaResumen { nombre: string; dato: string; falta: string }

export function ResumenIa({ estado, puntaje, explicacion, alertas, proveedor }: {
  estado: string; puntaje: number; explicacion: string; alertas: AlertaParaResumen[]; proveedor: string;
}) {
  const [resumen, setResumen] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  const tapar = (t: string) => (proveedor ? t.split(proveedor).join("El proveedor") : t).slice(0, 400);
  const pedir = async () => {
    setCargando(true);
    setError(null);
    try {
      const r = await fetch("/api/ia/resumen", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estado, puntaje, explicacion: tapar(explicacion), alertas: alertas.slice(0, 12).map((a) => ({ nombre: a.nombre, encontrado: tapar(a.dato), falta: tapar(a.falta) })) }),
      });
      const j = (await r.json()) as { ok: boolean; resumen?: string; error?: string };
      if (j.ok && j.resumen) setResumen(j.resumen);
      else setError(j.error ?? "No se pudo resumir.");
    } catch {
      setError("No se pudo consultar la IA. La explicación del motor está arriba.");
    } finally {
      setCargando(false);
    }
  };
  if (alertas.length === 0) return null;
  return (
    <div className="pila" style={{ gap: 6 }} aria-live="polite">
      {resumen ? (
        <p style={{ margin: 0 }}><span className="ficha">Resumen con IA</span> {resumen}</p>
      ) : (
        <button type="button" className="btn btn-sec" onClick={pedir} disabled={cargando} style={{ alignSelf: "flex-start" }}>
          {cargando ? "Resumiendo…" : "Resumir con IA"}
        </button>
      )}
      {error && <p className="sec" style={{ margin: 0, fontSize: 13 }}>{error}</p>}
      <p className="sec" style={{ margin: 0, fontSize: 12 }}>La IA solo resume lo que calculó el motor; no ve nombres ni NIT y no cambia el puntaje ni la decisión.</p>
    </div>
  );
}
