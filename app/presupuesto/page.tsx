"use client";
// Presupuesto (lienzo «Presupuesto y alertas»): tres vistas del mismo cuadre.
// Estado de cuenta: cada rubro contra su tope y, al desplegarlo, sus asignaciones y facturas.
// Reparto: porcentajes, cuadre y el deslizador que pasa puntos de un rubro a otro. Fondos en el tiempo: de dónde vino la plata.
// Los topes salen de los movimientos y de los porcentajes; aquí solo se mueven los porcentajes.
import Link from "next/link";
import { Fragment, useState } from "react";
import { Cop, EtqRubro, Etiqueta, Filtros, LineaContable, Pagina, Panel, Porcentaje, Sem } from "@/components/ui";
import { porciento } from "@/components/graficos";
import { Ayuda } from "@/components/ayuda";
import { Icono } from "@/components/iconos";
import { useDemo } from "@/lib/demo/estado";
import { HOY_DEMO, nombreProveedor, parametros, semilla } from "@/lib/demo/datos";
import { nombreDeUsuario } from "@/lib/demo/usuarios";
import { esPagada } from "@/lib/demo/resumen";
import { estadoRubro, presupuestoLibre, presupuestoVigente, revisarCambio, topeRubro } from "@/lib/reglas";
import { BP } from "@/lib/reglas/numeros";

// El deslizador avanza de medio punto porcentual en medio punto.
const PASO_BP = 50;

type Vista = "cuenta" | "reparto" | "fondos";

const cambioBp = (bp: number) => (bp === 0 ? <span className="sec">—</span> : <span className="mono">{bp > 0 ? "+" : "−"}{(Math.abs(bp) / 100).toLocaleString("es-CO", { maximumFractionDigits: 2 })} %</span>);

export default function Presupuesto() {
  const { datos } = useDemo();
  const { filas, total } = datos.cuadre;
  const fondo = presupuestoVigente(datos.movimientos);
  const libre = presupuestoLibre(datos.movimientos);
  const [vista, setVista] = useState<Vista>("cuenta");
  const [abiertos, setAbiertos] = useState<Record<string, boolean>>({});
  const alternar = (k: string) => setAbiertos((a) => ({ ...a, [k]: !a[k] }));
  const maxTope = Math.max(1, ...filas.map((r) => r.tope));
  const alertaPct = parametros.alerta_bp / 100;

  // Asignaciones vivas por rubro y proveedor, con sus facturas.
  const ramas = (rubro: string) => {
    const porProv = new Map<string, number>();
    for (const r of datos.reservas.filter((x) => x.rubro === rubro)) porProv.set(r.proveedor, (porProv.get(r.proveedor) ?? 0) + r.monto);
    return [...porProv.entries()].sort((a, b) => b[1] - a[1]).map(([prov, monto]) => {
      const fs = datos.facturas.filter((f) => f.rubro === rubro && f.proveedor === prov);
      return {
        prov, monto, fs,
        paraPago: fs.filter((f) => f.flujo.estado === "Para pago").reduce((t, f) => t + f.evaluacion.valor, 0),
        facturado: fs.filter((f) => f.flujo.estado !== "Rechazada").reduce((t, f) => t + f.evaluacion.valor, 0),
        pagado: fs.filter(esPagada).reduce((t, f) => t + f.evaluacion.valor, 0),
      };
    });
  };

  const ordenados = [...datos.movimientos].sort((a, b) => a.fecha.localeCompare(b.fecha));
  const acumulados = ordenados.reduce<number[]>((acc, m) => [...acc, (acc[acc.length - 1] ?? 0) + (m.respaldoVerificado ? (m.tipo === "Entrada" ? m.monto : -m.monto) : 0)], []);
  return (
    <Pagina titulo="Presupuesto y rubros" sub="Cómo se reparte el fondo entre los rubros y cuánto le queda a cada uno. Ningún tope se escribe a mano: sale de los movimientos del fondo y del porcentaje de cada rubro."
      roles={["coordinadora", "control_interno", "pagos", "operador"]}
      acciones={<Link className="btn btn-sec" href="/movimientos">Movimientos del fondo<Icono nombre="flecha" tam={16} /></Link>}>
      <div className="herramientas">
        <Filtros valor={vista} onCambio={setVista} opciones={[
          { id: "cuenta", texto: "Estado de cuenta" },
          { id: "reparto", texto: "Reparto" },
          { id: "fondos", texto: "Fondos en el tiempo", n: datos.movimientos.length },
        ]} />
      </div>

      {vista === "cuenta" && <>
        <Panel titulo="Cada rubro contra su tope" nota={`el largo de la pista es el tope; la raya, la alerta del ${alertaPct} %`} fuente="asignaciones aprobadas y en revisión">
          <ul className="cuenta-barras">
            {filas.map((r) => {
              const uso = porciento(r.comprometido, r.tope);
              const clase = r.comprometido >= r.tope ? "lleno" : r.comprometido * BP >= parametros.alerta_bp * r.tope ? "alerta" : "";
              return (
                <li key={r.nombre} className="cuenta-fila">
                  <span className="cuenta-nombre">{r.nombre}</span>
                  <span className="cuenta-pista" role="img" aria-label={`${r.nombre}: ${uso} % del tope comprometido`} title={`Tope ${r.tope.toLocaleString("es-CO")} · comprometido ${r.comprometido.toLocaleString("es-CO")}`}>
                    <span className="cuenta-tope" style={{ width: `${(r.tope * 100) / maxTope}%` }}>
                      <span className={`cuenta-uso ${clase}`} style={{ width: `${Math.min(100, (r.comprometido * 100) / (r.tope || 1))}%` }} />
                      <span className="cuenta-alerta" style={{ left: `${alertaPct}%` }} />
                    </span>
                  </span>
                  <span className="mono cuenta-pct">{uso} %</span>
                  <Sem palabra={r.estado} />
                </li>
              );
            })}
          </ul>
        </Panel>

        <div className="tabla-caja"><div className="tabla-desliza"><table className="tabla tabla-compacta tabla-arbol">
          <thead><tr><th>Rubro / asignación / factura</th><th className="num">% vigente</th><th className="num">Tope</th><th className="num">Comprometido</th><th className="num">Saldo</th><th className="num">Facturado</th><th className="num">Para pago</th><th className="num">Pagado</th><th>Estado</th></tr></thead>
          <tbody>
            <tr className="fila-total">
              <td><strong>Total de la emergencia</strong></td><td className="num"><Porcentaje bp={total.porcentajeVigenteBp} /></td>
              <td className="num"><Cop v={total.tope} /></td><td className="num"><Cop v={total.comprometido} /></td><td className="num"><Cop v={total.saldo} /></td>
              <td className="num"><Cop v={total.facturado} /></td><td className="num"><Cop v={total.paraPago} /></td><td className="num"><Cop v={total.pagado} /></td><td></td>
            </tr>
            {filas.map((r) => {
              const hijos = ramas(r.nombre);
              const abierto = !!abiertos[r.nombre];
              return (
                <Fragment key={r.nombre}>
                  <tr>
                    <td>
                      <span className="arbol-celda">
                        {hijos.length > 0
                          ? <button type="button" className="arbol-boton" aria-expanded={abierto} aria-label={`${abierto ? "Plegar" : "Desplegar"} ${r.nombre}`} onClick={() => alternar(r.nombre)}>{abierto ? "▾" : "▸"}</button>
                          : <span className="arbol-boton" aria-hidden="true" />}
                        <strong>{r.nombre}</strong>
                      </span>
                    </td>
                    <td className="num"><Porcentaje bp={r.porcentajeVigenteBp} /></td><td className="num"><Cop v={r.tope} /></td>
                    <td className="num"><Cop v={r.comprometido} /></td><td className="num"><Cop v={r.saldo} /></td><td className="num"><Cop v={r.facturado} /></td>
                    <td className="num"><Cop v={r.paraPago} /></td><td className="num"><Cop v={r.pagado} /></td><td><Sem palabra={r.estado} /></td>
                  </tr>
                  {abierto && hijos.map((h) => {
                    const clave = `${r.nombre}|${h.prov}`;
                    const ab = !!abiertos[clave];
                    return (
                      <Fragment key={clave}>
                        <tr className="arbol-2">
                          <td>
                            <span className="arbol-celda">
                              {h.fs.length > 0
                                ? <button type="button" className="arbol-boton" aria-expanded={ab} aria-label={`${ab ? "Plegar" : "Desplegar"} facturas de ${nombreProveedor(h.prov)}`} onClick={() => alternar(clave)}>{ab ? "▾" : "▸"}</button>
                                : <span className="arbol-boton" aria-hidden="true" />}
                              <Link href={`/proveedores/${h.prov}`}>{nombreProveedor(h.prov)}</Link>
                            </span>
                          </td>
                          <td></td><td></td><td className="num"><Cop v={h.monto} /></td><td></td><td className="num"><Cop v={h.facturado} /></td>
                          <td className="num"><Cop v={h.paraPago} /></td><td className="num"><Cop v={h.pagado} /></td>
                          <td className="sec">{h.fs.length} {h.fs.length === 1 ? "factura" : "facturas"}</td>
                        </tr>
                        {ab && h.fs.map((f) => (
                          <tr key={f.id} className="arbol-3">
                            <td><span className="arbol-celda"><Link href={`/facturas/${f.id}`} className="ficha">{f.id}</Link><span className="sec mono celda-sub">{f.fecha}</span></span></td>
                            <td></td><td></td><td></td><td></td><td className="num"><Cop v={f.evaluacion.valor} /></td><td></td><td></td>
                            <td><Sem palabra={f.flujo.estado} /></td>
                          </tr>
                        ))}
                      </Fragment>
                    );
                  })}
                </Fragment>
              );
            })}
          </tbody>
        </table></div></div>
        <p className="sec" style={{ fontSize: 12, marginTop: -8 }}>
          Despliega un rubro para ver a quién se le asignó y, debajo, cada factura. En alerta desde el {alertaPct} % del tope. Facturado no incluye lo rechazado.
        </p>
      </>}

      {vista === "reparto" && <>
        <div className="tabla-caja"><div className="tabla-desliza"><table className="tabla tabla-compacta tabla-apilable">
          <thead><tr><th>Rubro</th><th className="num">% inicial</th><th className="num">Cambio</th><th className="num">% vigente</th><th className="num">Aportes con destino</th><th className="num">Tope</th><th>Parte del fondo</th></tr></thead>
          <tbody>
            {filas.map((r) => {
              const ini = semilla.rubros.find((x) => x.nombre === r.nombre)?.porcentajeInicialBp ?? 0;
              return (
                <tr key={r.nombre}>
                  <td className="celda-titulo"><strong>{r.nombre}</strong></td>
                  <td className="num" data-titulo="% inicial"><Porcentaje bp={ini} /></td>
                  <td className="num" data-titulo="Cambio">{cambioBp(r.porcentajeVigenteBp - ini)}</td>
                  <td className="num" data-titulo="% vigente"><Porcentaje bp={r.porcentajeVigenteBp} /></td>
                  <td className="num" data-titulo="Aportes con destino">{r.destino ? <Cop v={r.destino} /> : <span className="sec">—</span>}</td>
                  <td className="num" data-titulo="Tope"><strong><Cop v={r.tope} /></strong></td>
                  <td data-titulo="Parte del fondo">
                    <div className="uso-celda"><div className="uso"><span style={{ width: `${(r.tope * 100) / maxTope}%`, background: "var(--acento)" }} /></div><span className="mono">{porciento(r.tope, total.tope)} %</span></div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table></div></div>
        <h2 style={{ margin: "8px 0 0" }}>Cuadre del fondo</h2>
        <LineaContable terminos={[
          { rotulo: "Presupuesto del fondo", valor: fondo, nota: "suma de los movimientos con respaldo" },
          { rotulo: "De uso libre", valor: libre, nota: "se reparte por porcentaje entre los rubros", aparte: true },
          { rotulo: "Con destino", valor: fondo - libre, nota: "solo sirve para un rubro", aparte: true },
          { rotulo: "Comprometido", valor: total.comprometido, nota: "asignaciones aprobadas o en revisión", aparte: true },
        ]} />
        <ol className="whatsapp-pasos" aria-label="Cómo se arma el presupuesto">
          <li><strong>La plata entra por los movimientos.</strong> Cada aporte y cada salida se registra en <Link href="/movimientos">Movimientos del fondo</Link>.</li>
          <li><strong>Cada rubro tiene un porcentaje.</strong> Su tope es ese porcentaje del fondo de uso libre, más los aportes que llegan solo para él.</li>
          <li><strong>Para darle más a un rubro, otro cede.</strong> Se pasan puntos de un rubro a otro, abajo. Los porcentajes siempre suman 100 %.</li>
        </ol>
        <div className="tabla-caja"><div className="tabla-desliza" tabIndex={0} role="group" aria-label="Tabla: se desliza con las flechas si no cabe"><table className="tabla tabla-compacta tabla-apilable">
          <thead>
            <tr><th>Rubro<Ayuda de="Rubro" termino="rubro" /></th><th className="num">Tope<Ayuda de="Tope" termino="tope" /></th><th className="num">Comprometido<Ayuda de="Comprometido" termino="comprometido" /></th><th className="num">Saldo<Ayuda de="Saldo" texto="Lo que todavía se puede asignar en el rubro: tope menos comprometido." /></th><th className="num">Facturado<Ayuda de="Facturado" texto="Lo que los proveedores ya cobraron con factura en este rubro. No incluye lo rechazado." /></th><th className="num">Pagado<Ayuda de="Pagado" termino="girado" /></th><th className="num">Para pago</th><th className="num">En revisión o retenido</th><th>Uso del tope<Ayuda de="Uso del tope" texto="Qué parte del tope ya está comprometida. Cerca del tope el rubro entra En alerta; al llegar, queda Bloqueado y no admite más asignaciones." /></th></tr>
          </thead>
          <tbody>
            {filas.map((r) => {
              const uso = r.tope === 0 ? 0 : (r.comprometido * 100) / r.tope;
              const clase = r.comprometido >= r.tope ? "lleno" : r.comprometido * BP >= parametros.alerta_bp * r.tope ? "alerta" : "";
              return (
                <tr key={r.nombre}>
                  <td className="celda-titulo"><EtqRubro rubro={r.nombre} /><div className="sec rubro-parte"><Porcentaje bp={r.porcentajeVigenteBp} /> del fondo</div></td>
                  <td className="num" data-titulo="Tope"><Cop v={r.tope} /></td>
                  <td className="num" data-titulo="Comprometido"><Cop v={r.comprometido} /></td>
                  <td className="num" data-titulo="Saldo"><Cop v={r.saldo} /></td>
                  <td className="num" data-titulo="Facturado"><Cop v={r.facturado} /></td>
                  <td className="num" data-titulo="Pagado"><Cop v={r.pagado} /></td>
                  <td className="num" data-titulo="Para pago"><Cop v={r.paraPago} /></td>
                  <td className="num" data-titulo="En revisión o retenido"><Cop v={r.revisionORetenido} /></td>
                  <td data-titulo="Uso del tope">
                    <div className="uso-celda">
                      <div className={`uso ${clase}`}><span style={{ width: `${Math.min(100, uso)}%` }} /></div>
                      <span className="mono">{Math.round(uso)} %</span>
                      {clase && <Sem palabra={r.estado} />}
                    </div>
                  </td>
                </tr>
              );
            })}
            <tr className="fila-total">
              <td className="celda-titulo"><strong>Total</strong><div className="sec rubro-parte"><Porcentaje bp={total.porcentajeVigenteBp} /> del fondo</div></td>
              <td className="num" data-titulo="Tope"><Cop v={total.tope} /></td>
              <td className="num" data-titulo="Comprometido"><Cop v={total.comprometido} /></td>
              <td className="num" data-titulo="Saldo"><Cop v={total.saldo} /></td>
              <td className="num" data-titulo="Facturado"><Cop v={total.facturado} /></td>
              <td className="num" data-titulo="Pagado"><Cop v={total.pagado} /></td>
              <td className="num" data-titulo="Para pago"><Cop v={total.paraPago} /></td>
              <td className="num" data-titulo="En revisión o retenido"><Cop v={total.revisionORetenido} /></td>
              <td className="celda-oculta"></td>
            </tr>
          </tbody>
        </table></div></div>
        <p className="sec" style={{ fontSize: 12, marginTop: -8 }}>
          Tope = porcentaje vigente × presupuesto libre + aportes con destino al rubro. En alerta desde el {parametros.alerta_bp / 100} % del tope.
          Comprometido = asignaciones Aprobadas y En revisión. Facturado no incluye lo rechazado.
        </p>

        <Repartir />
        <Historial />
      </>}

      {vista === "fondos" && <>
        <Panel titulo="Entradas y salidas, en orden" nota="solo lo verificado suma al fondo" fuente="movimientos de la hoja de casos">
          <ol className="fondos-lista">
            {ordenados.map((m, i) => {
              const acumulado = acumulados[i];
              return (
                <li key={m.id} className={m.respaldoVerificado ? "fondo-item" : "fondo-item fondo-pendiente"}>
                  <span className="mono sec fondo-fecha">{m.fecha}</span>
                  <span className="fondo-que"><strong>{m.actor}</strong><span className="sec">{m.tipoActor} · {m.destino ? `solo ${m.destino}` : "reparto general"} · {m.respaldoVerificado ? "verificado" : "sin respaldo"}</span></span>
                  <span className="fondo-monto"><strong className="mono">{m.tipo === "Entrada" ? "+" : "−"} <Cop v={m.monto} /></strong><span className="sec">{m.respaldoVerificado ? <>Total <Cop v={acumulado} /></> : "No suma aún"}</span></span>
                </li>
              );
            })}
          </ol>
        </Panel>
        <p className="sec" style={{ margin: 0 }}>El detalle de cada movimiento, su respaldo y qué asignaciones financió está en <Link href="/movimientos">Movimientos del fondo</Link>.</p>
      </>}
    </Pagina>
  );
}

function Repartir() {
  const { datos, usuario, repartir } = useDemo();
  const filas = datos.cuadre.filas;
  // Propuesta: le da al rubro más apretado y le quita al que tiene más saldo libre.
  const apretado = [...filas].sort((a, b) => (b.tope ? b.comprometido / b.tope : 0) - (a.tope ? a.comprometido / a.tope : 0))[0]?.nombre ?? "";
  const holgado = [...filas].filter((r) => r.nombre !== apretado).sort((a, b) => b.saldo - a.saldo)[0]?.nombre ?? "";
  const [recibe, setRecibe] = useState(apretado);
  const [cede, setCede] = useState(holgado);
  const [puntos, setPuntos] = useState(PASO_BP * 2);
  const [justificacion, setJustificacion] = useState("");
  const [porConfirmar, setPorConfirmar] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hecho, setHecho] = useState<string | null>(null);
  const puede = usuario?.rol === "coordinadora";
  const fila = (n: string) => filas.find((r) => r.nombre === n);
  const maximo = fila(cede)?.porcentajeVigenteBp ?? 0;
  const bp = Math.min(puntos, maximo);
  const cambio = { fecha: HOY_DEMO, cede, recibe, puntosBp: bp };
  const motivo = revisarCambio(cambio, semilla.rubros, datos.cambios);
  const despues = [...datos.cambios, { ...cambio, id: "nuevo" }];
  const efecto = [cede, recibe].filter((n, i, l) => l.indexOf(n) === i).map((n) => {
    const r = fila(n)!;
    const t = motivo ? { porcentajeBp: r.porcentajeVigenteBp, tope: r.tope } : topeRubro(n, datos.movimientos, semilla.rubros, despues);
    return { nombre: n, papel: n === cede ? "Cede" : "Recibe", antesBp: r.porcentajeVigenteBp, despuesBp: t.porcentajeBp, antes: r.tope, despues: t.tope, comprometido: r.comprometido, estadoAntes: r.estado, estadoDespues: estadoRubro(r.comprometido, t.tope, parametros) };
  });
  const dejaMal = efecto.find((e) => e.papel === "Cede" && (e.estadoDespues === "Sobrecomprometido" || e.estadoDespues === "Bloqueado") && e.estadoDespues !== e.estadoAntes);

  const aplicar = () => {
    const r = repartir(cede, recibe, bp, justificacion);
    setPorConfirmar(false);
    if ("error" in r) { setError(r.error); setHecho(null); return; }
    setError(null); setJustificacion("");
    setHecho(`Quedó aplicado como ${r.id}. Los topes ya cambiaron; control interno lo revisa después.`);
  };

  return (
    <section className="panel pila" style={{ gap: 14 }} aria-labelledby="repartir">
      <div>
        <h2 id="repartir" style={{ margin: 0 }}>Repartir el fondo entre rubros<Ayuda de="Repartir entre rubros"
          texto="El tope de un rubro no se escribe: es su porcentaje del fondo. Para subirlo se le pasan puntos de otro rubro. Aplica al instante con la firma de la coordinadora y una segunda persona lo revisa después." /></h2>
        <p className="sec" style={{ margin: "4px 0 0" }}>
          Mueve el deslizador para pasar puntos del porcentaje de un rubro a otro. Abajo ves cómo quedan los dos topes antes de aplicar. Las asignaciones ya hechas no cambian.
        </p>
      </div>
      <div className="fila" style={{ flexWrap: "wrap", gap: 12, alignItems: "flex-end" }}>
        <div className="campo"><span className="campo-rotulo"><label htmlFor="rp-cede">Le quita a</label></span>
          <select id="rp-cede" value={cede} onChange={(e) => { setCede(e.target.value); setPorConfirmar(false); }}>
            {filas.map((r) => <option key={r.nombre} value={r.nombre}>{r.nombre} · tiene {(r.porcentajeVigenteBp / 100).toLocaleString("es-CO")} %</option>)}
          </select></div>
        <div className="campo"><span className="campo-rotulo"><label htmlFor="rp-recibe">Le da a</label></span>
          <select id="rp-recibe" value={recibe} onChange={(e) => { setRecibe(e.target.value); setPorConfirmar(false); }}>
            {filas.map((r) => <option key={r.nombre} value={r.nombre}>{r.nombre} · tiene {(r.porcentajeVigenteBp / 100).toLocaleString("es-CO")} %</option>)}
          </select></div>
        <div className="campo deslizador"><span className="campo-rotulo"><label htmlFor="rp-puntos">Puntos que pasan</label><Ayuda de="Puntos porcentuales"
          texto="Un punto es el 1 % del fondo de uso libre. Pasar 2 puntos de Reserva a Salud baja Reserva 2 % y sube Salud 2 %: la suma sigue en 100 %." /></span>
          <div className="deslizador-fila">
            <input id="rp-puntos" type="range" min={PASO_BP} max={Math.max(PASO_BP, maximo)} step={PASO_BP} value={bp} disabled={maximo < PASO_BP}
              aria-valuetext={`${(bp / 100).toLocaleString("es-CO")} puntos porcentuales`} onChange={(e) => { setPuntos(Number(e.target.value)); setPorConfirmar(false); }} />
            <output htmlFor="rp-puntos" className="mono deslizador-valor">{(bp / 100).toLocaleString("es-CO", { minimumFractionDigits: 1 })} pts</output>
          </div>
          <span className="campo-ayuda">De {(PASO_BP / 100).toLocaleString("es-CO")} en {(PASO_BP / 100).toLocaleString("es-CO")}, hasta los {(maximo / 100).toLocaleString("es-CO")} puntos que tiene {cede}.</span>
        </div>
      </div>

      <div className="tabla-caja"><div className="tabla-desliza" tabIndex={0} role="group" aria-label="Tabla: se desliza con las flechas si no cabe"><table className="tabla tabla-compacta tabla-apilable">
        <caption className="tabla-titulo">Cómo quedan los dos rubros <span className="sec">· los demás no cambian</span></caption>
        <thead><tr><th>Rubro</th><th className="num">Porcentaje</th><th className="num">Tope hoy</th><th className="num">Tope después</th><th className="num">Comprometido</th><th>Cómo queda</th></tr></thead>
        <tbody>
          {efecto.map((e) => (
            <tr key={e.nombre} className={e.estadoDespues === "Sobrecomprometido" ? "fila-roja" : undefined}>
              <td className="celda-titulo"><EtqRubro rubro={e.nombre} /> <Etiqueta tono={e.papel === "Cede" ? "tierra" : "oliva"}>{e.papel}</Etiqueta></td>
              <td className="num" data-titulo="Porcentaje"><span className="mono">{(e.antesBp / 100).toLocaleString("es-CO")} % → <strong>{(e.despuesBp / 100).toLocaleString("es-CO")} %</strong></span></td>
              <td className="num" data-titulo="Tope hoy"><Cop v={e.antes} /></td>
              <td className="num" data-titulo="Tope después"><strong><Cop v={e.despues} /></strong></td>
              <td className="num" data-titulo="Comprometido"><Cop v={e.comprometido} /></td>
              <td data-titulo="Cómo queda"><Sem palabra={e.estadoDespues} />{e.estadoDespues !== e.estadoAntes && <span className="sec"> antes: {e.estadoAntes}</span>}</td>
            </tr>
          ))}
        </tbody>
      </table></div></div>

      <label className="campo" style={{ maxWidth: 640 }}>Justificación (obligatoria: queda pública en el historial)
        <textarea rows={2} value={justificacion} maxLength={400} placeholder="Por qué hace falta mover estos puntos" onChange={(e) => setJustificacion(e.target.value)} /></label>

      <div className={`veredicto ${motivo ? "veredicto-rojo" : dejaMal ? "veredicto-ambar" : "veredicto-verde"}`} role="status">
        <div className="veredicto-texto">
          <div className="veredicto-cabeza"><span className="sec">Qué pasa si lo aplicas</span></div>
          {motivo ? <strong>No se puede aplicar: {motivo}.</strong> : (
            <>
              <strong>{recibe} sube a {(efecto.find((e) => e.nombre === recibe)!.despuesBp / 100).toLocaleString("es-CO")} % y {cede} baja a {(efecto.find((e) => e.nombre === cede)!.despuesBp / 100).toLocaleString("es-CO")} %.</strong>
              <span>{dejaMal ? `Ojo: ${dejaMal.nombre} queda ${dejaMal.estadoDespues}. No se deshace nada, pero ese rubro no admitirá asignaciones nuevas.` : "Aplica al instante. Las asignaciones anteriores se quedan como estaban; las nuevas usan el tope nuevo."}</span>
            </>
          )}
        </div>
        {porConfirmar ? (
          <div className="confirmar" role="alertdialog" aria-label="Confirmar el reparto">
            <span>Vas a pasar <strong>{(bp / 100).toLocaleString("es-CO")} puntos</strong> de {cede} a {recibe}. No se borra: para deshacerlo se aplica el cambio contrario.</span>
            <button className="btn" autoFocus onClick={aplicar}>Sí, aplicar</button>
            <button className="btn btn-sec" onClick={() => setPorConfirmar(false)}>Cancelar</button>
          </div>
        ) : (
          <button className="btn" disabled={!puede || Boolean(motivo) || !justificacion.trim()} onClick={() => setPorConfirmar(true)}>Aplicar el reparto</button>
        )}
      </div>
      {!puede && <p className="sec" style={{ margin: 0, fontSize: 12 }}>Solo la coordinadora cambia los porcentajes. Puedes mover el deslizador para ver el efecto.</p>}
      {puede && !motivo && !justificacion.trim() && <p className="sec" style={{ margin: 0, fontSize: 12.5 }}>Para aplicar: escribe la justificación.</p>}
      {error && <div className="error" role="alert">{error}</div>}
      {hecho && <div className="aviso" role="status" style={{ color: "var(--verde)", background: "var(--verde-fondo)" }}>{hecho}</div>}
    </section>
  );
}

function Historial() {
  const { datos, usuario, revisarReparto } = useDemo();
  const [nota, setNota] = useState<Record<string, string>>({});
  const [error, setError] = useState<Record<string, string | null>>({});
  const revisa = usuario?.rol === "control_interno" || usuario?.rol === "operador";
  const cambios = [...datos.cambios].reverse();
  return (
    <section className="pila" style={{ gap: 8 }} aria-labelledby="historial-repartos">
      <div>
        <h2 id="historial-repartos" style={{ margin: 0 }}>Historial de repartos <span className="conteo">{cambios.length}</span></h2>
        <p className="sec" style={{ margin: "4px 0 0" }}>Cada cambio de porcentaje, con quién lo aplicó y por qué. Una segunda persona lo revisa después: quien lo aplicó no lo revisa.</p>
      </div>
      <div className="tabla-caja"><div className="tabla-desliza" tabIndex={0} role="group" aria-label="Tabla: se desliza con las flechas si no cabe"><table className="tabla tabla-apilable">
        <thead><tr><th style={{ width: 110 }}>Cambio</th><th>De → a</th><th className="num">Puntos</th><th>Justificación</th><th>Aplicó</th><th style={{ width: 260 }}>Revisión<Ayuda de="Revisión posterior"
          texto="El cambio aplica al instante para no frenar compras urgentes. Después lo mira una segunda persona, que deja constancia de que lo revisó." /></th></tr></thead>
        <tbody>
          {cambios.map((c) => (
            <tr key={c.id}>
              <td><span className="ficha">{c.id}</span><div className="sec mono celda-sub">{c.fecha}</div></td>
              <td className="celda-titulo"><EtqRubro rubro={c.cede} /> → <EtqRubro rubro={c.recibe} /></td>
              <td className="num" data-titulo="Puntos"><span className="mono">{(c.puntosBp / 100).toLocaleString("es-CO")}</span></td>
              <td data-titulo="Justificación">{c.justificacion || <span className="sec">En la hoja de la demo</span>}</td>
              <td data-titulo="Aplicó">{nombreDeUsuario(c.aplicadoPor, nombreProveedor)}</td>
              <td data-titulo="Revisión">
                {c.revision ? <><Sem palabra="Revisado" /><div className="sec celda-sub">{nombreDeUsuario(c.revision.quien, nombreProveedor)}{c.revision.nota ? ` · ${c.revision.nota}` : ""}</div></> : (
                  <div className="pila" style={{ gap: 6 }}>
                    <Sem palabra="Por revisar" />
                    {revisa && (
                      <>
                        <label className="campo campo-suelto"><span className="solo-lector">Nota de la revisión de {c.id}</span><input placeholder="Nota (opcional)" value={nota[c.id] ?? ""} maxLength={200} onChange={(e) => setNota({ ...nota, [c.id]: e.target.value })} /></label>
                        <div><button className="btn btn-sec btn-chico" onClick={() => setError({ ...error, [c.id]: revisarReparto(c.id, nota[c.id] ?? "") })}>Marcar revisado</button></div>
                      </>
                    )}
                    {error[c.id] && <div className="error" role="alert" style={{ fontSize: 12.5 }}>{error[c.id]}</div>}
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table></div></div>
    </section>
  );
}
