"use client";
import { Copiable } from "@/components/copiar";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useRef, useState } from "react";
import { useTituloPestana } from "@/components/titulo-pestana";
import { Cop, Etiqueta, Pagina, Panel, Sello, Sem, palabraVisible } from "@/components/ui";
import { etiquetaAccion } from "@/lib/demo/etiquetas";
import { INICIO_ROL, useDemo, type AccionFactura } from "@/lib/demo/estado";
import { cargadaPor, nombreDeUsuario } from "@/lib/demo/usuarios";
import { etapasFactura, leTocaFactura } from "@/lib/demo/etapas";
import { Icono } from "@/components/iconos";
import { motivosFactura } from "@/lib/demo/explicar";
import { Ayuda } from "@/components/ayuda";
import { item, nombreProveedor, parametros } from "@/lib/demo/datos";
import { marcaViaUrgente, venceViaUrgente } from "@/lib/reglas";
import { porGirar } from "@/lib/demo/resumen";
import { ResumenIa } from "@/components/resumen-ia";

const cop = (v: number) => new Intl.NumberFormat("es-CO").format(v);

const nombreUsuario = (id: string) => nombreDeUsuario(id, nombreProveedor);

export default function Detalle() {
  const { id } = useParams<{ id: string }>();
  const { datos, usuario, guardado, facturaAccion } = useDemo();
  const [nota, setNota] = useState("");
  const campoNota = useRef<HTMLTextAreaElement>(null);
  const [porConfirmar, setPorConfirmar] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hecho, setHecho] = useState<string | null>(null);
  useTituloPestana(`Expediente ${id} · Centinela`);
  const f = datos.facturas.find((x) => x.id === id);
  if (!f) return <Pagina titulo="Factura no encontrada"><Link href="/facturas">Volver a facturas</Link></Pagina>;
  // Un contratista solo ve las facturas de su empresa.
  if (usuario?.rol === "contratista" && usuario.id !== cargadaPor(f.proveedor)) {
    return <Pagina titulo="Esta factura no es de tu empresa"><p>Solo puedes consultar las facturas que cargó tu empresa.</p><Link href="/contratista">Volver a mis facturas</Link></Pagina>;
  }

  const ev = f.evaluacion;
  // Con una entrega parcial se gira solo lo recibido; la diferencia queda como nota crédito pendiente.
  const giro = porGirar(f);
  const girado = f.flujo.girado;
  // La asignación que cobra: mientras no esté Aprobada, la factura no se paga (doc 03, §4).
  const asignacion = f.asignacion ? datos.asignaciones.find((x) => x.id === f.asignacion) : undefined;
  const esperaAsignacion = asignacion && asignacion.decisionActual !== "Aprobada" ? asignacion : undefined;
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
    setPorConfirmar(null);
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
    if (!firma1) acciones.push({ texto: "Liberar (firma 1 de 2)", accion: { tipo: "firmar_liberacion", justificacion: nota }, ok: "Firma 1 lista. Falta la de pagos.", efecto: `Pones la primera firma con tu justificación. Sigue retenida hasta que Pagos ponga la segunda${giro.notaCredito > 0 ? `. Por la entrega parcial, al pagar se giran COP ${cop(giro.girar)} y COP ${cop(giro.notaCredito)} quedan como nota crédito pendiente` : ""}.`, primaria: true });
    acciones.push({ texto: "Pedir soporte o nota crédito", accion: { tipo: "soporte", nota }, ok: "Soporte pedido. Queda registrado.", efecto: "Le pides al contratista el documento que falta. La factura no avanza mientras tanto." });
    acciones.push({ texto: "Rechazar", accion: { tipo: "rechazar", nota }, ok: "Rechazada: no consume cupo.", efecto: "La factura no se paga y deja de contar contra lo asignado al proveedor." });
    if (!v) acciones.push({ texto: `Es vital: vía urgente (${parametros.via_urgente_horas} h)`, accion: { tipo: "via_urgente", justificacion: nota }, ok: "Vía urgente activada: pasa a Para pago y otra persona de control interno la revisa.", efecto: `Solo si es vital: se paga ya, la justificación se publica y otra persona de control interno debe revisarla en ${parametros.via_urgente_horas} horas.` });
  }
  if (rol === "pagos" && firma1 && f.flujo.estado === "Retenida") {
    acciones.push({ texto: "Liberar (firma 2 de 2)", accion: { tipo: "firmar_liberacion", justificacion: nota }, ok: "Liberada con dos firmas: pasa a Para pago.", efecto: `Es la segunda firma, con tu propia nota: la factura sale de Retenida y pasa a Para pago${giro.notaCredito > 0 ? `. Se girarán COP ${cop(giro.girar)}, solo lo recibido` : ""}.`, primaria: true });
  }
  if (rol === "pagos" && f.flujo.estado === "Para pago" && !esperaAsignacion) {
    acciones.push({
      texto: "Registrar pago", accion: { tipo: "pagar" },
      ok: `Pago registrado: ${cop(giro.girar)} pesos girados a ${nombreProveedor(f.proveedor)}${giro.notaCredito > 0 ? `; queda pendiente una nota crédito por ${cop(giro.notaCredito)} pesos` : ""}. La factura quedó Pagada y el tablero público ya lo muestra.`,
      efecto: giro.notaCredito > 0
        ? `Registra el giro de COP ${cop(giro.girar)}: solo lo recibido en terreno (${f.cantidadRecibida} de ${f.cantidad}). Los COP ${cop(giro.notaCredito)} que faltan quedan como nota crédito pendiente.`
        : "Registra el giro: suma a lo pagado y cambia el tablero público.",
      primaria: true,
    });
  }
  const pideNota = acciones.some((a) => a.accion.tipo !== "pagar");
  // Las reglas rechazan estas acciones sin nota (doc 03, §6): se avisa antes de confirmar, no después.
  const CON_NOTA = new Set(["aprobar", "soporte", "rechazar", "firmar_liberacion", "via_urgente"]);
  const faltaNota = (texto: string) => {
    const a = acciones.find((x) => x.texto === texto);
    return !!a && CON_NOTA.has(a.accion.tipo) && !nota.trim();
  };

  const prov = datos.proveedores.find((x) => x.id === f.proveedor);
  const principal = motivos.slice().sort((a, b) => b.puntos - a.puntos)[0];
  const firmasQueFaltan = f.flujo.estado === "Retenida" ? (firma1 ? "1 de 2: falta pagos" : "0 de 2: control interno y pagos") : f.flujo.estado === "En revisión" ? "1: control interno" : "Ninguna";
  const pasos: { texto: React.ReactNode; resultado: string; tono?: "rojo" | "ambar" }[] = [
    { texto: <>Factura cargada por {nombreUsuario(f.flujo.cargadaPor)}</>, resultado: "Hecho" },
    { texto: <>CUFE en la DIAN <span className="sec">(simulado)</span></>, resultado: ev.alertas.noExisteDian ? "No existe" : "Existe", tono: ev.alertas.noExisteDian ? "rojo" : undefined },
    { texto: <>Emisor <Copiable valor={f.nit} de="NIT" /> = proveedor asignado</>, resultado: "Coincide" },
    { texto: "Proveedor en RUES, SECOP, Procuraduría y SIGEP", resultado: prov ? palabraVisible(prov.semaforo) : "—", tono: prov?.semaforo === "Rojo" ? "rojo" : prov?.semaforo === "Amarillo" ? "ambar" : undefined },
    { texto: <>Precio frente a la referencia</>, resultado: ev.alertas.sobreprecio ? "Por encima" : "Dentro", tono: ev.alertas.sobreprecio ? "ambar" : undefined },
    { texto: "Cuadre: facturado ≤ asignado ≤ tope", resultado: ev.alertas.superaAsignado ? "Supera" : "Cuadra", tono: ev.alertas.superaAsignado ? "rojo" : undefined },
    { texto: "Entrega confirmada en terreno", resultado: !f.recibido ? "Sin constancia" : ev.alertas.entregaParcial ? "Parcial" : "Completa", tono: !f.recibido ? "ambar" : ev.alertas.entregaParcial ? "ambar" : undefined },
    { texto: <>Puntaje <span className="mono">{ev.puntaje}</span> por reglas fijas</>, resultado: palabraVisible(ev.semaforo), tono: ev.semaforo === "Rojo" ? "rojo" : ev.semaforo === "Ámbar" ? "ambar" : undefined },
    { texto: "Resultado del giro", resultado: f.flujo.estado, tono: f.flujo.estado === "Retenida" ? "rojo" : f.flujo.estado === "En revisión" ? "ambar" : undefined },
  ];

  // Etapas de la factura, de la carga al pago, y a quién le toca ahora.
  const est = f.flujo.estado;
  const etapas = etapasFactura(f, Boolean(firma1));
  const leToca = leTocaFactura(f, Boolean(firma1));
  const volver = rol === "pagos" ? { href: "/pagos", texto: "pendientes" } : rol === "control_interno" ? { href: "/pendientes", texto: "pendientes" }
    : rol === "contratista" ? { href: "/contratista", texto: "mis facturas" } : rol === "revisor" ? { href: "/revisor", texto: "mis entregas" } : { href: "/facturas", texto: "facturas" };

  return (
    <Pagina folio={`folio ${f.id}`} miga={`Expediente ${f.id}`}
      titulo={<>Expediente {f.id} <Sem palabra={ev.semaforo} puntaje={ev.puntaje} /><Ayuda de="Riesgo de la factura"
        texto={`Puntos que suman las alertas de la revisión automática, de 0 a ${parametros.puntaje_maximo}. Desde ${parametros.puntaje_rojo} puntos queda en rojo y se retiene hasta tener dos firmas.`} /></>}
      sub={<>{nombreProveedor(f.proveedor)} · <Copiable valor={f.numero} de="número de factura" /> · {f.fecha} · {f.rubro} · {f.municipio} · {f.entidad}</>}
      acciones={<Link className="btn btn-sec" href={volver.href}><Icono nombre="atras" tam={16} />Volver a {volver.texto}</Link>}
    >
      <ol className="etapas" aria-label="Etapas de la factura" tabIndex={0}>
        {etapas.map((e, i) => (
          <li key={e.nombre} data-estado={e.estado} aria-current={e.estado === "actual" ? "step" : undefined}>
            <span className="punto">{e.estado === "hecha" ? <Icono nombre="listo" tam={14} /> : i + 1}</span>
            <strong>{e.nombre}<Ayuda de={e.nombre} texto={e.ayuda} /></strong>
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
          {motivos.length > 0 && est !== "Pagada" && est !== "Rechazada" && (
            <span className="turno-escala">
              Cada alerta suma puntos de riesgo, de 0 a <span className="mono">{parametros.puntaje_maximo}</span>. Esta factura suma <strong className="mono">{ev.puntaje}</strong>
              {est === "Retenida" ? <>: desde <span className="mono">{parametros.puntaje_rojo}</span> se retiene y solo sale con dos firmas de personas distintas.</> : est === "En revisión" ? <>: queda en revisión hasta que control interno decida.</> : "."}
            </span>
          )}
          {motivos.length > 0 && est !== "Pagada" && est !== "Rechazada" && (
            <div className="turno-porque">
              <span className="turno-rotulo">{est === "Para pago" ? "Tuvo estas alertas" : `Está ${est === "Retenida" ? "retenida" : "en revisión"} por ${motivos.length === 1 ? "esta alerta" : `estas ${motivos.length} alertas`}`}, de la que más pesa a la que menos</span>
              <ul className={`hallazgos hallazgos-${est === "Retenida" ? "rojo" : "ambar"}`}>
                {motivos.slice().sort((a, b) => b.puntos - a.puntos).map((m) => (
                  <li key={m.alerta}>
                    <div className="hallazgo-cabeza">
                      <strong>{m.nombre}</strong>
                      {m.puntos > 0 && <span className="hallazgo-puntos"><span className="mono">+{m.puntos}</span> puntos de riesgo</span>}
                    </div>
                    <p className="hallazgo-dato"><span className="hallazgo-rotulo">Qué se encontró</span>{m.dato}</p>
                    <p className="hallazgo-falta"><span className="hallazgo-rotulo">Qué falta</span>{m.falta}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
      <div className="columnas">
        <Panel titulo="Hallazgo" style={{ flex: "3 1 520px" }} nota={<>{v && <span className="marca-urgente">{marcaViaUrgente(f.flujo)}</span>} <Sello palabra={f.flujo.estado} /></>}>
          <p style={{ margin: "0 0 8px", fontSize: 18, fontWeight: 600 }}>{principal ? principal.dato : "Sin alertas: pasó sola a pago."}</p>
          <ResumenIa estado={f.flujo.estado} puntaje={f.evaluacion.puntaje} explicacion={f.evaluacion.explicacion} alertas={motivos} proveedor={nombreProveedor(f.proveedor)} />
          <dl className="pares">
            <div><dt>Proveedor</dt><dd><Link href={`/proveedores/${f.proveedor}`}>{nombreProveedor(f.proveedor)}</Link> <Sem palabra={prov?.semaforo ?? "—"} /></dd></div>
            {asignacion && <div><dt>Asignación que cobra</dt><dd><Link className="ficha" href={`/asignaciones/${asignacion.id}`}>{asignacion.id}</Link> <Cop v={asignacion.monto} /> · <Sem palabra={asignacion.decisionActual} /></dd></div>}
            <div><dt>Asignado al proveedor en {f.rubro}</dt><dd><Cop v={asignado} /></dd></div>
            <div><dt>Facturado</dt><dd><span className="mono">{f.cantidad.toLocaleString("es-CO")}</span> × <Cop v={f.precioUnitario} /> = <Cop v={ev.valor} /></dd></div>
            <div><dt>Referencia ({ref?.item})</dt><dd><Cop v={ref?.precio ?? 0} /> por {ref?.unidad}</dd></div>
            <div><dt>Recibido en terreno</dt><dd>{f.recibido ? <><span className="mono">{f.cantidadRecibida}</span> de <span className="mono">{f.cantidad}</span></> : "Sin constancia"}</dd></div>
            {(giro.notaCredito > 0 || girado !== undefined) && (
              <div><dt>{girado !== undefined ? "Girado" : "Se gira"}</dt><dd><Cop v={girado ?? giro.girar} />{(girado !== undefined ? ev.valor - girado : giro.notaCredito) > 0 && <> · nota crédito pendiente por <Cop v={girado !== undefined ? ev.valor - girado : giro.notaCredito} /></>}</dd></div>
            )}
            <div><dt>CUFE</dt><dd style={{ fontSize: 12, wordBreak: "break-all" }}><Copiable valor={f.cufe} de="CUFE" /></dd></div>
            <div><dt>Firmas para liberar</dt><dd>{firmasQueFaltan} · no quien cargó</dd></div>
          </dl>
          {motivos.length > 0 && (
            <div className="tabla-caja"><div className="tabla-desliza" tabIndex={0} role="group" aria-label="Tabla: se desliza con las flechas si no cabe"><table className="tabla tabla-apilable" style={{ border: 0, marginTop: 10 }}>
              <thead><tr><th>Regla</th><th>Dato</th><th>Fuente</th><th className="num">Puntos</th></tr></thead>
              <tbody>
                {motivos.map((m) => (
                  <tr key={m.alerta}><td className="celda-titulo"><strong>{m.nombre}</strong></td><td data-titulo="Dato">{m.dato}</td><td className="sec" data-titulo="Fuente">{m.fuente}</td><td className="num mono" data-titulo="Puntos">+{m.puntos}</td></tr>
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
          <div className="panel-cabeza">
            <h2>Vía urgente</h2>
          </div>
          <p style={{ margin: 0 }}>
            Activada por {nombreUsuario(v.activadaPor)} · justificación pública: «{v.justificacion}». Debe revisarla otra persona de control interno antes de{" "}
            <span className="mono">{venceViaUrgente(v, parametros).slice(0, 16).replace("T", " ")}</span> UTC.
            {v.resultado && <> Revisada por {nombreUsuario(v.revisadaPor!)}: {v.resultado}{v.nota ? ` («${v.nota}»)` : ""}.</>}
            {f.flujo.recobroPendiente && <strong> Pendiente de recobro.</strong>}
          </p>
        </section>
      )}

      <section className="panel pila" style={{ gap: 10 }}>
        <div className="panel-cabeza">
          <h2 style={{ margin: 0 }}>Decisión</h2>
        </div>
        {esperaAsignacion && (f.flujo.estado === "Para pago" || f.flujo.estado === "Retenida" || f.flujo.estado === "En revisión") && (
          <div className="aviso">La asignación {esperaAsignacion.id} está {esperaAsignacion.decisionActual}: esta factura no se paga hasta que control interno la apruebe.</div>
        )}
        {firma1 && <div className="aviso">Firma 1 de 2 de {nombreUsuario(firma1.revisa)}: «{firma1.justificacion}». Falta la firma de pagos.</div>}
        {acciones.length === 0 ? (
          <p className="sec" style={{ margin: 0 }}>
            {!usuario ? "Entra con un rol para actuar." : leToca ? `Ahora le toca a ${leToca}.` : "Esta factura ya no admite decisiones."}
          </p>
        ) : (
          <>
            {pideNota && (
              <label className="campo">Nota o justificación (queda registrada; la de la vía urgente se publica)
                <textarea ref={campoNota} rows={2} value={nota} onChange={(e) => setNota(e.target.value)} aria-describedby={porConfirmar && faltaNota(porConfirmar) ? "falta-nota" : undefined} />
              </label>
            )}
            <div className="fila" style={{ gap: 8, flexWrap: "wrap" }}>
              {acciones.map((a) => (
                <button key={a.texto} className={`btn ${a.primaria ? "" : "btn-sec"}`} aria-expanded={porConfirmar === a.texto} onClick={() => { setPorConfirmar(a.texto); setHecho(null); setError(null); if (faltaNota(a.texto)) setTimeout(() => campoNota.current?.focus(), 0); }}>{a.texto}</button>
              ))}
            </div>
            {acciones.filter((a) => a.texto === porConfirmar).map((a) => (
              <div key={a.texto} className="confirmar" role="group" aria-labelledby="confirmar-titulo">
                <p id="confirmar-titulo"><strong>Vas a: {a.texto}.</strong> {a.efecto} Queda en el historial con tu nombre y no se puede deshacer.</p>
                {faltaNota(a.texto) && <p id="falta-nota" className="aviso-error" style={{ margin: 0 }}>Antes de confirmar, escribe la nota: queda registrada con tu decisión.</p>}
                <div className="fila" style={{ gap: 8, flexWrap: "wrap" }}>
                  <button className="btn" autoFocus={!faltaNota(a.texto)} disabled={faltaNota(a.texto)} aria-describedby={faltaNota(a.texto) ? "falta-nota" : undefined} onClick={() => hacer(a.accion, a.ok)}>Sí, confirmar</button>
                  <button className="btn btn-sec" onClick={() => setPorConfirmar(null)}>Cancelar</button>
                </div>
              </div>
            ))}
            <dl className="efectos" aria-label="Qué hace cada opción">
              {acciones.map((a) => <div key={a.texto}><dt>{a.texto}</dt><dd>{a.efecto}</dd></div>)}
            </dl>
          </>
        )}
        {error && <div className="error" role="alert">{error}</div>}
        {hecho && (
          <div className="aviso-exito" role="status">
            <span className="aviso-exito-icono" aria-hidden="true"><Icono nombre="listo" tam={22} /></span>
            <div><strong>Listo</strong><span>{hecho}</span></div>
            {usuario && <Link className="btn btn-sec btn-chico" href={INICIO_ROL[usuario.rol]}>Volver a lo pendiente</Link>}
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel-cabeza">
          <h2>Historial</h2>
        </div>
        {historial.length === 0 ? <p className="sec" style={{ margin: 0 }}>Cargada por {nombreUsuario(f.flujo.cargadaPor)}. Sin decisiones todavía.</p> : (
          <div className="tabla-caja"><div className="tabla-desliza" tabIndex={0} role="group" aria-label="Tabla: se desliza con las flechas si no cabe"><table className="tabla" style={{ border: 0 }}>
            <thead><tr><th>Cuándo</th><th>Quién</th><th>Acción</th><th>Nota</th></tr></thead>
            <tbody>
              {historial.map((d, i) => (
                <tr key={i}><td className="mono">{d.cuando.slice(0, 19).replace("T", " ")}</td><td>{nombreUsuario(d.quien)}</td><td><Etiqueta tono={etiquetaAccion(d.accion).tono}>{etiquetaAccion(d.accion).texto}</Etiqueta></td><td>{d.nota}</td></tr>
              ))}
            </tbody>
          </table></div></div>
        )}
        <p className="sec" style={{ fontSize: 12, marginBottom: 0 }}>El historial no se puede editar.</p>
      </section>
    </Pagina>
  );
}
