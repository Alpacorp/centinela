"use client";
import { FIRMA_VACIA, FirmaPad } from "@/components/firma";
import Link from "next/link";
import { useRef, useState } from "react";
import { Etiqueta, Pagina } from "@/components/ui";
import { Icono } from "@/components/iconos";
import { useDemo, type FacturaDemo, type FirmasEntrega } from "@/lib/demo/estado";
import { item, nombreProveedor } from "@/lib/demo/datos";
import { cantidadDeLaOrden, compararConteo } from "@/lib/demo/entregas";


export default function Revisor() {
  const { datos, usuario, confirmarEntrega, entregasDeEjemplo } = useDemo();
  const [errorEjemplo, setErrorEjemplo] = useState<string | null>(null);
  const pendientes = datos.facturas.filter((f) => !f.recibido && f.flujo.estado !== "Rechazada");
  const historial = datos.facturas.filter((f) => f.recibido).reverse();
  const [cant, setCant] = useState<Record<string, string>>({});
  const [obs, setObs] = useState<Record<string, string>>({});
  const [firmas, setFirmas] = useState<Record<string, FirmasEntrega>>({});
  const firmasDe = (id: string): FirmasEntrega => firmas[id] ?? { entrega: FIRMA_VACIA, recibe: FIRMA_VACIA };
  const [msg, setMsg] = useState<Record<string, string | null>>({});
  const [confirmada, setConfirmada] = useState<string | null>(null);


  const modal = useRef<HTMLDialogElement>(null);
  const [idx, setIdx] = useState(0);
  const actual = pendientes[Math.min(idx, pendientes.length - 1)];
  const ir = (j: number) => setIdx((j + pendientes.length) % pendientes.length);
  const abrir = (i: number) => { setIdx(i); setConfirmada(null); modal.current?.showModal(); };
  const tarjeta = (f: FacturaDemo) => {
            // Conteo a ciegas: el campo empieza vacío y lo facturado no se ve hasta que el revisor escribe lo que contó.
            const q = cant[f.id] ?? "";
            const contado = q !== "";
            const orden = cantidadDeLaOrden(f, datos.asignaciones);
            const cmp = contado ? compararConteo(Number(q), f.cantidad) : null;
            const falta = cmp?.tipo === "falta";
            const unidad = item(f.item)?.unidad;
            return (
              <section key={f.id} className="celular-entrega pila" style={{ gap: 8 }} aria-label={`Entrega de la factura ${f.id}`}>
                <div><strong>{item(f.item)?.item}</strong> · {f.municipio}</div>
                <div className="sec" style={{ fontSize: 13 }}>{nombreProveedor(f.proveedor)} · factura <span className="mono">{f.id}</span></div>
                {orden
                  ? <div className="celular-esperado"><span>Cantidad esperada · orden <span className="mono">{orden.asignacion}</span></span><strong><span className="mono">{orden.cantidad.toLocaleString("es-CO")}</span> {unidad}</strong></div>
                  : <div className="celular-esperado"><span>Cuenta lo que llegó. Lo facturado se muestra después de tu conteo, para que sea independiente.</span></div>}
                <label className="campo">Cantidad recibida ({unidad})<input className="mono" inputMode="numeric" value={q} placeholder="Lo que contaste" onChange={(e) => setCant({ ...cant, [f.id]: e.target.value.replace(/\D/g, "") })} style={{ fontSize: 18 }} /></label>
                {cmp?.tipo === "completa" && <p className="sec" role="status" style={{ margin: 0, fontSize: 13 }}>Coincide con lo facturado: <span className="mono">{f.cantidad.toLocaleString("es-CO")}</span> {unidad}.</p>}
                {cmp?.tipo === "sobra" && <p className="sec" role="status" style={{ margin: 0, fontSize: 13 }}>Contaste <span className="mono">{cmp.diferencia.toLocaleString("es-CO")}</span> más de lo facturado (<span className="mono">{f.cantidad.toLocaleString("es-CO")}</span>). Revisa el conteo: no se puede confirmar más de lo facturado.</p>}
                {falta && cmp && (
                  <div className="celular-falta" role="status">
                    <Icono nombre="alerta" tam={18} />
                    <span><strong>No llegó lo facturado: faltan <span className="mono">{cmp.diferencia.toLocaleString("es-CO")}</span> {unidad}.</strong> Llegaron <span className="mono">{Number(q).toLocaleString("es-CO")}</span> de <span className="mono">{f.cantidad.toLocaleString("es-CO")}</span>. Escribe qué pasó: la factura pasa a revisión y no se paga lo que no llegó.</span>
                  </div>
                )}
                {falta && <label className="campo">Observación (obligatoria si falta algo)<textarea rows={2} value={obs[f.id] ?? ""} onChange={(e) => setObs({ ...obs, [f.id]: e.target.value })} /></label>}
                <fieldset className="firmas">
                  <legend>Firmas del acta <span className="mono">{1 + Number(!!firmasDe(f.id).entrega.nombre.trim()) + Number(!!firmasDe(f.id).recibe.nombre.trim())} de 3</span></legend>
                  <p className="sec firmas-nota">Se necesitan las tres firmas. Quien firma por el proveedor entrega; no puede firmar el recibido.</p>
                  <div className="firma firma-propia">
                    <span className="campo">Revisor · tu firma</span>
                    <div className="firma-aplicada"><Icono nombre="listo" tam={16} /><span><strong>{usuario?.nombre}</strong><span className="sec">Tu firma guardada se aplica al confirmar, con la fecha y la hora.</span></span></div>
                  </div>
                  <FirmaPad rotulo="Proveedor · representante en el sitio" pista="Nombre de quien entrega" valor={firmasDe(f.id).entrega} onCambio={(v) => setFirmas({ ...firmas, [f.id]: { ...firmasDe(f.id), entrega: v } })} />
                  <FirmaPad rotulo="Comunidad · quien recibe" pista="Nombre de quien recibe" valor={firmasDe(f.id).recibe} onCambio={(v) => setFirmas({ ...firmas, [f.id]: { ...firmasDe(f.id), recibe: v } })} />
                </fieldset>
                <p className="sec" style={{ fontSize: 12, margin: 0 }}>La foto con hora y ubicación se toma desde el celular. En esta demo no hay cámara.</p>
                <button className="btn" style={{ justifyContent: "center", padding: "10px" }} disabled={!contado || cmp?.tipo === "sobra" || !firmasDe(f.id).entrega.nombre.trim() || !firmasDe(f.id).recibe.nombre.trim()} aria-describedby={`falta-firma-${f.id}`} onClick={() => confirmar(f, q)}>Firmar y generar el acta</button>
                {(!firmasDe(f.id).entrega.nombre.trim() || !firmasDe(f.id).recibe.nombre.trim()) && <p id={`falta-firma-${f.id}`} className="sec" style={{ fontSize: 12.5, margin: 0 }}>Para generar el acta faltan firmas: la del representante del proveedor y la de quien recibe. El acta no se puede editar.</p>}
                {msg[f.id] && <div className="error" role="alert">{msg[f.id]}</div>}
              </section>
            );
  };

  const confirmar = (f: FacturaDemo, q: string) => {
    const e = confirmarEntrega(f.id, Number(q), obs[f.id] ?? "", firmasDe(f.id));
    setMsg({ ...msg, [f.id]: e });
    setConfirmada(e ? null : f.id);
  };


  return (
    <Pagina titulo="Mis entregas" sub="Confirma lo que llegó. Lo confirmado no se edita: queda como constancia en tu historial." roles={["revisor"]}
      acciones={<Link className="btn btn-sec" href="/revisor/historial">Historial de mis revisiones<span className="conteo">{historial.length}</span></Link>}>
      <section className="pila" aria-labelledby="por-confirmar" style={{ gap: 12 }}>
        <div className="barra-lista">
          <h2 id="por-confirmar" style={{ margin: 0 }}>Por confirmar <span className="conteo">{pendientes.length}</span></h2>
          <div className="ejemplo-demo">
            <span className="sec">Solo en la demo: simula que un contratista cargó tres facturas.</span>
            <button className="btn btn-sec" onClick={() => setErrorEjemplo(entregasDeEjemplo())}>Traer 3 entregas de ejemplo</button>
          </div>
          {pendientes.length > 0 && <button type="button" className="btn" onClick={() => abrir(0)}>Confirmar en el celular<Icono nombre="flecha" tam={16} /></button>}
        </div>
        {errorEjemplo && <div className="error" role="alert">{errorEjemplo}</div>}
        {confirmada && <div className="aviso" role="status" style={{ color: "var(--verde)", background: "var(--verde-fondo)" }}>Entrega de {confirmada} confirmada. Ya está en tu historial.</div>}
        {pendientes.length === 0 && <p className="panel" style={{ margin: 0 }}>No tienes entregas por confirmar.</p>}
        {pendientes.length > 0 && (
          <div className="tabla-caja"><div className="tabla-desliza" tabIndex={0} role="group" aria-label="Tabla: se desliza con las flechas si no cabe"><table className="tabla tabla-apilable" aria-label="Entregas por confirmar">
            <thead><tr><th>Factura</th><th>Entrega</th><th>Proveedor</th><th className="num">Según la orden</th><th><span className="solo-lector">Confirmar</span></th></tr></thead>
            <tbody>
              {pendientes.map((f, i) => (
                <tr key={f.id} className="fila-clic" onClick={() => abrir(i)}>
                  <td className="celda-titulo"><span className="ficha">{f.id}</span></td>
                  <td data-titulo="Entrega"><strong>{item(f.item)?.item}</strong><div className="sec celda-sub">{f.municipio}</div></td>
                  <td data-titulo="Proveedor">{nombreProveedor(f.proveedor)}</td>
                  <td className="num" data-titulo="Según la orden">{(() => { const o = cantidadDeLaOrden(f, datos.asignaciones); return o ? <><span className="mono">{o.cantidad.toLocaleString("es-CO")}</span> {item(f.item)?.unidad}</> : <span className="sec">Conteo a ciegas</span>; })()}</td>
                  <td className="celda-accion"><button type="button" className="accion" onClick={(e) => { e.stopPropagation(); abrir(i); }} aria-label={`Confirmar la entrega de ${f.id} en el celular`}>Confirmar<Icono nombre="flecha" tam={14} /></button></td>
                </tr>
              ))}
            </tbody>
          </table></div></div>
        )}
      </section>

      {/* Confirmar en el celular: un modal con un carrusel, una entrega por pantalla, como se ve en terreno. */}
      <dialog ref={modal} className="modal modal-celular" aria-labelledby="celular-titulo" onClick={(e) => { if (e.target === e.currentTarget) modal.current?.close(); }}>
        <button type="button" className="modal-cerrar" aria-label="Cerrar" onClick={() => modal.current?.close()}><Icono nombre="cerrar" tam={18} /></button>
        <h2 id="celular-titulo" className="solo-lector">Confirmar entregas en el celular</h2>
        <div className="celular" role="region" aria-roledescription="carrusel" aria-label="Entregas por confirmar">
          <div className="celular-pantalla">
            <div className="celular-estado mono" aria-hidden="true"><span>10:24</span><span>Centinela</span></div>
            <div className="celular-cabeza">
              <strong>Mis entregas</strong>
              <span className="mono" aria-live="polite">{actual ? `${idx + 1} de ${pendientes.length}` : "Al día"}</span>
            </div>
            <div className="celular-cuerpo">
              {confirmada && <div className="aviso" role="status" style={{ color: "var(--verde)", background: "var(--verde-fondo)" }}>Entrega de {confirmada} confirmada. Quedó en tu historial.</div>}
              {actual ? tarjeta(actual) : <p className="sec" style={{ margin: 0 }}>No te quedan entregas por confirmar.</p>}
            </div>
          </div>
        </div>
        {pendientes.length > 1 && (
          <div className="carrusel-nav">
            <button type="button" className="btn btn-sec" onClick={() => ir(idx - 1)}><Icono nombre="atras" tam={16} />Anterior</button>
            <ol className="carrusel-puntos" aria-label="Elegir entrega">
              {pendientes.map((f, i) => <li key={f.id}><button type="button" aria-label={`Entrega ${i + 1}: ${f.id}`} aria-current={i === idx ? "step" : undefined} onClick={() => setIdx(i)} /></li>)}
            </ol>
            <button type="button" className="btn btn-sec" onClick={() => ir(idx + 1)}>Siguiente<Icono nombre="flecha" tam={16} /></button>
          </div>
        )}
      </dialog>

      <section className="panel whatsapp" aria-labelledby="por-whatsapp">
        <div className="whatsapp-cabeza panel-cabeza">
          <h2 id="por-whatsapp" style={{ margin: 0 }}>Sin señal en terreno: reporte por WhatsApp</h2>
          <Etiqueta tono="cielo">En la hoja de ruta · aún no conectado</Etiqueta>
        </div>
        <p style={{ margin: 0 }}>
          En una emergencia la conexión falla. Por eso este rol también podrá reportar la entrega por WhatsApp, sin abrir la plataforma. WhatsApp guarda el mensaje en el celular y lo envía solo cuando vuelve la señal.
        </p>
        <ol className="whatsapp-pasos">
          <li><strong>Escribes al número de Centinela</strong> el código de la factura, la cantidad que llegó y una foto. <span className="whatsapp-mensaje mono">F18 100 completa</span></li>
          <li><strong>El mensaje espera en tu celular</strong> si no hay señal, y sale cuando vuelve. No tienes que reintentar.</li>
          <li><strong>Centinela lo convierte en la confirmación</strong>, con la hora y la ubicación del mensaje, y te responde si quedó completa o con novedad.</li>
        </ol>
        <p className="sec" style={{ margin: 0, fontSize: 13 }}>
          Lo que llega por WhatsApp entra con las mismas reglas que aquí: queda en este historial, no se edita y, si llegó menos, la factura pasa a revisión.
        </p>
      </section>

    </Pagina>
  );
}
