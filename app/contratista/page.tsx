"use client";
import { Copiable } from "@/components/copiar";
import { useRef, useState } from "react";
import Link from "next/link";
import { Cop, EtqRubro, Pagina, Sem } from "@/components/ui";
import { etapaEnCurso, etapasFactura, leTocaFactura } from "@/lib/demo/etapas";
import { motivosFactura } from "@/lib/demo/explicar";
import { Icono } from "@/components/iconos";
import { useDemo } from "@/lib/demo/estado";
import { HOY_DEMO, item, nombreProveedor, semilla } from "@/lib/demo/datos";
import { useVinculo } from "@/lib/demo/vinculo";
import { FaltaVincular } from "@/components/vinculacion";

const PROVEEDOR = "P06"; // el contratista de la demo

export default function Contratista() {
  const { datos, guardado, cargarFactura } = useDemo();
  const { vinculo } = useVinculo();
  const mias = datos.facturas.filter((f) => f.proveedor === PROVEEDOR).reverse();
  const asignaciones = datos.asignaciones.filter((a) => a.proveedor === PROVEEDOR && a.revision.reservaCupo && a.decisionActual !== "Rechazada");
  const [asig, setAsig] = useState(asignaciones[0]?.id ?? "");
  // Solo los ítems del rubro de la asignación que se cobra (doc 03, §4).
  const itemsDe = (id: string) => semilla.precios.filter((p) => p.rubro === asignaciones.find((x) => x.id === id)?.rubro);
  const items = itemsDe(asig);
  const [codigo, setCodigo] = useState(items[0]?.codigo ?? "");
  const [cantidad, setCantidad] = useState("100");
  const [precio, setPrecio] = useState(String(items[0]?.precio ?? 0));
  const sugerirItem = async () => {
    if (!a) return;
    setSugiriendo(true);
    setSugerencia(null);
    try {
      const r = await fetch("/api/ia/item", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ descripcion, rubro: a.rubro }) });
      const j = (await r.json()) as { ok: boolean; error?: string; sugerencia?: { codigo: string | null; motivo: string } };
      if (j.ok && j.sugerencia?.codigo) {
        const elegido = j.sugerencia.codigo;
        setCodigo(elegido);
        setPrecio(String(item(elegido)?.precio ?? 0));
        setSugerencia({ codigo: elegido, texto: `La IA sugiere ${elegido}: ${j.sugerencia.motivo} Revisa que sea el ítem correcto antes de cargar.` });
      } else {
        setSugerencia({ codigo: null, texto: j.sugerencia?.motivo ?? j.error ?? "No hubo sugerencia. Elige el ítem de la lista." });
      }
    } catch {
      setSugerencia({ codigo: null, texto: "No se pudo consultar la IA. Elige el ítem de la lista." });
    } finally {
      setSugiriendo(false);
    }
  };
  const elegirAsignacion = (id: string) => {
    setSugerencia(null);
    setAsig(id);
    const primero = itemsDe(id)[0];
    setCodigo(primero?.codigo ?? "");
    setPrecio(String(primero?.precio ?? 0));
  };
  const [numero, setNumero] = useState("SM-1001");
  const [cufe, setCufe] = useState("cufe-a7b1");
  const [existe, setExiste] = useState(true);
  // La línea del XML trae una descripción libre; la IA sugiere el ítem de referencia y la persona lo confirma (doc 05).
  const [descripcion, setDescripcion] = useState("");
  const [sugerencia, setSugerencia] = useState<{ texto: string; codigo: string | null } | null>(null);
  const [sugiriendo, setSugiriendo] = useState(false);
  const [creada, setCreada] = useState<string | null>(null);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  // El formulario de carga va en un modal que abre «Cargar factura» (13 dic 2026, a pedido del equipo).
  const modal = useRef<HTMLDialogElement>(null);
  const a = asignaciones.find((x) => x.id === asig);
  const nit = semilla.proveedores.find((p) => p.id === PROVEEDOR)!.nit;
  // Una factura con el mismo número o el mismo CUFE ya cargada: la regla la marca como repetida (docs/03).
  // El formulario no la bloquea, porque la regla es retenerla con su rastro, pero avisa y pide cargarla a propósito.
  const numeroLimpio = numero.trim();
  const cufeLimpio = cufe.trim();
  const yaCargada = datos.facturas.find((f) => (cufeLimpio !== "" && f.cufe === cufeLimpio) || (numeroLimpio !== "" && f.nit === nit && f.numero === numeroLimpio));
  const valor = (Number(cantidad) || 0) * (Number(precio) || 0);
  const falta = !a ? "No tienes una asignación aprobada para facturar."
    : numeroLimpio === "" || cufeLimpio === "" ? "Escribe el número y el CUFE de la factura."
    : valor <= 0 ? "La cantidad y el precio deben ser mayores que cero." : null;
  const cargar = () => {
    if (!a || falta) return;
    const r = cargarFactura({
      fecha: HOY_DEMO, proveedor: PROVEEDOR, nit, numero: numeroLimpio, rubro: a.rubro, item: codigo, cantidad: Number(cantidad) || 0,
      precioUnitario: Number(precio) || 0, municipio: a.municipio, entidad: "UNGRD (coordinador)", cufe: cufeLimpio, asignacion: a.id,
    }, existe);
    setCreada("id" in r ? `${r.id} (${numeroLimpio})` : null);
    // Deja el formulario listo para otra factura: sin número ni CUFE no se puede cargar la misma por un segundo clic.
    if ("id" in r) { setNumero(""); setCufe(""); modal.current?.close(); }
    setErrorCarga("error" in r ? r.error : null);
  };
  // Sin inscripción no hay facturas: el contratista primero vincula su usuario a su empresa (13 dic 2026).
  if (vinculo === undefined) return null;
  if (!vinculo) return (
    <Pagina miga="Mis facturas" titulo="Mis facturas" sub="Primero inscribe tu empresa: sin registro no hay acceso." roles={["contratista"]}>
      <FaltaVincular />
    </Pagina>
  );
  return (
    <Pagina miga="Mis facturas" titulo={`Mis facturas · ${nombreProveedor(PROVEEDOR)}`} sub={<>NIT <Copiable valor={nit} de="NIT" /> (ficticio). Cada factura dice en qué paso va y, si está frenada, por qué. El detalle trae la traza completa.</>} roles={["contratista"]}
      acciones={<button type="button" className="btn" onClick={() => { setCreada(null); modal.current?.showModal(); }}><Icono nombre="facturas" tam={16} />Cargar factura</button>}>
      <dialog ref={modal} className="modal" aria-labelledby="cargar-titulo" onClick={(e) => { if (e.target === e.currentTarget) modal.current?.close(); }}>
      <button type="button" className="modal-cerrar" aria-label="Cerrar" onClick={() => modal.current?.close()}><Icono nombre="cerrar" tam={18} /></button>
      <section className="panel pila" style={{ gap: 12 }}>
        <div className="panel-cabeza">
          <h2 style={{ margin: 0 }} id="cargar-titulo">Cargar factura</h2>
          <p className="sec" style={{ margin: 0, fontSize: 13 }}>En la aplicación se sube el XML o se escribe el CUFE y Centinela llena el resto desde la DIAN. En esta demo se escriben los datos.</p>
        </div>
        <div className="fila" style={{ flexWrap: "wrap", gap: 12 }}>
          <label className="campo">Asignación<select value={asig} onChange={(e) => elegirAsignacion(e.target.value)}>{asignaciones.map((x) => <option key={x.id} value={x.id}>{x.id} · {x.rubro} · {x.municipio}{x.decisionActual === "En revisión" ? " · en revisión" : ""}</option>)}</select></label>
          <label className="campo" style={{ flex: "1 1 260px" }}>Descripción en la factura<input value={descripcion} maxLength={300} onChange={(e) => setDescripcion(e.target.value)} placeholder="Como viene en la línea del XML" /></label>
          <button type="button" className="btn btn-sec" style={{ alignSelf: "flex-end" }} onClick={sugerirItem} disabled={sugiriendo || descripcion.trim().length < 3 || !a}>{sugiriendo ? "Buscando…" : "Sugerir ítem con IA"}</button>
          {sugerencia && <p className="sec" role="status" style={{ flexBasis: "100%", margin: 0, fontSize: 13 }}>{sugerencia.texto}</p>}
          <label className="campo">Ítem<select value={codigo} onChange={(e) => { setSugerencia(null); setCodigo(e.target.value); setPrecio(String(item(e.target.value)?.precio ?? 0)); }}>{items.map((p) => <option key={p.codigo} value={p.codigo}>{p.codigo} · {p.item}</option>)}</select></label>
          <label className="campo">Cantidad<input className="mono" value={cantidad} onChange={(e) => setCantidad(e.target.value.replace(/\D/g, ""))} style={{ width: 90, textAlign: "right" }} /></label>
          <label className="campo">Precio unitario (COP)<input className="mono" value={precio} onChange={(e) => setPrecio(e.target.value.replace(/\D/g, ""))} style={{ width: 120, textAlign: "right" }} /></label>
          <label className="campo">Número<input className="mono" value={numero} onChange={(e) => { setNumero(e.target.value); setCreada(null); }} style={{ width: 110 }} required aria-describedby={yaCargada ? "aviso-repetida" : undefined} /></label>
          <label className="campo">CUFE<input className="mono" value={cufe} onChange={(e) => { setCufe(e.target.value); setCreada(null); }} style={{ width: 130 }} required aria-describedby={yaCargada ? "aviso-repetida" : undefined} /></label>
          {a?.decisionActual === "En revisión" && <p className="aviso" style={{ flexBasis: "100%", margin: 0 }}>La asignación {a.id} está en revisión porque tu empresa tiene alertas: puedes facturarla, pero no se paga hasta que control interno la apruebe.</p>}
          <label className="campo" style={{ justifyContent: "flex-end" }}><span><input type="checkbox" checked={existe} onChange={(e) => setExiste(e.target.checked)} /> Respuesta de la DIAN (demo): el CUFE existe</span></label>
        </div>
        <div className="fila" style={{ alignItems: "center" }}>
          <span>Valor: <Cop v={valor} /> · referencia <Cop v={item(codigo)?.precio ?? 0} /> por {item(codigo)?.unidad}</span>
          <button className={yaCargada ? "btn btn-sec" : "btn"} style={{ marginLeft: "auto" }} onClick={cargar} disabled={falta !== null} aria-describedby={falta ? "falta-carga" : undefined}>{yaCargada ? "Cargar como repetida" : "Cargar"}</button>
        </div>
        {yaCargada && (
          <div className="aviso" id="aviso-repetida" role="status">
            <strong>Esta factura ya está cargada como {yaCargada.id}</strong> ({yaCargada.cufe === cufeLimpio ? "mismo CUFE" : "mismo número"}). Si la cargas otra vez entra como repetida y queda retenida hasta que la revisen. Cambia el número y el CUFE si es otra factura.
          </div>
        )}
        {falta && <p className="sec" id="falta-carga" style={{ margin: 0, fontSize: 13 }}>{falta}</p>}
        {errorCarga && <div className="error" role="alert">{errorCarga}</div>}
      </section>
      </dialog>
      {creada && <div className="aviso" role="status" style={{ color: "var(--verde)", background: "var(--verde-fondo)" }}>Cargada como {creada}. Abajo ves en qué paso va. «Cargar factura» abre el formulario para otra.</div>}
      <h2 style={{ margin: "8px 0 0" }}>Mis facturas cargadas</h2>
      <p className="sec" style={{ margin: 0 }}>Un renglón por factura, con lo esencial. Abre el detalle para ver la traza completa: cada revisión, quién decidió y en qué estado está hoy.</p>
      <div className="tabla-caja"><div className="tabla-desliza" tabIndex={0} role="group" aria-label="Tabla: se desliza con las flechas si no cabe"><table className="tabla tabla-apilable" aria-label="Mis facturas cargadas">
        <thead><tr><th>Factura</th><th>Ítem</th><th className="num">Valor</th><th>Estado</th><th>En qué va</th><th>Qué la frena</th><th><span className="solo-lector">Detalle</span></th></tr></thead>
        <tbody>
          {mias.map((f) => {
            const firmada = guardado.liberaciones.some((l) => l.factura === f.id);
            const etapas = etapasFactura(f, firmada);
            const { etapa, paso } = etapaEnCurso(etapas);
            const toca = leTocaFactura(f, firmada);
            const motivos = motivosFactura(f, datos).sort((x, y) => y.puntos - x.puntos);
            return (
              <tr key={f.id}>
                <td className="celda-titulo"><Link href={`/facturas/${f.id}`} className="ficha">{f.id}</Link> <Copiable valor={f.numero} de="número de factura" /><div className="sec celda-sub mono">{f.fecha}</div></td>
                <td data-titulo="Ítem"><span className="celda-etq">{item(f.item)?.item} <EtqRubro rubro={f.rubro} /></span></td>
                <td className="num" data-titulo="Valor"><Cop v={f.evaluacion.valor} /></td>
                <td data-titulo="Estado"><Sem palabra={f.flujo.estado} /></td>
                <td data-titulo="En qué va"><span><strong>{etapa.nombre}</strong> <span className="sec">· paso {paso} de {etapas.length}</span><div className="sec celda-sub">{toca ? `Le toca a ${toca}` : etapa.detalle}</div></span></td>
                <td data-titulo="Qué la frena">{motivos.length === 0 ? <span className="sec">Nada: sin alertas</span> : <span>{motivos[0].nombre}{motivos.length > 1 && <span className="sec"> y {motivos.length - 1} más</span>}</span>}</td>
                <td className="celda-accion"><Link href={`/facturas/${f.id}`} className="accion" aria-label={`Ver detalle de la factura ${f.id}`}>Ver detalle<Icono nombre="flecha" tam={14} /></Link></td>
              </tr>
            );
          })}
          {mias.length === 0 && <tr><td colSpan={7} className="sec tabla-vacia">Todavía no has cargado facturas.</td></tr>}
        </tbody>
      </table></div></div>
    </Pagina>
  );
}
