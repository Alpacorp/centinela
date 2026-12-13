"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Cop, EtqRubro, EtqTipo, Etiqueta, Pagina, Sem } from "@/components/ui";
import { Icono } from "@/components/iconos";
import { useTituloPestana } from "@/components/titulo-pestana";
import { useDemo } from "@/lib/demo/estado";
import { nombreProveedor } from "@/lib/demo/datos";
import { etiquetaAccion } from "@/lib/demo/etiquetas";
import { nombreDeUsuario } from "@/lib/demo/usuarios";
import { cuentaEnPresupuesto, registro } from "@/lib/reglas";

const ROLES = ["coordinadora", "control_interno", "pagos", "operador"] as const;

export default function Detalle() {
  const { id } = useParams<{ id: string }>();
  const { datos, guardado, usuario, verificarRespaldo } = useDemo();
  const [soporte, setSoporte] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [hecho, setHecho] = useState(false);
  useTituloPestana(`Movimiento ${id} · Centinela`);
  const volver = <Link href="/movimientos" className="btn btn-sec"><Icono nombre="atras" tam={16} />Volver a movimientos</Link>;
  const m = datos.movimientos.find((x) => x.id === id);
  if (!m) return <Pagina titulo="Movimiento no encontrado" roles={[...ROLES]} acciones={volver}><p className="panel" style={{ margin: 0 }}>No hay un movimiento con el código {id}.</p></Pagina>;

  const a = datos.aportes.find((x) => x.id === m.id)!;
  const financio = datos.asignaciones.filter((x) => x.fuente === m.id && x.revision.reservaCupo && x.decisionActual !== "Rechazada");
  const salidas = datos.movimientos.filter((x) => x.descuentaDe === m.id);
  const traza = guardado.decisiones.filter((d) => d.objeto === "movimiento" && d.id === m.id);
  const verifica = usuario?.rol === "control_interno" || usuario?.rol === "operador";
  const cuenta = cuentaEnPresupuesto(m);

  return (
    <Pagina titulo={`${m.tipo} ${m.id}`} sub={`${m.actor} · ${m.fecha}`} roles={[...ROLES]} acciones={volver}>
      <div className={`veredicto ${m.respaldoVerificado ? "veredicto-verde" : "veredicto-ambar"}`}>
        <div className="veredicto-texto">
          <div className="veredicto-cabeza"><span className="sec">Respaldo</span><Sem palabra={m.respaldoVerificado ? "Verificado" : "Sin respaldo"} /><EtqTipo tipo={m.tipo} /></div>
          <strong>{m.respaldoVerificado
            ? (m.tipo === "Entrada" ? "Este aporte suma al presupuesto del fondo." : `Esta salida resta del presupuesto y se descuenta del aporte ${m.descuentaDe}.`)
            : "Este aporte está anunciado, pero todavía no suma al presupuesto."}</strong>
          <span>{m.destino ? `Solo sirve para ${m.destino}: sube el tope de ese rubro y solo paga sus asignaciones.` : "Es de uso libre: se reparte entre todos los rubros según su porcentaje."}</span>
        </div>
        <div className="veredicto-cifra"><span className="sec">Suma al fondo</span><span className="mono">{cuenta < 0 ? "−" : ""}COP {Math.abs(cuenta).toLocaleString("es-CO")}</span></div>
      </div>
      {hecho && <div className="aviso" role="status" style={{ color: "var(--verde)", background: "var(--verde-fondo)" }}>Respaldo verificado. El aporte ya suma y los topes se recalcularon.</div>}

      {!m.respaldoVerificado && (
        <section className="panel pila" style={{ gap: 10 }} aria-labelledby="verificar-respaldo">
          <div className="panel-cabeza">
            <h2 id="verificar-respaldo" style={{ margin: 0 }}>Verificar el respaldo</h2>
            <p className="sec" style={{ margin: 0 }}>Cuando alguien comprueba el soporte (el acto administrativo o el certificado de la transferencia), el aporte empieza a sumar desde ese día. Quien lo registró no lo verifica.</p>
          </div>
          {verifica ? (
            <>
              <label className="campo" style={{ maxWidth: 520 }}>Soporte que comprobaste<input value={soporte} maxLength={200} placeholder="Certificado de transferencia o acto administrativo" onChange={(e) => setSoporte(e.target.value)} /></label>
              <div><button className="btn" disabled={!soporte.trim()} onClick={() => { const e = verificarRespaldo(m.id, soporte); setError(e); setHecho(!e); if (!e) setSoporte(""); }}>Marcar respaldo verificado</button></div>
            </>
          ) : <p className="sec" style={{ margin: 0, fontSize: 12.5 }}>Lo hace control interno. Entra con ese rol para probarlo.</p>}
          {error && <div className="error" role="alert">{error}</div>}
        </section>
      )}

      <div className="fila">
        <section className="panel" style={{ flex: "1 1 360px" }} aria-labelledby="datos-movimiento">
          <div className="panel-cabeza">
            <h2 id="datos-movimiento">Datos del movimiento</h2>
          </div>
          <dl className="pares">
            <div><dt>Monto</dt><dd><Cop v={m.monto} /></dd></div>
            <div><dt>Fecha</dt><dd className="mono">{m.fecha}{m.anunciado !== m.fecha ? ` (anunciado el ${m.anunciado})` : ""}</dd></div>
            <div><dt>Quién</dt><dd>{m.actor}</dd></div>
            <div><dt>Tipo de aportante</dt><dd>{m.tipoActor} <EtqTipo tipo={registro(m)} /></dd></div>
            <div><dt>Uso</dt><dd>{m.destino ? <EtqRubro rubro={m.destino} /> : "De uso libre"}</dd></div>
            {m.descuentaDe && <div><dt>Sale del aporte</dt><dd><Link href={`/movimientos/${m.descuentaDe}`} className="ficha">{m.descuentaDe}</Link></dd></div>}
            <div><dt>Soporte</dt><dd>{m.soporte || (m.nuevo ? "Sin soporte" : "En la hoja de la demo")}</dd></div>
            <div><dt>Lo registró</dt><dd>{nombreDeUsuario(m.registradoPor, nombreProveedor)}</dd></div>
            {m.verificadoPor && <div><dt>Verificó el respaldo</dt><dd>{nombreDeUsuario(m.verificadoPor, nombreProveedor)}</dd></div>}
          </dl>
        </section>
        <section className="panel" style={{ flex: "1 1 360px" }} aria-labelledby="traza-movimiento">
          <div className="panel-cabeza">
            <h2 id="traza-movimiento">Traza</h2>
          </div>
          {traza.length === 0 ? <p className="sec" style={{ margin: 0 }}>Este movimiento viene en la hoja de la demo. No tiene más pasos en esta sesión.</p> : (
            <ol className="traza">
              {traza.map((d, i) => (
                <li key={i}><span className="mono sec">{d.cuando.slice(0, 16).replace("T", " ")}</span><Etiqueta tono={etiquetaAccion(d.accion).tono}>{etiquetaAccion(d.accion).texto}</Etiqueta><span>{nombreDeUsuario(d.quien, nombreProveedor)}{d.nota ? ` · ${d.nota}` : ""}</span></li>
              ))}
            </ol>
          )}
          <p className="sec" style={{ margin: "10px 0 0", fontSize: 12.5 }}>Un movimiento no se borra ni se edita. Para corregirlo se registra el contrario.</p>
        </section>
      </div>

      {m.tipo === "Entrada" && (
        <section className="pila" style={{ gap: 8 }} aria-labelledby="pagado-con">
          <div>
            <h2 id="pagado-con" style={{ margin: 0 }}>De dónde salió la plata: qué se pagó con este aporte</h2>
            <p className="sec" style={{ margin: "4px 0 0" }}>Cada asignación dice qué aporte la paga. Así cada donante puede ver en qué se usó su plata y cuánto le queda.</p>
          </div>
          <dl className="pares panel" style={{ maxWidth: 520 }}>
            <div><dt>Suma al fondo</dt><dd><Cop v={a.cuenta} /></dd></div>
            <div><dt>Salidas descontadas</dt><dd><Cop v={salidas.reduce((s, x) => s + x.monto, 0)} /></dd></div>
            <div><dt>Asignado con él</dt><dd><Cop v={a.asignado} /></dd></div>
            <div><dt>Saldo sin asignar</dt><dd><Cop v={a.saldo ?? 0} /></dd></div>
          </dl>
          {financio.length === 0 ? <p className="panel" style={{ margin: 0 }}>Todavía no financia ninguna asignación.</p> : (
            <div className="tabla-caja"><div className="tabla-desliza" tabIndex={0} role="group" aria-label="Tabla: se desliza con las flechas si no cabe"><table className="tabla tabla-apilable">
              <thead><tr><th style={{ width: 120 }}>Asignación</th><th>Proveedor</th><th className="num">Monto</th><th>Decisión</th><th></th></tr></thead>
              <tbody>
                {financio.map((x) => (
                  <tr key={x.id}>
                    <td><Link href={`/asignaciones/${x.id}`} className="ficha">{x.id}</Link></td>
                    <td className="celda-titulo"><strong>{nombreProveedor(x.proveedor)}</strong><div className="sec celda-sub celda-etq">{x.municipio} <EtqRubro rubro={x.rubro} /></div></td>
                    <td className="num" data-titulo="Monto"><Cop v={x.monto} /></td>
                    <td data-titulo="Decisión"><Sem palabra={x.decisionActual} /></td>
                    <td className="celda-accion"><Link href={`/asignaciones/${x.id}`} className="accion" aria-label={`Ver detalle de la asignación ${x.id}`}>Ver detalle<Icono nombre="flecha" tam={14} /></Link></td>
                  </tr>
                ))}
              </tbody>
            </table></div></div>
          )}
        </section>
      )}
    </Pagina>
  );
}
