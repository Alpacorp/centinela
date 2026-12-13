"use client";
// Simulación de la emergencia: la semilla de la hoja en orden de fecha, con el resultado que dio el motor.
// Una sola vista: avance, indicadores, el gráfico de presupuesto, asignado y facturado, y los últimos renglones.
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Armazon, Cop, Migas, EtqTipo, Sem } from "@/components/ui";
import { tipoSuceso } from "@/lib/demo/etiquetas";
import { Icono } from "@/components/iconos";
import { ESTADOS, LibroEnElTiempo, SERIES_LIBRO, porciento } from "@/components/graficos";
import { FECHA_SISMO, lineaDeTiempo, type Acumulado, type Suceso } from "@/lib/demo/simulacion";
import { diasEntre } from "@/lib/reglas/numeros";
import { GuiaVista } from "@/components/guia";
import { MapaEmergencia } from "@/components/mapa-emergencia";
import { useDemo } from "@/lib/demo/estado";
import { SIGNO_MUNICIPIO, TONO_MUNICIPIO, resumenPorMunicipio } from "@/lib/demo/geo";
import "../mapa/mapa.css";

const CERO: Acumulado = { vigente: 0, comprometido: 0, bloqueadas: 0, pasaron: 0, enRevision: 0, retenidas: 0, retenido: 0, facturas: 0, facturado: 0 };
const PASO_MS = 320;
const RENGLONES = 5;

// Los tres tipos de registro que se cargan: se cuentan para el reparto de asignaciones.
type Paso = "plata" | "asignacion" | "factura";
const PASO_DE: Record<Suceso["clase"], Paso> = { sismo: "plata", movimiento: "plata", cambio: "plata", asignacion: "asignacion", factura: "factura" };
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
  const cargados = useMemo(() => {
    const c: Record<Paso, number> = { plata: 0, asignacion: 0, factura: 0 };
    for (const s of linea.slice(0, i)) if (s.clase !== "sismo") c[PASO_DE[s.clase]] += 1;
    return c;
  }, [linea, i]);
  const otras = ac.facturas - ac.pasaron - ac.enRevision - ac.retenidas;

  // El mapa sigue a la línea de tiempo: cada municipio se enciende con las asignaciones y facturas ya cargadas.
  const { datos } = useDemo();
  const vistos = useMemo(() => new Set(linea.slice(0, i).map((s) => s.clave)), [linea, i]);
  const calculadas = resumenPorMunicipio({ asignaciones: datos.asignaciones.filter((a) => vistos.has(a.id)), facturas: datos.facturas.filter((f) => vistos.has(f.id)) });
  const firma = calculadas.map((m) => `${m.divipola}:${m.estado}:${m.comprometido}:${m.facturas}`).join("|");
  // eslint-disable-next-line react-hooks/exhaustive-deps -- se recalcula solo cuando cambia lo que se ve en el mapa
  const filasMapa = useMemo(() => calculadas, [firma]);
  const conGasto = filasMapa.filter((m) => m.comprometido > 0 || m.facturas > 0);

  const indicadores: { id: string; rotulo: string; valor: number; nota: string; pct: number | null; color: string; clave?: boolean }[] = [
    { id: "vigente", rotulo: "Presupuesto", valor: ac.vigente, nota: "plata con respaldo verificado", pct: null, color: COLOR.vigente },
    { id: "comprometido", rotulo: "Asignado", valor: ac.comprometido, nota: "del presupuesto", pct: porciento(ac.comprometido, ac.vigente), color: COLOR.comprometido },
    { id: "facturado", rotulo: "Facturado", valor: ac.facturado, nota: "de lo asignado", pct: porciento(ac.facturado, ac.comprometido), color: COLOR.facturado },
    { id: "retenido", rotulo: "Retenido antes de pagarse", valor: ac.retenido, nota: "de lo facturado", pct: porciento(ac.retenido, ac.facturado), color: COLOR.retenido, clave: true },
  ];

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
          {fin && <Link className="btn" href="/entrar">Ir a la navegación por roles<Icono nombre="flecha" tam={16} /></Link>}
        </div>
      </div>
      <GuiaVista />

      <section className={`sim-estado${fin ? " sim-estado-listo" : ""}`} aria-label="Avance de la simulación">
        <div className="sim-estado-linea">
          {fin ? <Icono nombre="listo" /> : corriendo ? <span className="cargando" aria-hidden="true" /> : <Icono nombre="reloj" />}
          <strong role="status">{fin ? "Listo: el libro quedó al día" : corriendo ? "Reconstruyendo el libro del fondo" : "En pausa"}</strong>
          <span className="sim-estado-fecha mono">{actual ? actual.fecha : FECHA_SISMO} · día {dia} · registro {i} de {n}</span>
        </div>
        <div className="sim-avance" role="progressbar" aria-valuemin={0} aria-valuemax={n} aria-valuenow={i} aria-label="Avance de la simulación">
          <span style={{ width: `${(i * 100) / n}%` }} />
        </div>
        <div className="sim-ahora" aria-hidden="true">
          {actual && !fin ? (
            <>
              <EtqTipo tipo={tipoSuceso(actual)} />
              <span className="sim-ahora-que"><strong>{actual.que}</strong>{actual.detalle ? ` · ${actual.detalle}` : ""}</span>
              {actual.resultado && <Sem palabra={actual.resultado} />}
            </>
          ) : (
            <span className="sim-ahora-que">{fin ? <>Se cargaron los {n} registros, del sismo al corte. Ahora entra con un rol para decidir sobre lo retenido.</> : "El libro está en blanco."}</span>
          )}
        </div>
      </section>
      {fin && (
        <section className="sim-cta" aria-labelledby="sim-cta-titulo">
          <div>
            <h2 id="sim-cta-titulo">El fondo quedó al día. Ahora decide sobre lo retenido.</h2>
            <p>Entra como coordinadora, control interno, pagos, contratista o revisor: cada rol abre en lo que tiene pendiente hoy.</p>
          </div>
          <Link className="btn btn-grande" href="/entrar">Ir a la navegación por roles<Icono nombre="flecha" tam={18} /></Link>
        </section>
      )}

      <section className="panel pila sim-mapa" aria-labelledby="sim-mapa-titulo">
        <div className="panel-cabeza">
          <h2 id="sim-mapa-titulo" style={{ margin: 0 }}>Dónde va el gasto</h2>
          <span className="sec" style={{ fontSize: 12 }}>cada municipio se enciende cuando le llega una asignación o una factura</span>
        </div>
        <div className="sim-mapa-dos">
          <MapaEmergencia filas={filasMapa} filtro="reporte" seleccionado={null} />
          <div className="tabla-caja"><div className="tabla-desliza" tabIndex={0} role="group" aria-label="Tabla del mapa: se desliza con las flechas si no cabe"><table className="tabla">
            <caption className="solo-lector">Los mismos datos del mapa: municipios con gasto hasta este punto de la simulación</caption>
            <thead><tr><th>Municipio</th><th className="num">Asignado</th><th className="num">Facturas</th><th>Estado</th></tr></thead>
            <tbody>
              {conGasto.map((m) => (
                <tr key={m.divipola}>
                  <td data-titulo="Municipio"><strong>{m.nombre}</strong><div className="sec celda-sub">{m.departamento}</div></td>
                  <td data-titulo="Asignado" className="num"><Cop v={m.comprometido} /></td>
                  <td data-titulo="Facturas" className="num mono">{m.facturas}</td>
                  <td data-titulo="Estado"><span className={`sem sem-${TONO_MUNICIPIO[m.estado] === "rojo" ? "rojo" : TONO_MUNICIPIO[m.estado] === "ambar" ? "ambar" : TONO_MUNICIPIO[m.estado] === "verde" ? "verde" : "neutro"}`}><span aria-hidden="true">{SIGNO_MUNICIPIO[m.estado]} </span>{m.estado}</span></td>
                </tr>
              ))}
              {conGasto.length === 0 && <tr><td colSpan={4} className="sec tabla-vacia">Todavía no hay gasto en ningún municipio.</td></tr>}
            </tbody>
          </table></div></div>
        </div>
        <p className="sec" style={{ margin: 0, fontSize: 12.5 }}><Link href="/mapa">Ver el mapa completo</Link>, con filtros y todos los municipios del Reporte 054.</p>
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
            <span className="sec" style={{ fontSize: 12 }}>pasa el cursor o toca un día para ver sus cifras</span>
          </div>
          <LibroEnElTiempo linea={linea} hasta={i} />
        </section>
        <section className="panel pila" style={{ gap: 20 }}>
          <div className="panel-cabeza">
            <h2 style={{ margin: 0 }}>Qué pasó con cada registro</h2>
          </div>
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

    </main>
    </Armazon>
  );
}
