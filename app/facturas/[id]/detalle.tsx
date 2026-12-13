"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Cop, Pagina, Panel, Sello, Sem } from "@/components/ui";
import { useDemo, type AccionFactura } from "@/lib/demo/estado";
import { nombreDeUsuario } from "@/lib/demo/usuarios";
import { Icono } from "@/components/iconos";
import { motivosFactura } from "@/lib/demo/explicar";
import { item, nombreProveedor, parametros } from "@/lib/demo/datos";
import { marcaViaUrgente, venceViaUrgente } from "@/lib/reglas";

const nombreUsuario = (id: string) => nombreDeUsuario(id, nombreProveedor);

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
  const acciones: { texto: string; accion: AccionFactura; ok: string; efecto: string; primaria?: boolean }[] = [];
  if (ci && v && !v.resultado) {
    acciones.push({ texto: "Confirmar vía urgente", accion: { tipo: "revisar_via_urgente", resultado: "confirmada", nota }, ok: "Vía urgente confirmada.", efecto: "Das por buena la urgencia: el pago sigue su curso y la alerta queda en el historial.", primaria: true });
    acciones.push({ texto: "Rechazar vía urgente", accion: { tipo: "revisar_via_urgente", resultado: "rechazada", nota }, ok: "Vía urgente rechazada.", efecto: "La urgencia no se sostiene: si ya se pagó, queda pendiente de recobro." });
  }
  if (ci && f.flujo.estado === "En revisión") {
    acciones.push({ texto: "Aprobar con nota", accion: { tipo: "aprobar", nota }, ok: "Aprobada: pasa a Para pago.", efecto: "La alerta queda explicada con tu nota y la factura pasa a Para pago.", primaria: true });
    acciones.push({ texto: "Pedir soporte o nota crédito", accion: { tipo: "soporte", nota }, ok: "Soporte pedido. Queda registrado.", efecto: "Le pides al contratista el documento que falta. La factura no avanza mientras tanto." });
    acciones.push({ texto: "Rechazar", accion: { tipo: "rechazar", nota }, ok: "Rechazada: no consume cupo.", efecto: "La factura no se paga y deja de contar contra lo asignado al proveedor." });
  }
  if (ci && f.flujo.estado === "Retenida") {
    if (!firma1) acciones.push({ texto: "Liberar (firma 1 de 2)", accion: { tipo: "firmar_liberacion", justificacion: nota }, ok: "Firma 1 lista. Falta la de pagos.", efecto: "Pones la primera firma con tu justificación. Sigue retenida hasta que Pagos ponga la segunda.", primaria: true });
    acciones.push({ texto: "Pedir soporte o nota crédito", accion: { tipo: "soporte", nota }, ok: "Soporte pedido. Queda registrado.", efecto: "Le pides al contratista el documento que falta. La factura no avanza mientras tanto." });
    acciones.push({ texto: "Rechazar", accion: { tipo: "rechazar", nota }, ok: "Rechazada: no consume cupo.", efecto: "La factura no se paga y deja de contar contra lo asignado al proveedor." });
    if (!v) acciones.push({ texto: `Es vital: vía urgente (${parametros.via_urgente_horas} h)`, accion: { tipo: "via_urgente", justificacion: nota }, ok: "Vía urgente activada: pasa a Para pago y otra persona de control interno la revisa.", efecto: `Solo si es vital: se paga ya, la justificación se publica y otra persona de control interno debe revisarla en ${parametros.via_urgente_horas} horas.` });
  }
  if (rol === "pagos" && firma1 && f.flujo.estado === "Retenida") {
    acciones.push({ texto: "Liberar (firma 2 de 2)", accion: { tipo: "firmar_liberacion", justificacion: firma1.justificacion }, ok: "Liberada con dos firmas: pasa a Para pago.", efecto: "Es la segunda firma: la factura sale de Retenida y pasa a Para pago.", primaria: true });
  }
  if (rol === "pagos" && f.flujo.estado === "Para pago") {
    acciones.push({ texto: "Registrar pago", accion: { tipo: "pagar" }, ok: "Pago registrado.", efecto: "Registra el giro: suma a lo pagado y cambia el tablero público.", primaria: true });
  }
  const pideNota = acciones.some((a) => a.accion.tipo !== "pagar" && !(a.accion.tipo === "firmar_liberacion" && rol === "pagos"));

  const prov = datos.proveedores.find((x) => x.id === f.proveedor);
  const principal = motivos.slice().sort((a, b) => b.puntos - a.puntos)[0];
  const firmasQueFaltan = f.flujo.estado === "Retenida" ? (firma1 ? "1 de 2: falta pagos" : "0 de 2: control interno y pagos") : f.flujo.estado === "En revisión" ? "1: control interno" : "Ninguna";
  const pasos: { texto: React.ReactNode; resultado: string; tono?: "rojo" | "ambar" }[] = [
    { texto: <>Factura cargada por {nombreUsuario(f.flujo.cargadaPor)}</>, resultado: "Hecho" },
    { texto: <>CUFE en la DIAN <span className="sec">(simulado)</span></>, resultado: ev.alertas.noExisteDian ? "No existe" : "Existe", tono: ev.alertas.noExisteDian ? "rojo" : undefined },
    { texto: <>Emisor <span className="mono">{f.nit}</span> = proveedor asignado</>, resultado: "Coincide" },
    { texto: "Proveedor en RUES, SECOP, Procuraduría y SIGEP", resultado: prov?.semaforo ?? "—", tono: prov?.semaforo === "Rojo" ? "rojo" : prov?.semaforo === "Amarillo" ? "ambar" : undefined },
    { texto: <>Precio frente a la referencia</>, resultado: ev.alertas.sobreprecio ? "Por encima" : "Dentro", tono: ev.alertas.sobreprecio ? "ambar" : undefined },
    { texto: "Cuadre: facturado ≤ asignado ≤ tope", resultado: ev.alertas.superaAsignado ? "Supera" : "Cuadra", tono: ev.alertas.superaAsignado ? "rojo" : undefined },
    { texto: "Entrega confirmada en terreno", resultado: !f.recibido ? "Sin constancia" : ev.alertas.entregaParcial ? "Parcial" : "Completa", tono: !f.recibido ? "ambar" : ev.alertas.entregaParcial ? "ambar" : undefined },
    { texto: <>Puntaje <span className="mono">{ev.puntaje}</span> por reglas fijas</>, resultado: ev.semaforo, tono: ev.semaforo === "Rojo" ? "rojo" : ev.semaforo === "Ámbar" ? "ambar" : undefined },
    { texto: "Resultado del giro", resultado: f.flujo.estado, tono: f.flujo.estado === "Retenida" ? "rojo" : f.flujo.estado === "En revisión" ? "ambar" : undefined },
  ];

  // Etapas de la factura, de la carga al pago, y a quién le toca ahora.
  const est = f.flujo.estado;
  const decidida = est === "Para pago" || est === "Pagada";
  type EstadoEtapa = "hecha" | "actual" | "alerta" | "frenada" | "pendiente";
  const etapas: { nombre: string; detalle: string; estado: EstadoEtapa }[] = [
    { nombre: "Cargada", detalle: f.fecha, estado: "hecha" },
    { nombre: "DIAN", detalle: ev.alertas.noExisteDian ? "No existe" : "Existe", estado: ev.alertas.noExisteDian ? "frenada" : "hecha" },
    { nombre: "Reglas", detalle: `Puntaje ${ev.puntaje}`, estado: ev.semaforo === "Rojo" ? "frenada" : ev.semaforo === "Ámbar" ? "alerta" : "hecha" },
    { nombre: "Entrega", detalle: !f.recibido ? "Sin constancia" : ev.alertas.entregaParcial ? "Parcial" : "Completa", estado: !f.recibido || ev.alertas.entregaParcial ? "alerta" : "hecha" },
    { nombre: "Decisión", detalle: est === "Rechazada" ? "Rechazada" : decidida ? (ev.puntaje === 0 ? "Pasó sola" : "Liberada") : est === "Retenida" ? (firma1 ? "1 de 2 firmas" : "0 de 2 firmas") : "En revisión",
      estado: est === "Rechazada" ? "frenada" : decidida ? "hecha" : "actual" },
    { nombre: "Pago", detalle: est === "Pagada" ? "Pagada" : est === "Para pago" ? "Por pagar" : "—", estado: est === "Pagada" ? "hecha" : est === "Para pago" ? "actual" : "pendiente" },
  ];
  const leToca = est === "Retenida" ? (firma1 ? "Pagos, con la segunda firma" : "control interno, con la primera firma")
    : est === "En revisión" ? "control interno" : est === "Para pago" ? "Pagos, para registrar el giro" : null;

  return (
    <Pagina folio={`folio ${f.id}`}
      titulo={<>Expediente {f.id} <Sem palabra={ev.semaforo} puntaje={ev.puntaje} /></>}
      sub={<>{nombreProveedor(f.proveedor)} · <span className="mono">{f.numero}</span> · {f.fecha} · {f.rubro} · {f.municipio} · {f.entidad}</>}
      acciones={<Link className="btn btn-sec" href={rol === "pagos" ? "/pagos" : rol === "control_interno" ? "/pendientes" : "/facturas"}><Icono nombre="atras" tam={16} />Volver a {rol === "pagos" || rol === "control_interno" ? "pendientes" : "facturas"}</Link>}
    >
      <ol className="etapas" aria-label="Etapas de la factura">
        {etapas.map((e, i) => (
          <li key={e.nombre} data-estado={e.estado} aria-current={e.estado === "actual" ? "step" : undefined}>
            <span className="punto">{e.estado === "hecha" ? <Icono nombre="listo" tam={14} /> : i + 1}</span>
            <strong>{e.nombre}</strong>
            <span>{e.detalle}</span>
          </li>
        ))}
      </ol>
      <div className={`turno ${acciones.length > 0 ? "turno-tuyo" : ""}`} role="status">
        <Icono nombre={leToca ? "reloj" : "listo"} tam={20} />
        <div>
          <strong>{acciones.length > 0 ? "Es tu turno" : leToca ? `Le toca a ${leToca}` : est === "Pagada" ? "Factura pagada" : "Factura rechazada"}</strong>
          <span>
            {acciones.length > 0 ? "Revisa el hallazgo y decide abajo. Tu decisión queda en el historial con tu nombre."
              : leToca ? "No tienes acciones en esta factura con tu rol." : "Ya no hay nada que decidir. El historial queda abajo."}
          </span>
        </div>
      </div>
      <div className="columnas">
        <Panel titulo="Hallazgo" style={{ flex: "3 1 520px" }} nota={<>{v && <span className="marca-urgente">{marcaViaUrgente(f.flujo)}</span>} <Sello palabra={f.flujo.estado} /></>}>
          <p style={{ margin: "0 0 8px", fontSize: 18, fontWeight: 600 }}>{principal ? principal.dato : "Sin alertas: pasó sola a pago."}</p>
          <dl className="pares">
            <div><dt>Proveedor</dt><dd><Link href={`/proveedores/${f.proveedor}`}>{nombreProveedor(f.proveedor)}</Link> <Sem palabra={prov?.semaforo ?? "—"} /></dd></div>
            <div><dt>Asignado al proveedor en {f.rubro}</dt><dd><Cop v={asignado} /></dd></div>
            <div><dt>Facturado</dt><dd><span className="mono">{f.cantidad.toLocaleString("es-CO")}</span> × <Cop v={f.precioUnitario} /> = <Cop v={ev.valor} /></dd></div>
            <div><dt>Referencia ({ref?.item})</dt><dd><Cop v={ref?.precio ?? 0} /> por {ref?.unidad}</dd></div>
            <div><dt>Recibido en terreno</dt><dd>{f.recibido ? <><span className="mono">{f.cantidadRecibida}</span> de <span className="mono">{f.cantidad}</span></> : "Sin constancia"}</dd></div>
            <div><dt>CUFE</dt><dd className="mono" style={{ fontSize: 12, wordBreak: "break-all" }}>{f.cufe}</dd></div>
            <div><dt>Firmas para liberar</dt><dd>{firmasQueFaltan} · no quien cargó</dd></div>
          </dl>
          {motivos.length > 0 && (
            <div className="tabla-caja"><div className="tabla-desliza"><table className="tabla" style={{ border: 0, marginTop: 10 }}>
              <thead><tr><th>Regla</th><th>Dato</th><th>Fuente</th><th className="num">Puntos</th></tr></thead>
              <tbody>
                {motivos.map((m) => (
                  <tr key={m.alerta}><td><strong>{m.nombre}</strong></td><td>{m.dato}</td><td className="sec">{m.fuente}</td><td className="num mono">+{m.puntos}</td></tr>
                ))}
              </tbody>
              <tfoot><tr><td colSpan={3}>Puntaje (máximo 100). Verde con 0, ámbar de 1 a {parametros.puntaje_rojo - 1}, rojo desde {parametros.puntaje_rojo}.</td><td className="num mono">{ev.puntaje}</td></tr></tfoot>
            </table></div></div>
          )}
        </Panel>

        <Panel titulo="Verificación paso a paso" style={{ flex: "2 1 360px" }}>
          <ol className="pasos-num">
            {pasos.map((p, i) => (
              <li key={i}><span>{p.texto}</span>{p.tono ? <span className={`sem sem-${p.tono}`}>{p.resultado}</span> : <span className="sec">{p.resultado}</span>}</li>
            ))}
          </ol>
          <p className="sec" style={{ fontSize: 12, margin: "8px 0 0" }}>La urgencia no borra la alerta. Nada se decide solo: el motor propone y una persona firma.</p>
        </Panel>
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
        <h2 style={{ margin: 0 }}>Decisión</h2>
        {firma1 && <div className="aviso">Firma 1 de 2 de {nombreUsuario(firma1.revisa)}: «{firma1.justificacion}». Falta la firma de pagos.</div>}
        {acciones.length === 0 ? (
          <p className="sec" style={{ margin: 0 }}>
            {!usuario ? "Entra con un rol para actuar." : leToca ? `Ahora le toca a ${leToca}.` : "Esta factura ya no admite decisiones."}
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
            <dl className="efectos" aria-label="Qué hace cada opción">
              {acciones.map((a) => <div key={a.texto}><dt>{a.texto}</dt><dd>{a.efecto}</dd></div>)}
            </dl>
          </>
        )}
        {error && <div className="error" role="alert">{error}</div>}
        {hecho && <div className="aviso" role="status" style={{ color: "var(--verde)", background: "var(--verde-fondo)" }}>{hecho}</div>}
      </section>

      <section className="panel">
        <h2>Historial</h2>
        {historial.length === 0 ? <p className="sec" style={{ margin: 0 }}>Cargada por {nombreUsuario(f.flujo.cargadaPor)}. Sin decisiones todavía.</p> : (
          <div className="tabla-caja"><div className="tabla-desliza"><table className="tabla" style={{ border: 0 }}>
            <thead><tr><th>Cuándo</th><th>Quién</th><th>Acción</th><th>Nota</th></tr></thead>
            <tbody>
              {historial.map((d, i) => (
                <tr key={i}><td className="mono">{d.cuando.slice(0, 19).replace("T", " ")}</td><td>{nombreUsuario(d.quien)}</td><td>{d.accion}</td><td>{d.nota}</td></tr>
              ))}
            </tbody>
          </table></div></div>
        )}
        <p className="sec" style={{ fontSize: 12, marginBottom: 0 }}>El historial no se puede editar.</p>
      </section>
    </Pagina>
  );
}
