"use client";
// La métrica del reto: qué parte del gasto tiene sus cuatro soportes (doc 00, «Métricas de éxito»; meta 100 %).
import { Ayuda } from "@/components/ayuda";
import { Cop, Panel } from "@/components/ui";
import type { Calculo } from "@/lib/demo/eventos";
import { gastoConSoportes, porcentajeBp, soportesGasto } from "@/lib/demo/resumen";
import { BP, redondeoMitadArriba } from "@/lib/reglas";

const NOMBRES = { proveedor: "Proveedor validado", rubro: "Rubro aprobado", factura: "Factura en la DIAN", recibido: "Recibido en terreno" } as const;

export function MetricaSoportes({ datos }: { datos: Calculo }) {
  const m = gastoConSoportes(datos);
  const vigentes = datos.facturas.filter((f) => f.flujo.estado !== "Rechazada");
  const porSoporte = (Object.keys(NOMBRES) as (keyof typeof NOMBRES)[]).map((k) => {
    const con = vigentes.filter((f) => soportesGasto(f, datos)[k]).reduce((s, f) => s + f.evaluacion.valor, 0);
    return { k, nombre: NOMBRES[k], bp: m.total === 0 ? 0 : redondeoMitadArriba(con * BP, m.total) };
  });
  return (
    <Panel titulo={<>Gasto con sus cuatro soportes <Ayuda de="los cuatro soportes" termino="soportes" /></>} nota="la métrica del reto: la meta es el 100 %" fuente="facturas cargadas en Centinela, sin las rechazadas; la consulta a la DIAN es simulada en la demo">
      <div className="fila" style={{ flexWrap: "wrap", gap: "12px 32px", alignItems: "baseline" }}>
        <p style={{ margin: 0 }}>
          <span className="mono" style={{ fontSize: 32, fontWeight: 650 }}>{porcentajeBp(m.bp)}</span>
          <span className="sec" style={{ display: "block", fontSize: 13 }}><Cop v={m.con} /> de <Cop v={m.total} /> · <span className="mono">{m.facturas}</span> de <span className="mono">{m.de}</span> facturas</span>
        </p>
        <ul className="pila" style={{ listStyle: "none", padding: 0, margin: 0, gap: 4, fontSize: 13 }} aria-label="Cuánto del gasto tiene cada soporte">
          {porSoporte.map((s) => <li key={s.k}><span className="mono">{porcentajeBp(s.bp)}</span> <span className="sec">{s.nombre}</span></li>)}
        </ul>
      </div>
    </Panel>
  );
}
