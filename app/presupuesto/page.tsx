"use client";
// Presupuesto (lienzo «Presupuesto y alertas»): tres vistas del mismo cuadre.
// Estado de cuenta: cada rubro contra su tope y, al desplegarlo, sus asignaciones y facturas.
// Reparto: cómo se repartió el fondo (porcentaje inicial, cambios y tope). Fondos en el tiempo: de dónde vino la plata.
import { Fragment, useState } from "react";
import Link from "next/link";
import { Cop, Filtros, Pagina, Panel, Porcentaje, Sem } from "@/components/ui";
import { porciento } from "@/components/graficos";
import { useDemo } from "@/lib/demo/estado";
import { nombreProveedor, parametros, semilla } from "@/lib/demo/datos";
import { esPagada } from "@/lib/demo/resumen";
import { BP } from "@/lib/reglas/numeros";

type Vista = "cuenta" | "reparto" | "fondos";

const cambioBp = (bp: number) => (bp === 0 ? <span className="sec">—</span> : <span className="mono">{bp > 0 ? "+" : "−"}{(Math.abs(bp) / 100).toLocaleString("es-CO", { maximumFractionDigits: 2 })} %</span>);

export default function Presupuesto() {
  const { datos } = useDemo();
  const { filas, total } = datos.cuadre;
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

  const ordenados = [...semilla.movimientos].sort((a, b) => a.fecha.localeCompare(b.fecha));
  const acumulados = ordenados.reduce<number[]>((acc, m) => [...acc, (acc[acc.length - 1] ?? 0) + (m.respaldoVerificado ? (m.tipo === "Entrada" ? m.monto : -m.monto) : 0)], []);
  return (
    <Pagina titulo="Presupuesto y rubros" sub="Saldos calculados desde los movimientos, las asignaciones y las facturas. Nada se guarda a mano."
      roles={["coordinadora", "control_interno", "pagos", "operador"]}
      acciones={<span className="sec">Fondo vigente <strong className="mono" style={{ color: "var(--tinta)" }}><Cop v={total.tope} /></strong></span>}>
      <div className="herramientas">
        <Filtros valor={vista} onCambio={setVista} opciones={[
          { id: "cuenta", texto: "Estado de cuenta" },
          { id: "reparto", texto: "Reparto" },
          { id: "fondos", texto: "Fondos en el tiempo", n: semilla.movimientos.length },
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
        {semilla.cambios.length > 0 && (
          <Panel titulo="Cambios al reparto" nota="cada cambio pasa puntos de un rubro a otro y queda registrado">
            <ul className="lista-simple">
              {semilla.cambios.map((c) => (
                <li key={c.id}><span className="ficha">{c.id}</span> <span className="mono">{c.fecha}</span> · {c.cede} cede <Porcentaje bp={c.puntosBp} /> a {c.recibe}</li>
              ))}
            </ul>
          </Panel>
        )}
        <h2 style={{ margin: "8px 0 0" }}>Cuadre completo</h2>
      <div className="tabla-caja"><div className="tabla-desliza"><table className="tabla tabla-compacta tabla-apilable">
        <thead>
          <tr><th>Rubro</th><th className="num">Tope</th><th className="num">Comprometido</th><th className="num">Saldo</th><th className="num">Facturado</th><th className="num">Pagado</th><th className="num">Para pago</th><th className="num">En revisión o retenido</th><th>Uso del tope</th></tr>
        </thead>
        <tbody>
          {filas.map((r) => {
            const uso = r.tope === 0 ? 0 : (r.comprometido * 100) / r.tope;
            const clase = r.comprometido >= r.tope ? "lleno" : r.comprometido * BP >= parametros.alerta_bp * r.tope ? "alerta" : "";
            return (
              <tr key={r.nombre}>
                <td className="celda-titulo"><strong>{r.nombre}</strong><div className="sec rubro-parte"><Porcentaje bp={r.porcentajeVigenteBp} /> del fondo</div></td>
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
        <section>
        <h2>Movimientos</h2>
        <div className="tabla-caja"><div className="tabla-desliza"><table className="tabla">
          <thead><tr><th>ID</th><th>Fecha</th><th>Tipo</th><th className="num">Monto</th><th>Actor</th><th>Registro</th><th>Respaldo</th><th>Destino</th><th className="num">Cuenta</th></tr></thead>
          <tbody>
            {semilla.movimientos.map((m) => {
              const a = datos.aportes.find((x) => x.id === m.id)!;
              return (
                <tr key={m.id} className={!m.respaldoVerificado ? "fila-ambar" : undefined}>
                  <td><span className="ficha">{m.id}</span></td><td className="mono">{m.fecha}</td><td>{m.tipo}{m.descuentaDe ? ` (de ${m.descuentaDe})` : ""}</td>
                  <td className="num"><Cop v={m.monto} /></td><td>{m.actor}</td><td>{a.registro}</td>
                  <td>{m.respaldoVerificado ? "Verificado" : <strong style={{ color: "var(--ambar)" }}>Sin respaldo: no suma</strong>}</td>
                  <td>{m.destino ?? "Libre"}</td><td className="num"><Cop v={a.cuenta} /></td>
                </tr>
              );
            })}
          </tbody>
        </table></div></div>
        </section>

        <section>
        <h2>De dónde salió la plata</h2>
        <div className="tabla-caja"><div className="tabla-desliza"><table className="tabla">
          <thead><tr><th>Aporte</th><th className="num">Cuenta</th><th className="num">Asignado con él</th><th className="num">Saldo sin asignar</th><th>Asignaciones que financió</th></tr></thead>
          <tbody>
            {datos.aportes.filter((a) => a.saldo !== null).map((a) => {
              const financio = datos.asignaciones.filter((x) => x.fuente === a.id && x.revision.reservaCupo && x.decisionActual !== "Rechazada");
              return (
                <tr key={a.id}>
                  <td><span className="ficha">{a.id}</span></td><td className="num"><Cop v={a.cuenta} /></td><td className="num"><Cop v={a.asignado} /></td>
                  <td className="num"><strong><Cop v={a.saldo!} /></strong></td>
                  <td>{financio.length === 0 ? <span className="sec">Ninguna</span> : financio.map((x) => <span key={x.id} title={`${nombreProveedor(x.proveedor)} · ${x.rubro}`} className="mono" style={{ marginRight: 8 }}>{x.id}</span>)}</td>
                </tr>
              );
            })}
          </tbody>
        </table></div></div>
        </section>
      </>}
    </Pagina>
  );
}
