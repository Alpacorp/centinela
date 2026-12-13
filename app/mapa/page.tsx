"use client";
// Mapa de la emergencia: dónde hay afectación reportada (muestra del Reporte 054) y cómo va el gasto en cada municipio.
// Lo ven todos los roles y también quien entra sin rol. La tabla de abajo es la alternativa accesible del mapa.
import { useMemo, useState } from "react";
import { Armazon, Cop, Filtros, Migas } from "@/components/ui";
import { MapaEmergencia, pasaFiltro, type FiltroMapa } from "@/components/mapa-emergencia";
import { useDemo } from "@/lib/demo/estado";
import { HOY_DEMO, parametros } from "@/lib/demo/datos";
import { EPICENTRO, SIGNO_MUNICIPIO, TONO_MUNICIPIO, resumenPorMunicipio, type EstadoMunicipio } from "@/lib/demo/geo";
import { diasEntre } from "@/lib/reglas/numeros";
import "./mapa.css";

const fechaLarga = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

const LEYENDA: { estado: EstadoMunicipio; que: string }[] = [
  { estado: "Con retenidas", que: "tiene facturas retenidas: revisar antes de pagar" },
  { estado: "En revisión", que: "tiene facturas en revisión" },
  { estado: "Al día", que: "con gasto y sin facturas frenadas" },
  { estado: "Sin gasto", que: "afectado, sin asignaciones ni facturas" },
  { estado: "Fuera del Reporte 054", que: "sin afectación reportada: no admite asignaciones" },
];

export default function Mapa() {
  const { datos } = useDemo();
  const filas = useMemo(() => resumenPorMunicipio(datos), [datos]);
  const [filtro, setFiltro] = useState<FiltroMapa>("todos");
  const [seleccionado, setSeleccionado] = useState<{ divipola: string; vez: number } | null>(null);
  const cuenta = (f: FiltroMapa) => filas.filter((m) => pasaFiltro(m, f)).length;
  const visibles = filas.filter((m) => pasaFiltro(m, filtro));
  const conGasto = filas.filter((m) => m.comprometido > 0 || m.facturas > 0).length;
  const dia = diasEntre(HOY_DEMO, parametros.fecha_emergencia);

  const verEnMapa = (divipola: string) => {
    setSeleccionado((s) => ({ divipola, vez: (s?.vez ?? 0) + 1 }));
    const lienzo = document.getElementById("mapa-emergencia");
    lienzo?.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    lienzo?.focus({ preventScroll: true });
  };

  return (
    <Armazon>
      <main className="contenido pila" id="contenido">
        <Migas actual="Mapa de la emergencia" />
        <div className="cabeza">
          <div>
            <h1>Mapa de la emergencia</h1>
            <div className="sec cabeza-sub">Dónde hay afectación reportada y cómo va el gasto en cada municipio.</div>
          </div>
        </div>

        <div className="mapa-franja" role="status">
          <span className="mapa-franja-pulso" aria-hidden="true" />
          <span><strong>Emergencia activa</strong> · Sismo del Eje Cafetero · {fechaLarga(parametros.fecha_emergencia)} · <span className="mono">día {dia}</span></span>
        </div>

        <dl className="mapa-cifras" aria-label="Resumen de los municipios">
          <div><dt>En el Reporte 054</dt><dd className="mono">{cuenta("reporte")}</dd></div>
          <div><dt>Con gasto</dt><dd className="mono">{conGasto}</dd></div>
          <div><dt>Con facturas retenidas</dt><dd className="mono">{cuenta("retenidas")}</dd></div>
          <div><dt>Fuera del reporte</dt><dd className="mono">{cuenta("fuera")}</dd></div>
        </dl>

        <section className="panel pila mapa-panel" aria-labelledby="mapa-titulo">
          <div className="mapa-barra">
            <h2 id="mapa-titulo" style={{ margin: 0 }}>Municipios y epicentro</h2>
            <Filtros valor={filtro} onCambio={setFiltro} opciones={[
              { id: "todos", texto: "Todos", n: cuenta("todos") },
              { id: "reporte", texto: "En el Reporte 054", n: cuenta("reporte") },
              { id: "retenidas", texto: "Con retenidas", n: cuenta("retenidas") },
              { id: "fuera", texto: "Fuera del reporte", n: cuenta("fuera") },
            ]} />
          </div>
          <MapaEmergencia filas={filas} filtro={filtro} seleccionado={seleccionado} />
          <ul className="mapa-leyenda" aria-label="Qué significa cada marcador">
            {LEYENDA.map((l) => (
              <li key={l.estado}>
                <span className={`mapa-marca mapa-marca-${TONO_MUNICIPIO[l.estado]}${l.estado === "Fuera del Reporte 054" ? " mapa-marca-fuera" : ""}`} aria-hidden="true">{SIGNO_MUNICIPIO[l.estado]}</span>
                <span><strong>{l.estado}</strong>: {l.que}</span>
              </li>
            ))}
            <li><span className="mapa-epicentro mapa-epicentro-muestra" aria-hidden="true"><span className="mapa-foco" /></span><span><strong>{EPICENTRO.rotulo}</strong>: punto ilustrativo del sismo</span></li>
            <li className="mapa-leyenda-tamano">
              <span className="mapa-tamanos" aria-hidden="true"><i data-t="p" /><i data-t="m" /><i data-t="g" /></span>
              <span><strong>Tamaño</strong>: lo comprometido en el municipio (hasta COP 50 millones, hasta 150 millones, más de 150 millones)</span>
            </li>
          </ul>
        </section>

        <section className="panel pila" aria-labelledby="mapa-tabla">
          <div>
            <h2 id="mapa-tabla" style={{ margin: 0 }}>Los mismos datos, en tabla <span className="conteo">{visibles.length}</span></h2>
            <p className="sec" style={{ margin: "4px 0 0" }}>Es la alternativa accesible del mapa: trae lo mismo que los marcadores. Pulsa una fila para ubicarla en el mapa.</p>
          </div>
          <div className="tabla-caja"><div className="tabla-desliza" tabIndex={0} role="group" aria-label="Tabla de municipios: se desliza con las flechas si no cabe"><table className="tabla">
            <thead><tr>
              <th>Municipio</th><th>Departamento</th><th>DIVIPOLA</th><th>Reporte 054</th>
              <th className="num">Comprometido</th><th className="num">Facturado</th><th className="num">Retenido</th><th>Estado</th>
              <th><span className="solo-lector">Ubicar</span></th>
            </tr></thead>
            <tbody>
              {visibles.map((m) => (
                <tr key={m.divipola} onClick={(e) => { if (!(e.target as HTMLElement).closest("button, a")) verEnMapa(m.divipola); }}>
                  <td><strong>{m.nombre}</strong></td>
                  <td>{m.departamento}</td>
                  <td><span className="ficha">{m.divipola}</span></td>
                  <td>{m.enReporte054 ? "Sí" : "No"}</td>
                  <td className="num"><Cop v={m.comprometido} /></td>
                  <td className="num"><Cop v={m.facturado} /></td>
                  <td className="num"><Cop v={m.retenido} /></td>
                  <td><span className={`sem sem-${TONO_MUNICIPIO[m.estado]}`}>{m.estado}</span></td>
                  <td><button type="button" className="accion" aria-label={`Ver en el mapa: ${m.nombre}`} onClick={() => verEnMapa(m.divipola)}>Ver en el mapa</button></td>
                </tr>
              ))}
              {visibles.length === 0 && <tr><td colSpan={9} className="sec">Ningún municipio cumple ese filtro.</td></tr>}
            </tbody>
          </table></div></div>
          <p className="clave">Muestra simulada del Reporte Situacional 054 de la UNGRD: la lista real sale de ese reporte. El epicentro es ilustrativo. Mapa base: © OpenStreetMap.</p>
        </section>
      </main>
    </Armazon>
  );
}
