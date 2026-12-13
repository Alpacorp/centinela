"use client";
import { FIRMA_VACIA, FirmaPad } from "@/components/firma";
import Link from "next/link";
import { useState } from "react";
import { Etiqueta, EtqRubro, Filtros, Pagina, Sem, useBusqueda } from "@/components/ui";
import { TablaDatos, type Columna } from "@/components/tabla";
import { Icono } from "@/components/iconos";
import { useDemo, type FacturaDemo, type FirmasEntrega } from "@/lib/demo/estado";
import { item, nombreProveedor } from "@/lib/demo/datos";
import { estadoEntrega, fotosDeEjemplo, type EstadoEntrega } from "@/lib/demo/entregas";

type Filtro = "Todas" | EstadoEntrega;
const QUE_SIGNIFICA: Record<EstadoEntrega, string> = {
  Completa: "Llegó todo lo esperado.",
  "En seguimiento": "Llegó menos y control interno todavía revisa la factura.",
  "Con novedad": "Llegó menos y la factura ya se decidió. La novedad queda en el historial.",
};

export default function Revisor() {
  const { datos, guardado, usuario, confirmarEntrega, entregasDeEjemplo } = useDemo();
  const [errorEjemplo, setErrorEjemplo] = useState<string | null>(null);
  const pendientes = datos.facturas.filter((f) => !f.recibido && f.flujo.estado !== "Rechazada");
  const historial = datos.facturas.filter((f) => f.recibido).reverse();
  const estado = (f: FacturaDemo) => estadoEntrega(f) ?? "Completa";
  const cuenta = (e: EstadoEntrega) => historial.filter((f) => estado(f) === e).length;
  const [cant, setCant] = useState<Record<string, string>>({});
  const [obs, setObs] = useState<Record<string, string>>({});
  const [firmas, setFirmas] = useState<Record<string, FirmasEntrega>>({});
  const firmasDe = (id: string): FirmasEntrega => firmas[id] ?? { entrega: FIRMA_VACIA, recibe: FIRMA_VACIA };
  const [msg, setMsg] = useState<Record<string, string | null>>({});
  const [confirmada, setConfirmada] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<Filtro>("Todas");
  const { coincide, campo } = useBusqueda();

  const lista = historial.filter((f) => filtro === "Todas" || estado(f) === filtro)
    .filter((f) => coincide(f.id, item(f.item)?.item, f.municipio, f.rubro, nombreProveedor(f.proveedor), estado(f)));
  // Una entrega confirmada en esta demo no trae foto: aquí no hay cámara. Las de la hoja traen fotos de ejemplo.
  const fotos = (f: FacturaDemo) => (guardado.entregas[f.id] ? [] : fotosDeEjemplo(f.rubro));
  const recibida = (f: FacturaDemo) => f.cantidadRecibida ?? f.cantidad;

  const confirmar = (f: FacturaDemo, q: string) => {
    const e = confirmarEntrega(f.id, Number(q), obs[f.id] ?? "", firmasDe(f.id));
    setMsg({ ...msg, [f.id]: e });
    setConfirmada(e ? null : f.id);
  };

  const columnas: Columna<FacturaDemo>[] = [
    { id: "factura", titulo: "Factura", ancho: 96, orden: (f) => f.id, celda: (f) => <Link href={`/revisor/${f.id}`} className="ficha">{f.id}</Link> },
    { id: "entrega", titulo: "Entrega", movil: "titulo", orden: (f) => item(f.item)?.item ?? "", celda: (f) => <><strong>{item(f.item)?.item}</strong><div className="sec celda-sub celda-etq">{f.municipio} <EtqRubro rubro={f.rubro} /></div></> },
    { id: "esperado", titulo: "Esperado", num: true, ancho: 110, orden: (f) => f.cantidad, celda: (f) => <span className="mono">{f.cantidad.toLocaleString("es-CO")}</span> },
    { id: "recibido", titulo: "Recibido", num: true, ancho: 110, orden: (f) => recibida(f), celda: (f) => <span className="mono">{recibida(f).toLocaleString("es-CO")}</span> },
    { id: "estado", titulo: "Estado", ancho: 160, orden: (f) => estado(f), celda: (f) => <Sem palabra={estado(f)} /> },
    { id: "firmas", titulo: "Firmas", ancho: 110, ayuda: "El acta de cada entrega lleva tres firmas: la del revisor, la del representante del proveedor en el sitio y la de quien recibe por la comunidad.", celda: () => <span className="firmas-conteo"><Icono nombre="firma" tam={14} /><span className="mono">3 de 3</span></span> },
    { id: "fotos", titulo: "Fotos", num: true, ancho: 80, orden: (f) => fotos(f).length, celda: (f) => <span className="mono">{fotos(f).length}</span> },
    { id: "accion", titulo: "", ancho: 130, movil: "accion", celda: (f) => (
      <Link href={`/revisor/${f.id}`} className="accion" aria-label={`Ver detalle de la entrega ${f.id}`}>Ver detalle<Icono nombre="flecha" tam={14} /></Link>
    ) },
  ];

  return (
    <Pagina titulo="Mis entregas" sub="Confirma lo que llegó y consulta lo que ya revisaste. Lo confirmado no se edita: queda como constancia." roles={["revisor"]}>
      <section className="pila" aria-labelledby="por-confirmar" style={{ gap: 12 }}>
        <div className="barra-lista">
          <h2 id="por-confirmar" style={{ margin: 0 }}>Por confirmar <span className="conteo">{pendientes.length}</span></h2>
          <div className="ejemplo-demo">
            <span className="sec">Solo en la demo: simula que un contratista cargó tres facturas.</span>
            <button className="btn btn-sec" onClick={() => setErrorEjemplo(entregasDeEjemplo())}>Traer 3 entregas de ejemplo</button>
          </div>
        </div>
        {errorEjemplo && <div className="error" role="alert">{errorEjemplo}</div>}
        {confirmada && <div className="aviso" role="status" style={{ color: "var(--verde)", background: "var(--verde-fondo)" }}>Entrega de {confirmada} confirmada. Ya está en tu historial, abajo.</div>}
        {pendientes.length === 0 && <p className="panel" style={{ margin: 0 }}>No tienes entregas por confirmar.</p>}
        <div className="entregas-pendientes">
          {pendientes.map((f) => {
            const q = cant[f.id] ?? String(f.cantidad);
            const falta = Number(q) < f.cantidad;
            return (
              <section key={f.id} className="panel pila" style={{ gap: 8 }} aria-label={`Entrega de la factura ${f.id}`}>
                <div><strong>{item(f.item)?.item}</strong> · {f.municipio}</div>
                <div className="sec" style={{ fontSize: 13 }}>{nombreProveedor(f.proveedor)} · factura <span className="mono">{f.id}</span> · esperado <span className="mono">{f.cantidad.toLocaleString("es-CO")}</span> {item(f.item)?.unidad}</div>
                <label className="campo">Cantidad recibida<input className="mono" inputMode="numeric" value={q} onChange={(e) => setCant({ ...cant, [f.id]: e.target.value.replace(/\D/g, "") })} style={{ fontSize: 18 }} /></label>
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
                <button className="btn" style={{ justifyContent: "center", padding: "10px" }} disabled={!firmasDe(f.id).entrega.nombre.trim() || !firmasDe(f.id).recibe.nombre.trim()} aria-describedby={`falta-firma-${f.id}`} onClick={() => confirmar(f, q)}>Firmar y generar el acta</button>
                {(!firmasDe(f.id).entrega.nombre.trim() || !firmasDe(f.id).recibe.nombre.trim()) && <p id={`falta-firma-${f.id}`} className="sec" style={{ fontSize: 12.5, margin: 0 }}>Para generar el acta faltan firmas: la del representante del proveedor y la de quien recibe. El acta no se puede editar.</p>}
                {msg[f.id] && <div className="error" role="alert">{msg[f.id]}</div>}
              </section>
            );
          })}
        </div>
      </section>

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

      <section className="pila" aria-labelledby="historial" style={{ gap: 12 }}>
        <div>
          <h2 id="historial" style={{ margin: 0 }}>Historial de mis revisiones</h2>
          <p className="sec" style={{ margin: "4px 0 0" }}>Solo consulta. Abre el detalle para ver las firmas, las fotos, la observación y en qué va la factura.</p>
        </div>
        <div className="barra-lista">
          <Filtros valor={filtro} onCambio={setFiltro} opciones={[
            { id: "Todas", texto: "Todas", n: historial.length },
            { id: "Completa", texto: "Completas", n: cuenta("Completa") },
            { id: "En seguimiento", texto: "En seguimiento", n: cuenta("En seguimiento") },
            { id: "Con novedad", texto: "Con novedad", n: cuenta("Con novedad") },
          ]} />
          {campo("Buscar por factura, entrega, municipio o proveedor")}
        </div>
        <ul className="clave clave-barras" aria-label="Qué significa cada estado">
          {(Object.keys(QUE_SIGNIFICA) as EstadoEntrega[]).map((e) => <li key={e}><Sem palabra={e} />&nbsp;{QUE_SIGNIFICA[e]}</li>)}
        </ul>

        <TablaDatos filas={lista} columnas={columnas} clave={(f) => f.id} rotulo="Historial de mis revisiones" porPagina={8} vacio="Ninguna entrega coincide." />
      </section>
    </Pagina>
  );
}
