"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Cop, Pagina, Sem } from "@/components/ui";
import { USUARIOS, useDemo, type AccionFactura } from "@/lib/demo/estado";
import { motivosFactura } from "@/lib/demo/explicar";
import { item, nombreProveedor, parametros } from "@/lib/demo/datos";
import { marcaViaUrgente, venceViaUrgente } from "@/lib/reglas";

const nombreUsuario = (id: string) => USUARIOS.find((u) => u.id === id)?.nombre ?? id;

export default function Detalle() {
  const { id } = useParams<{ id: string }>();
  const { datos, usuario, guardado, facturaAccion } = useDemo();
  const [nota, setNota] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [hecho, setHecho] = useState<string | null>(null);
  const f = datos.facturas.find((x) => x.id === id);
  if (!f) return <Pagina titulo="Factura no encontrada"><Link href="/facturas">Volver a facturas</Link></Pagina>;

  const ev = f.evaluacion;
  const ref = item(f.item);
  const motivos = motivosFactura(f, datos);
  const v = f.flujo.viaUrgente;
  const firma1 = guardado.liberaciones.find((l) => l.factura === f.id);
  const historial = guardado.decisiones.filter((d) => d.objeto === "factura" && d.id === f.id);
  const asignado = datos.reservas.filter((r) => r.proveedor === f.proveedor && r.rubro === f.rubro).reduce((s, r) => s + r.monto, 0);

  const hacer = (a: AccionFactura, ok: string) => {
    const e = facturaAccion(f.id, a);
    setError(e);
    setHecho(e ? null : ok);
    if (!e) setNota("");
  };

  const rol = usuario?.rol;
  const ci = rol === "control_interno";
  const acciones: { texto: string; accion: AccionFactura; ok: string; primaria?: boolean }[] = [];
  if (ci && v && !v.resultado) {
    acciones.push({ texto: "Confirmar vía urgente", accion: { tipo: "revisar_via_urgente", resultado: "confirmada", nota }, ok: "Vía urgente confirmada.", primaria: true });
    acciones.push({ texto: "Rechazar vía urgente", accion: { tipo: "revisar_via_urgente", resultado: "rechazada", nota }, ok: "Vía urgente rechazada." });
  }
  if (ci && f.flujo.estado === "En revisión") {
    acciones.push({ texto: "Aprobar con nota", accion: { tipo: "aprobar", nota }, ok: "Aprobada: pasa a Para pago.", primaria: true });
    acciones.push({ texto: "Pedir soporte o nota crédito", accion: { tipo: "soporte", nota }, ok: "Soporte pedido. Queda registrado." });
    acciones.push({ texto: "Rechazar", accion: { tipo: "rechazar", nota }, ok: "Rechazada: no consume cupo." });
  }
  if (ci && f.flujo.estado === "Retenida") {
    if (!firma1) acciones.push({ texto: "Liberar (firma 1 de 2)", accion: { tipo: "firmar_liberacion", justificacion: nota }, ok: "Firma 1 lista. Falta la de pagos.", primaria: true });
    acciones.push({ texto: "Pedir soporte o nota crédito", accion: { tipo: "soporte", nota }, ok: "Soporte pedido. Queda registrado." });
    acciones.push({ texto: "Rechazar", accion: { tipo: "rechazar", nota }, ok: "Rechazada: no consume cupo." });
    if (!v) acciones.push({ texto: `Es vital: vía urgente (${parametros.via_urgente_horas} h)`, accion: { tipo: "via_urgente", justificacion: nota }, ok: "Vía urgente activada: pasa a Para pago y otra persona de control interno la revisa." });
  }
  if (rol === "pagos" && firma1 && f.flujo.estado === "Retenida") {
    acciones.push({ texto: "Liberar (firma 2 de 2)", accion: { tipo: "firmar_liberacion", justificacion: firma1.justificacion }, ok: "Liberada con dos firmas: pasa a Para pago.", primaria: true });
  }
  if (rol === "pagos" && f.flujo.estado === "Para pago") {
    acciones.push({ texto: "Registrar pago", accion: { tipo: "pagar" }, ok: "Pago registrado.", primaria: true });
  }
  const pideNota = acciones.some((a) => a.accion.tipo !== "pagar" && !(a.accion.tipo === "firmar_liberacion" && rol === "pagos"));

  return (
    <Pagina
      titulo={`Factura ${f.id} · ${nombreProveedor(f.proveedor)}`}
      sub={<><span className="mono">{f.numero}</span> · {f.fecha} · {f.rubro} · {f.municipio} · {f.entidad}</>}
      acciones={<Link href={rol === "pagos" ? "/pagos" : rol === "control_interno" ? "/control" : "/facturas"}>Volver</Link>}
    >
      <section className="panel fila" style={{ alignItems: "center", gap: 28 }}>
        <div><div className="sec" style={{ fontSize: 12 }}>Estado</div><Sem palabra={f.flujo.estado} /> {v && <span className="marca-urgente">{marcaViaUrgente(f.flujo)}</span>}</div>
        <div><div className="sec" style={{ fontSize: 12 }}>Semáforo</div><Sem palabra={ev.semaforo} /></div>
        <div><div className="sec" style={{ fontSize: 12 }}>Puntaje</div><span className="mono" style={{ fontSize: 22, fontWeight: 600 }}>{ev.puntaje}</span><span className="sec"> / 100</span></div>
        <div><div className="sec" style={{ fontSize: 12 }}>Valor</div><span style={{ fontSize: 18 }}><Cop v={ev.valor} /></span></div>
        <div className="sec" style={{ marginLeft: "auto", maxWidth: 360, fontSize: 13 }}>
          Verde con 0 puntos, ámbar de 1 a {parametros.puntaje_rojo - 1}, rojo desde {parametros.puntaje_rojo}. La urgencia no borra la alerta.
        </div>
      </section>

      <div className="fila">
        <section className="panel" style={{ flex: 3 }}>
          <h2>Por qué</h2>
          {motivos.length === 0 ? <p className="sec">Sin alertas: pasó sola a pago.</p> : (
            <table className="tabla" style={{ border: 0 }}>
              <thead><tr><th>Regla</th><th>Dato</th><th>Fuente</th><th className="num">Puntos</th></tr></thead>
              <tbody>
                {motivos.map((m) => (
                  <tr key={m.alerta}><td><strong>{m.nombre}</strong></td><td>{m.dato}</td><td className="sec">{m.fuente}</td><td className="num mono">+{m.puntos}</td></tr>
                ))}
              </tbody>
              <tfoot><tr><td colSpan={3}>Puntaje (máximo 100)</td><td className="num mono">{ev.puntaje}</td></tr></tfoot>
            </table>
          )}
        </section>

        <section className="panel" style={{ flex: 2 }}>
          <h2>Evidencia</h2>
          <ul className="pasos">
            <li><span className="sec" style={{ width: 120 }}>DIAN</span><span>{ev.alertas.noExisteDian ? "No existe" : "Existe"} · CUFE <span className="mono">{f.cufe}</span> · emisor NIT <span className="mono">{f.nit}</span> · total <Cop v={ev.valor} /> <span className="sec">(simulado)</span></span></li>
            <li><span className="sec" style={{ width: 120 }}>Factura</span><span><span className="mono">{f.cantidad.toLocaleString("es-CO")}</span> × <Cop v={f.precioUnitario} /> · {ref?.item} ({ref?.codigo})</span></li>
            <li><span className="sec" style={{ width: 120 }}>Referencia</span><span><Cop v={ref?.precio ?? 0} /> por {ref?.unidad}</span></li>
            <li><span className="sec" style={{ width: 120 }}>Entrega</span><span>{f.recibido ? <>Recibido <span className="mono">{f.cantidadRecibida}</span> de <span className="mono">{f.cantidad}</span></> : "Sin constancia de recibido"}</span></li>
            <li><span className="sec" style={{ width: 120 }}>Asignación</span><span>Asignado al proveedor en {f.rubro}: <Cop v={asignado} /></span></li>
            <li><span className="sec" style={{ width: 120 }}>Proveedor</span><Link href={`/proveedores/${f.proveedor}`}>Ver ficha de {nombreProveedor(f.proveedor)}</Link></li>
          </ul>
        </section>
      </div>

      {v && (
        <section className="panel">
          <h2>Vía urgente</h2>
          <p style={{ margin: 0 }}>
            Activada por {nombreUsuario(v.activadaPor)} · justificación pública: «{v.justificacion}». Debe revisarla otra persona de control interno antes de{" "}
            <span className="mono">{venceViaUrgente(v, parametros).slice(0, 16).replace("T", " ")}</span> UTC.
            {v.resultado && <> Revisada por {nombreUsuario(v.revisadaPor!)}: {v.resultado}{v.nota ? ` («${v.nota}»)` : ""}.</>}
            {f.flujo.recobroPendiente && <strong> Pendiente de recobro.</strong>}
          </p>
        </section>
      )}

      <section className="panel pila" style={{ gap: 10 }}>
        <h2 style={{ margin: 0 }}>Acciones</h2>
        {firma1 && <div className="aviso">Firma 1 de 2 de {nombreUsuario(firma1.revisa)}: «{firma1.justificacion}». Falta la firma de pagos.</div>}
        {acciones.length === 0 ? (
          <p className="sec" style={{ margin: 0 }}>
            {usuario ? `No hay acciones para ${usuario.nombre} en esta factura.` : "Entra con un rol para actuar."}
            {f.flujo.estado === "Para pago" && rol !== "pagos" && " La paga el rol Pagos."}
          </p>
        ) : (
          <>
            {pideNota && (
              <label className="campo">Nota o justificación (queda registrada; la de la vía urgente se publica)
                <textarea rows={2} value={nota} onChange={(e) => setNota(e.target.value)} />
              </label>
            )}
            <div className="fila" style={{ gap: 8, flexWrap: "wrap" }}>
              {acciones.map((a) => (
                <button key={a.texto} className={`btn ${a.primaria ? "" : "btn-sec"}`} onClick={() => hacer(a.accion, a.ok)}>{a.texto}</button>
              ))}
            </div>
          </>
        )}
        {error && <div className="error" role="alert">{error}</div>}
        {hecho && <div className="aviso" role="status" style={{ color: "var(--verde)", background: "var(--verde-fondo)" }}>{hecho}</div>}
      </section>

      <section className="panel">
        <h2>Historial</h2>
        {historial.length === 0 ? <p className="sec" style={{ margin: 0 }}>Cargada por {nombreUsuario(f.flujo.cargadaPor)}. Sin decisiones todavía.</p> : (
          <table className="tabla" style={{ border: 0 }}>
            <thead><tr><th>Cuándo</th><th>Quién</th><th>Acción</th><th>Nota</th></tr></thead>
            <tbody>
              {historial.map((d, i) => (
                <tr key={i}><td className="mono">{d.cuando.slice(0, 19).replace("T", " ")}</td><td>{nombreUsuario(d.quien)}</td><td>{d.accion}</td><td>{d.nota}</td></tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="sec" style={{ fontSize: 12, marginBottom: 0 }}>El historial no se puede editar.</p>
      </section>
    </Pagina>
  );
}
