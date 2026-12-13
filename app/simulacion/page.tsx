"use client";
// Simulación de la emergencia: la semilla de la hoja en orden de fecha, con el resultado que dio el motor.
// Una sola vista: avance, indicadores, el gráfico de presupuesto, asignado y facturado, y los últimos renglones.
import { useEffect, useMemo, useState } from "react";
import { Armazon, Cop, Migas, EtqTipo, Sem } from "@/components/ui";
import { tipoSuceso } from "@/lib/demo/etiquetas";
import { Icono } from "@/components/iconos";
import { EntradasPorRol } from "@/components/entradas";
import { ESTADOS, LibroEnElTiempo, SERIES_LIBRO, porciento } from "@/components/graficos";
import { FECHA_SISMO, lineaDeTiempo, type Acumulado, type Suceso } from "@/lib/demo/simulacion";
import { diasEntre } from "@/lib/reglas/numeros";

const CERO: Acumulado = { vigente: 0, comprometido: 0, bloqueadas: 0, pasaron: 0, enRevision: 0, retenidas: 0, retenido: 0, facturas: 0, facturado: 0 };
const PASO_MS = 320;
const RENGLONES = 5;

// Los tres tipos de registro que se cargan, con lo que Centinela revisa en cada uno (va como ayuda al pasar el cursor).
type Paso = "plata" | "asignacion" | "factura";
const PASO_DE: Record<Suceso["clase"], Paso> = { sismo: "plata", movimiento: "plata", cambio: "plata", asignacion: "asignacion", factura: "factura" };
const PASOS: { id: Paso; icono: string; titulo: string; que: string }[] = [
  { id: "plata", icono: "presupuesto", titulo: "Entra la plata", que: "Solo cuenta la que tiene respaldo verificado." },
  { id: "asignacion", icono: "asignaciones", titulo: "Se asigna", que: "Debe caber en el tope del rubro y en el límite del proveedor." },
  { id: "factura", icono: "facturas", titulo: "Llegan las facturas", que: "Se contrastan con la DIAN, el precio de referencia y lo ya cargado." },
];
const COLOR = Object.fromEntries(SERIES_LIBRO.map((s) => [s.id, s.color])) as Record<(typeof SERIES_LIBRO)[number]["id"], string>;
const color = (id: string) => ESTADOS.find((e) => e.id === id)!.color;

/** Barra de partes: cada tramo pesa lo que su cuenta, con su palabra y su número en la leyenda. */
function Reparto({ titulo, partes }: { titulo: string; partes: { palabra: string; n: number; color: string }[] }) {
  const total = partes.reduce((t, p) => t + p.n, 0);
  return (
    <div className="sim-reparto">
      <div className="sim-reparto-cabeza"><strong>{titulo}</strong><span className="mono">{total}</span></div>
      <div className="sim-reparto-barra" role="img" aria-label={`${titulo}: ${partes.map((p) => `${p.n} ${p.palabra.toLowerCase()}`).join(", ")}`}>
        {partes.filter((p) => p.n > 0).map((p) => <span key={p.palabra} style={{ flexGrow: p.n, background: p.color }} />)}
      </div>
      <ul className="leyenda">
        {partes.map((p) => <li key={p.palabra}><span className="leyenda-clave" style={{ background: p.color }} />{p.palabra} <strong className="mono">{p.n}</strong></li>)}
      </ul>
    </div>
  );
}

export default function Simulacion() {
  const linea = useMemo(() => lineaDeTiempo(), []);
  const n = linea.length;
  const [i, setI] = useState(0);
  const [corriendo, setCorriendo] = useState(false);

  // Arranca sola; con movimiento reducido muestra de una vez el final.
  useEffect(() => {
    const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(() => { if (reducido) setI(n); else { setI(1); setCorriendo(true); } }, 0);
    return () => clearTimeout(t);
  }, [n]);
  useEffect(() => {
    if (!corriendo) return;
    const t = setInterval(() => setI((v) => Math.min(n, v + 1)), PASO_MS);
    return () => clearInterval(t);
  }, [corriendo, n]);

  const fin = i >= n;
  const actual = i > 0 ? linea[i - 1] : null;
  const ac = actual?.acumulado ?? CERO;
  const visibles = linea.slice(Math.max(0, i - RENGLONES), i).reverse();
  const dia = actual ? diasEntre(actual.fecha, FECHA_SISMO) + 1 : 0;
  const pasoActual = actual && !fin ? PASO_DE[actual.clase] : null;
  const cargados = useMemo(() => {
    const c: Record<Paso, number> = { plata: 0, asignacion: 0, factura: 0 };
    for (const s of linea.slice(0, i)) if (s.clase !== "sismo") c[PASO_DE[s.clase]] += 1;
    return c;
  }, [linea, i]);
  const otras = ac.facturas - ac.pasaron - ac.enRevision - ac.retenidas;

  const indicadores: { id: string; rotulo: string; valor: number; nota: string; pct: number | null; color: string; clave?: boolean }[] = [
    { id: "vigente", rotulo: "Presupuesto", valor: ac.vigente, nota: "plata con respaldo verificado", pct: null, color: COLOR.vigente },
    { id: "comprometido", rotulo: "Asignado", valor: ac.comprometido, nota: "del presupuesto", pct: porciento(ac.comprometido, ac.vigente), color: COLOR.comprometido },
    { id: "facturado", rotulo: "Facturado", valor: ac.facturado, nota: "de lo asignado", pct: porciento(ac.facturado, ac.comprometido), color: COLOR.facturado },
    { id: "retenido", rotulo: "Retenido antes de pagarse", valor: ac.retenido, nota: "de lo facturado", pct: porciento(ac.retenido, ac.facturado), color: COLOR.retenido, clave: true },
  ];

  const roles = (
      <section className="panel">
        <div className="panel-cabeza">
          <h2>{fin ? "Así quedó el fondo. Entra con un rol" : "Entra con un rol cuando quieras"}</h2>
          {fin && <span className="sec" style={{ fontSize: 12 }}>cada rol ve solo lo suyo</span>}
        </div>
        <EntradasPorRol conPendientes={fin} />
      </section>
  );

  return (
    <Armazon sinMenu>
    <main className="contenido pila" id="contenido" style={{ maxWidth: 1120 }}>
      <Migas actual="Simulación del sismo" />

      <div className="cabeza">
        <div>
          <h1>Simulación del sismo</h1>
          <div className="sec cabeza-sub">Once semanas del fondo en veinte segundos, con las reglas de la operación real.</div>
        </div>
        <div className="cabeza-acciones">
          {!fin && <button className="btn btn-sec" onClick={() => setCorriendo((c) => !c)}>{corriendo ? "Pausar" : "Seguir"}</button>}
          {!fin && <button className="btn btn-sec" onClick={() => { setCorriendo(false); setI(n); }}>Saltar al final</button>}
          {fin && <button className="btn btn-sec" onClick={() => { setI(1); setCorriendo(true); }}>Repetir</button>}
        </div>
      </div>

      <section className={`sim-estado${fin ? " sim-estado-listo" : ""}`} aria-label="Avance de la simulación">
        <div className="sim-estado-linea">
          {fin ? <Icono nombre="listo" /> : corriendo ? <span className="cargando" aria-hidden="true" /> : <Icono nombre="reloj" />}
          <strong role="status">{fin ? "Listo: el libro quedó al día" : corriendo ? "Reconstruyendo el libro del fondo" : "En pausa"}</strong>
          <span className="sim-estado-fecha mono">{actual ? actual.fecha : FECHA_SISMO} · día {dia} · registro {i} de {n}</span>
        </div>
        <div className="sim-avance" role="progressbar" aria-valuemin={0} aria-valuemax={n} aria-valuenow={i} aria-label="Avance de la simulación">
          <span style={{ width: `${(i * 100) / n}%` }} />
        </div>
        <ol className="sim-pasos">
          {PASOS.map((p) => (
            <li key={p.id} className={pasoActual === p.id ? "activo" : undefined} aria-current={pasoActual === p.id ? "step" : undefined} title={p.que}>
              <span className="sim-paso-icono"><Icono nombre={p.icono} /></span>
              <strong>{p.titulo}</strong>
              <span className="conteo">{cargados[p.id]}</span>
            </li>
          ))}
        </ol>
        <div className="sim-ahora" aria-hidden="true">
          {actual && !fin ? (
            <>
              <EtqTipo tipo={tipoSuceso(actual)} />
              <span className="sim-ahora-que"><strong>{actual.que}</strong>{actual.detalle ? ` · ${actual.detalle}` : ""}</span>
              {actual.resultado && <Sem palabra={actual.resultado} />}
            </>
          ) : (
            <span className="sim-ahora-que">{fin ? `Se cargaron los ${n} registros, del sismo al corte.` : "El libro está en blanco."}</span>
          )}
        </div>
      </section>

      <dl className="sim-indicadores" aria-label={fin ? "Cómo quedó el fondo" : "Lo que va hasta ahora"}>
        {indicadores.map((x) => (
          <div key={x.id} className={`sim-ind${x.clave ? " sim-ind-clave" : ""}`}>
            <dt><span className="leyenda-linea" style={{ background: x.color }} aria-hidden="true" />{x.rotulo}</dt>
            <dd>
              <span className="sim-ind-cifra"><Cop v={x.valor} /></span>
              <span className="sim-ind-nota">{x.pct === null ? x.nota : <><strong className="mono">{x.pct} %</strong> {x.nota}</>}</span>
              <span className="sim-ind-barra" aria-hidden="true"><span style={{ width: `${Math.min(100, x.pct ?? (x.valor > 0 ? 100 : 0))}%`, background: x.color }} /></span>
            </dd>
          </div>
        ))}
      </dl>

      <div className="sim-dos">
        <section className="panel">
          <div className="panel-cabeza">
            <h2>Presupuesto, asignado y facturado</h2>
            <span className="sec" style={{ fontSize: 12 }}>pasa el cursor por un día para ver sus cifras</span>
          </div>
          <LibroEnElTiempo linea={linea} hasta={i} />
        </section>
        <section className="panel pila" style={{ gap: 20 }}>
          <h2 style={{ margin: 0 }}>Qué pasó con cada registro</h2>
          <Reparto titulo="Facturas cargadas" partes={[
            { palabra: "Para pago", n: ac.pasaron, color: color("pago") },
            { palabra: "En revisión", n: ac.enRevision, color: color("revision") },
            { palabra: "Retenidas", n: ac.retenidas, color: color("retenida") },
            ...(otras > 0 ? [{ palabra: "Otras", n: otras, color: color("otra") }] : []),
          ]} />
          <Reparto titulo="Asignaciones" partes={[
            { palabra: "Con cupo", n: cargados.asignacion - ac.bloqueadas, color: COLOR.comprometido },
            { palabra: "Bloqueadas", n: ac.bloqueadas, color: color("retenida") },
          ]} />
          <p className="sec" style={{ margin: 0, fontSize: 12.5 }}>Nada retenido se paga hasta que dos personas distintas lo revisen y firmen.</p>
        </section>
      </div>

      {fin && roles}

      <section className="panel">
        <div className="panel-cabeza">
          <h2>Los últimos renglones</h2>
          <span className="sec mono" style={{ fontSize: 12 }}>{i} de {n}</span>
        </div>
        <div className="sim-libro">
          <div className="tabla-caja"><div className="tabla-desliza" tabIndex={0} role="group" aria-label="Tabla: se desliza con las flechas si no cabe"><table className="tabla tabla-apilable">
            <thead><tr><th style={{ width: 110 }}>Fecha</th><th style={{ width: 130 }}>Tipo</th><th>Qué pasó</th><th className="num" style={{ width: 150 }}>Monto</th><th style={{ width: 150 }}>Resultado</th></tr></thead>
            <tbody>
              {visibles.map((s) => (
                <tr key={s.clave}>
                  <td className="mono" data-titulo="Fecha">{s.fecha}</td>
                  <td data-titulo="Tipo"><EtqTipo tipo={tipoSuceso(s)} /></td>
                  <td className="celda-titulo"><strong>{s.que}</strong><div className="sec" style={{ fontSize: 13 }}>{s.detalle}</div></td>
                  <td className={`num${s.monto === null ? " celda-oculta" : ""}`} data-titulo="Monto">{s.monto === null ? "" : <Cop v={s.monto} />}</td>
                  <td className={s.resultado ? undefined : "celda-oculta"} data-titulo="Resultado">{s.resultado ? <Sem palabra={s.resultado} /> : null}</td>
                </tr>
              ))}
              {visibles.length === 0 && <tr><td colSpan={5} className="sec tabla-vacia">El libro está en blanco.</td></tr>}
            </tbody>
          </table></div></div>
        </div>
        <p className="fuente">Datos de demostración, ficticios, de la hoja de casos. Aquí nadie decide: cada resultado es el que dio el motor de reglas.</p>
      </section>

      {!fin && roles}
    </main>
    </Armazon>
  );
}
