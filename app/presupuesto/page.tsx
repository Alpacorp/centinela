"use client";
import { Cop, Pagina, Porcentaje, Sem } from "@/components/ui";
import { useDemo } from "@/lib/demo/estado";
import { nombreProveedor, parametros, semilla } from "@/lib/demo/datos";
import { BP } from "@/lib/reglas/numeros";

export default function Presupuesto() {
  const { datos } = useDemo();
  const { filas, total } = datos.cuadre;
  return (
    <Pagina titulo="Presupuesto y rubros" sub="Saldos calculados desde los movimientos, las asignaciones y las facturas. Nada se guarda a mano."
      roles={["coordinadora", "control_interno", "pagos", "operador"]}>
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

      <section>
        <h2>Movimientos</h2>
        <div className="tabla-caja"><div className="tabla-desliza"><table className="tabla">
          <thead><tr><th>ID</th><th>Fecha</th><th>Tipo</th><th className="num">Monto</th><th>Actor</th><th>Registro</th><th>Respaldo</th><th>Destino</th><th className="num">Cuenta</th></tr></thead>
          <tbody>
            {semilla.movimientos.map((m) => {
              const a = datos.aportes.find((x) => x.id === m.id)!;
              return (
                <tr key={m.id} style={!m.respaldoVerificado ? { background: "var(--ambar-fondo)" } : undefined}>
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
    </Pagina>
  );
}
