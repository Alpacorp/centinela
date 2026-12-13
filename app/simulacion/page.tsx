"use client";
// Simulación de la emergencia: la semilla de la hoja en orden de fecha, con el resultado que dio el motor.
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Armazon, Cop, Migas, EtqTipo, LineaContable, Sem, Titular } from "@/components/ui";
import { tipoSuceso } from "@/lib/demo/etiquetas";
import { Icono } from "@/components/iconos";
import { EntradasPorRol } from "@/components/entradas";
import { LibroEnElTiempo } from "@/components/graficos";
import { FECHA_SISMO, lineaDeTiempo, type Acumulado, type Suceso } from "@/lib/demo/simulacion";
import { parametros } from "@/lib/demo/datos";
import { diasEntre } from "@/lib/reglas/numeros";

const CERO: Acumulado = { vigente: 0, comprometido: 0, bloqueadas: 0, pasaron: 0, enRevision: 0, retenidas: 0, retenido: 0, facturas: 0 };
const PASO_MS = 320;
const RENGLONES = 5;

// Qué se está cargando en cada momento, dicho para quien nunca vio la plataforma.
type Paso = "plata" | "asignacion" | "factura";
const PASO_DE: Record<Suceso["clase"], Paso> = { sismo: "plata", movimiento: "plata", cambio: "plata", asignacion: "asignacion", factura: "factura" };
const PASOS: { id: Paso; icono: string; titulo: string; que: string; porDetras: string }[] = [
  { id: "plata", icono: "presupuesto", titulo: "Entra la plata", que: "Solo cuenta la que tiene respaldo verificado.",
    porDetras: "Suma cada aporte que tiene soporte verificado y recalcula el tope de cada rubro. Un aporte anunciado sin soporte no suma." },
  { id: "asignacion", icono: "asignaciones", titulo: "Se asigna a proveedores", que: "Debe caber en el tope del rubro y en el límite del proveedor.",
    porDetras: "Antes de comprometer un peso comprueba el tope del rubro, que el municipio esté afectado, el límite del proveedor y el aporte que la paga. Si algo no pasa, queda Bloqueada." },
  { id: "factura", icono: "facturas", titulo: "Llegan las facturas", que: "Se contrastan con la DIAN, el precio de referencia y lo ya cargado.",
    porDetras: `Consulta la factura en la DIAN, compara el precio con la referencia, busca si ya estaba cargada y mira las alertas del proveedor. Cada alerta suma puntos: desde ${parametros.puntaje_rojo}, queda Retenida.` },
];

export default function Simulacion() {
  const linea = useMemo(() => lineaDeTiempo(), []);
  const n = linea.length;
  const [i, setI] = useState(0);
  const [corriendo, setCorriendo] = useState(false);
  // Pantalla de carga completa: mientras se reconstruye el libro explica qué se revisa por detrás.
  const [carga, setCarga] = useState(false);
  const cargaRef = useRef<HTMLDivElement>(null);

  // Arranca sola; con movimiento reducido muestra de una vez el final.
  useEffect(() => {
    const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(() => { if (reducido) setI(n); else { setI(1); setCorriendo(true); setCarga(true); } }, 0);
    return () => clearTimeout(t);
  }, [n]);
  // Con la pantalla de carga abierta, la página de atrás no se desplaza y el foco entra al diálogo.
  useEffect(() => {
    if (!carga) return;
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    cargaRef.current?.focus();
    return () => { document.body.style.overflow = antes; };
  }, [carga]);
  const teclasCarga = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") { setCarga(false); return; }
    if (e.key !== "Tab" || !cargaRef.current) return;
    // El foco da la vuelta dentro del diálogo.
    const botones = cargaRef.current.querySelectorAll<HTMLElement>("button");
    const primero = botones[0], ultimo = botones[botones.length - 1];
    if (e.shiftKey && (document.activeElement === primero || document.activeElement === cargaRef.current)) { e.preventDefault(); ultimo.focus(); }
    else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
  };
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

  const aviso = (
      <section className={`sim-aviso${fin ? " sim-aviso-listo" : ""}`} aria-label="Qué está pasando">
        <div className="sim-aviso-estado">
          {fin ? <Icono nombre="listo" /> : corriendo ? <span className="cargando" aria-hidden="true" /> : <Icono nombre="reloj" />}
          <div>
            <strong role="status">
              {fin ? "Listo: el libro quedó al día" : corriendo ? "Reconstruyendo el libro del fondo" : "En pausa"}
            </strong>
            <span>
              {fin
                ? <>Se cargaron los <span className="mono">{n}</span> registros de la emergencia, en orden de fecha. Así está el fondo al corte: entra con un rol para decidir sobre lo retenido.</>
                : <>Registro <span className="mono">{i}</span> de <span className="mono">{n}</span>. Repasamos, en orden de fecha, todo lo que pasó con el fondo desde el sismo. Nadie decide aquí: cada resultado es el que dio el motor de reglas cuando llegó el dato.{!corriendo && " Pulsa «Seguir» para continuar."}</>}
            </span>
          </div>
        </div>
        <ol className="sim-pasos">
          {PASOS.map((p) => (
            <li key={p.id} className={pasoActual === p.id ? "activo" : undefined}>
              <span className="sim-paso-icono"><Icono nombre={p.icono} /></span>
              <div>
                <strong>{p.titulo} <span className="conteo">{cargados[p.id]}</span></strong>
                <span>{p.que}</span>
              </div>
            </li>
          ))}
        </ol>
      </section>
  );

  const pantallaCarga = carga && (
    <div className="sim-carga" role="dialog" aria-modal="true" aria-labelledby="sim-carga-titulo" aria-describedby="sim-carga-que" ref={cargaRef} tabIndex={-1} onKeyDown={teclasCarga}>
      <div className="sim-carga-caja">
        <p className="sim-carga-sobre">Simulación · Sismo del Eje Cafetero</p>
        <h2 id="sim-carga-titulo" role="status">
          {fin ? <Icono nombre="listo" /> : corriendo ? <span className="cargando" aria-hidden="true" /> : <Icono nombre="reloj" />}
          {fin ? "Listo: el libro del fondo quedó al día" : corriendo ? "Reconstruyendo el libro del fondo" : "En pausa"}
        </h2>
        <p id="sim-carga-que" className="sim-carga-que">
          {fin
            ? <>Centinela repasó los <span className="mono">{n}</span> registros de la emergencia, del sismo al corte, y a cada uno le aplicó las mismas reglas que usa en la operación real. Esto fue lo que pasó.</>
            : <>Centinela repasa, en orden de fecha, los <span className="mono">{n}</span> registros de once semanas de emergencia: la plata que entró, a quién se le asignó y cada factura que llegó. A cada uno le aplica las mismas reglas de la operación real. Aquí nadie decide: ves el resultado que dio la revisión automática.</>}
        </p>
        <div className="sim-carga-avance">
          <div className="sim-avance" role="progressbar" aria-valuemin={0} aria-valuemax={n} aria-valuenow={i} aria-label="Avance de la carga"><span style={{ width: `${(i * 100) / n}%` }} /></div>
          <span className="mono">Registro {i} de {n}{actual ? ` · ${actual.fecha} · día ${dia} de la emergencia` : ""}</span>
        </div>

        <ol className="sim-carga-pasos" aria-label="Qué revisa Centinela por detrás">
          {PASOS.map((p, k) => (
            <li key={p.id} className={pasoActual === p.id ? "activo" : undefined} aria-current={pasoActual === p.id ? "step" : undefined}>
              <div className="sim-carga-paso-cabeza">
                <span className="sim-paso-icono"><Icono nombre={p.icono} /></span>
                <strong>{k + 1}. {p.titulo}</strong>
                <span className="conteo" title="Registros de este tipo ya cargados">{cargados[p.id]}</span>
              </div>
              <span>{p.porDetras}</span>
            </li>
          ))}
        </ol>

        {!fin && actual && (
          <div className="sim-carga-ahora" aria-hidden="true">
            <span className="sim-carga-rotulo">Ahora mismo</span>
            <EtqTipo tipo={tipoSuceso(actual)} />
            <span className="sim-carga-suceso"><strong>{actual.que}</strong>{actual.detalle ? ` · ${actual.detalle}` : ""}</span>
            {actual.resultado && <Sem palabra={actual.resultado} />}
          </div>
        )}

        <dl className="sim-carga-cifras" aria-label={fin ? "Cómo quedó el fondo" : "Lo que va hasta ahora"}>
          <div><dt>Fondo vigente</dt><dd><Cop v={ac.vigente} /></dd></div>
          <div><dt>Comprometido</dt><dd><Cop v={ac.comprometido} /></dd></div>
          <div><dt>Asignaciones bloqueadas</dt><dd className="mono">{ac.bloqueadas}</dd></div>
          <div><dt>Facturas cargadas</dt><dd className="mono">{ac.facturas}</dd></div>
          <div><dt>Pasaron solas a pago</dt><dd className="mono">{ac.pasaron}</dd></div>
          <div><dt>En revisión</dt><dd className="mono">{ac.enRevision}</dd></div>
          <div className="sim-carga-clave"><dt>Retenido antes de pagarse</dt><dd><Cop v={ac.retenido} /> <span className="sim-carga-nota">en <span className="mono">{ac.retenidas}</span> facturas</span></dd></div>
        </dl>

        <div className="sim-carga-acciones">
          {fin ? (
            <>
              <button className="btn btn-claro" autoFocus onClick={() => setCarga(false)}>Ver el resultado<Icono nombre="flecha" tam={16} /></button>
              <button className="btn btn-sobre-marino" onClick={() => { setI(1); setCorriendo(true); }}>Repetir</button>
            </>
          ) : (
            <>
              <button className="btn btn-claro" onClick={() => setCarga(false)}>Ver el libro mientras carga</button>
              <button className="btn btn-sobre-marino" onClick={() => setCorriendo((c) => !c)}>{corriendo ? "Pausar" : "Seguir"}</button>
              <button className="btn btn-sobre-marino" onClick={() => { setCorriendo(false); setI(n); }}>Saltar al final</button>
            </>
          )}
        </div>
      </div>
    </div>
  );

  const libro = (
      <section className="panel">
        <div className="panel-cabeza">
          <h2>El libro en el tiempo</h2>
          <span className="sec" style={{ fontSize: 12 }}>pasa el cursor por cada día o cada punto para ver la cifra</span>
        </div>
        <LibroEnElTiempo linea={linea} hasta={i} />
        <div className="panel-cabeza" style={{ marginTop: 22 }}>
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
      </section>
  );
  const roles = (
      <section className="panel">
        <div className="panel-cabeza">
          <h2>{fin ? "Así está el libro hoy. Entra con un rol" : "Entra con un rol cuando quieras"}</h2>
          {fin && <span className="sec" style={{ fontSize: 12 }}>cada rol ve solo lo suyo</span>}
        </div>
        <EntradasPorRol conPendientes={fin} />
        <p className="fuente">
          Datos de demostración, ficticios, de la hoja de casos. Lo que decidas después de entrar (liberar, pagar, rechazar) se guarda en tu corrida y cambia el tablero público.
        </p>
      </section>
  );

  return (
    <Armazon sinMenu>
    <main className="contenido pila" id="contenido" style={{ maxWidth: 1120 }}>
      <Migas />

      <div className="cabeza">
        <div>
          <h1 className="sim-fecha" aria-live="off">{actual ? actual.fecha : FECHA_SISMO}{actual && <span className="sec sim-dia"> · día {dia} de la emergencia</span>}</h1>
          <div className="sec cabeza-sub">Once semanas del fondo en veinte segundos. Cada resultado es el que dio el motor de reglas al llegar el dato.</div>
        </div>
        <div className="cabeza-acciones">
          {!fin && <button className="btn btn-sec" onClick={() => setCorriendo((c) => !c)}>{corriendo ? "Pausar" : "Seguir"}</button>}
          {!fin && <button className="btn btn-sec" onClick={() => { setCorriendo(false); setI(n); }}>Saltar al final</button>}
          {fin && <button className="btn btn-sec" onClick={() => { setI(1); setCorriendo(true); setCarga(true); }}>Repetir</button>}
          {!fin && <button className="btn btn-sec" onClick={() => setCarga(true)}>Qué está pasando</button>}
        </div>
      </div>
      <div className="sim-avance" role="progressbar" aria-valuemin={0} aria-valuemax={n} aria-valuenow={i} aria-label="Avance de la simulación">
        <span style={{ width: `${(i * 100) / n}%` }} />
      </div>
      {aviso}

      <Titular valor={ac.retenido} frase="retenidos antes de pagarse"
        nota={<><span className="mono">{ac.retenidas}</span> facturas retenidas de <span className="mono">{ac.facturas}</span> cargadas. Ninguna se paga hasta que dos personas distintas la revisen y firmen. Además, <span className="mono">{ac.bloqueadas}</span> asignaciones se bloquearon antes de comprometer cupo.</>} />
      <LineaContable terminos={[
        { rotulo: "Fondo vigente", tinte: "azul", valor: ac.vigente, nota: "entradas con respaldo" },
        { rotulo: "Comprometido", tinte: "amarillo", valor: ac.comprometido, nota: "asignaciones que caben", op: "−" },
        { rotulo: "Saldo por asignar", valor: ac.vigente - ac.comprometido, op: "=" },
        { rotulo: "Pasaron solas a pago", valor: ac.pasaron, nota: "facturas sin alertas", conteo: true, aparte: true },
        { rotulo: "En revisión", valor: ac.enRevision, nota: "facturas en ámbar", conteo: true, aparte: true },
      ]} />

      {fin && roles}
      {libro}
      {!fin && roles}
    </main>
    {pantallaCarga}
    </Armazon>
  );
}
