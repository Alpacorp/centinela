"use client";
import { useState } from "react";
import { Cop, Pagina, Sem } from "@/components/ui";
import { useDemo, type FacturaDemo } from "@/lib/demo/estado";
import { HOY_DEMO, item, nombreProveedor, semilla } from "@/lib/demo/datos";

const PROVEEDOR = "P06"; // el contratista de la demo

function Pasos({ f }: { f: FacturaDemo }) {
  const e = f.flujo.estado;
  const pasos: [string, boolean | null][] = [
    ["Cargada", true],
    ["Verificada en la DIAN", !f.evaluacion.alertas.noExisteDian],
    ["Precio y cupo", !f.evaluacion.alertas.sobreprecio && !f.evaluacion.alertas.superaAsignado],
    ["Recibido en terreno", f.recibido ? !f.evaluacion.alertas.entregaParcial : null],
    ["Para pago", e === "Para pago" || e === "Pagada" ? true : e === "Retenida" || e === "Rechazada" ? false : null],
    ["Pagada", e === "Pagada" ? true : null],
  ];
  return (
    <ol className="fila" style={{ listStyle: "none", padding: 0, margin: 0, gap: 6, flexWrap: "wrap" }}>
      {pasos.map(([n, ok]) => (
        <li key={n} className={`sem ${ok === true ? "sem-verde" : ok === false ? "sem-rojo" : "sem-neutro"}`}
          title={ok === true ? "Hecho" : ok === false ? "Frenado" : "Pendiente"}>{ok === false ? `${n}: no` : n}</li>
      ))}
    </ol>
  );
}

export default function Contratista() {
  const { datos, cargarFactura } = useDemo();
  const mias = datos.facturas.filter((f) => f.proveedor === PROVEEDOR).reverse();
  const asignaciones = datos.asignaciones.filter((a) => a.proveedor === PROVEEDOR && a.revision.reservaCupo && a.decisionActual !== "Rechazada");
  const items = semilla.precios.filter((p) => asignaciones.some((a) => a.rubro === p.rubro));
  const [asig, setAsig] = useState(asignaciones[0]?.id ?? "");
  const [codigo, setCodigo] = useState(items[0]?.codigo ?? "");
  const [cantidad, setCantidad] = useState("100");
  const [precio, setPrecio] = useState(String(items[0]?.precio ?? 0));
  const [numero, setNumero] = useState("SM-1001");
  const [cufe, setCufe] = useState("cufe-a7b1");
  const [existe, setExiste] = useState(true);
  const [creada, setCreada] = useState<string | null>(null);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const a = asignaciones.find((x) => x.id === asig);
  const nit = semilla.proveedores.find((p) => p.id === PROVEEDOR)!.nit;
  const cargar = () => {
    if (!a) return;
    const r = cargarFactura({
      fecha: HOY_DEMO, proveedor: PROVEEDOR, nit, numero, rubro: a.rubro, item: codigo, cantidad: Number(cantidad) || 0,
      precioUnitario: Number(precio) || 0, municipio: a.municipio, entidad: "UNGRD (coordinador)", cufe,
    }, existe);
    setCreada("id" in r ? r.id : null);
    setErrorCarga("error" in r ? r.error : null);
  };
  return (
    <Pagina titulo={`Mis facturas · ${nombreProveedor(PROVEEDOR)}`} sub={<>NIT <span className="mono">{nit}</span> (ficticio). Cada factura dice en qué paso va y, si está frenada, por qué.</>} roles={["contratista"]}>
      <section className="panel pila" style={{ gap: 12 }}>
        <h2 style={{ margin: 0 }}>Cargar factura</h2>
        <p className="sec" style={{ margin: 0, fontSize: 13 }}>En la aplicación se sube el XML o se escribe el CUFE y Centinela llena el resto desde la DIAN. En esta demo se escriben los datos.</p>
        <div className="fila" style={{ flexWrap: "wrap", gap: 12 }}>
          <label className="campo">Asignación<select value={asig} onChange={(e) => setAsig(e.target.value)}>{asignaciones.map((x) => <option key={x.id} value={x.id}>{x.id} · {x.rubro} · {x.municipio}</option>)}</select></label>
          <label className="campo">Ítem<select value={codigo} onChange={(e) => { setCodigo(e.target.value); setPrecio(String(item(e.target.value)?.precio ?? 0)); }}>{items.map((p) => <option key={p.codigo} value={p.codigo}>{p.codigo} · {p.item}</option>)}</select></label>
          <label className="campo">Cantidad<input className="mono" value={cantidad} onChange={(e) => setCantidad(e.target.value.replace(/\D/g, ""))} style={{ width: 90, textAlign: "right" }} /></label>
          <label className="campo">Precio unitario (COP)<input className="mono" value={precio} onChange={(e) => setPrecio(e.target.value.replace(/\D/g, ""))} style={{ width: 120, textAlign: "right" }} /></label>
          <label className="campo">Número<input className="mono" value={numero} onChange={(e) => setNumero(e.target.value)} style={{ width: 110 }} /></label>
          <label className="campo">CUFE<input className="mono" value={cufe} onChange={(e) => setCufe(e.target.value)} style={{ width: 130 }} /></label>
          <label className="campo" style={{ justifyContent: "flex-end" }}><span><input type="checkbox" checked={existe} onChange={(e) => setExiste(e.target.checked)} /> Respuesta de la DIAN (demo): el CUFE existe</span></label>
        </div>
        <div className="fila" style={{ alignItems: "center" }}>
          <span>Valor: <Cop v={(Number(cantidad) || 0) * (Number(precio) || 0)} /> · referencia <Cop v={item(codigo)?.precio ?? 0} /> por {item(codigo)?.unidad}</span>
          <button className="btn" style={{ marginLeft: "auto" }} onClick={cargar} disabled={!a}>Cargar</button>
        </div>
        {errorCarga && <div className="error" role="alert">{errorCarga}</div>}
        {creada && <div className="aviso" role="status" style={{ color: "var(--verde)", background: "var(--verde-fondo)" }}>Cargada como {creada}. Abajo ves en qué paso va.</div>}
      </section>
      <div className="tabla-caja"><div className="tabla-desliza"><table className="tabla">
        <thead><tr><th>ID</th><th>Número</th><th>Ítem</th><th className="num">Valor</th><th>Estado</th><th>En qué va</th><th>Por qué</th></tr></thead>
        <tbody>
          {mias.map((f) => (
            <tr key={f.id}>
              <td><span className="ficha">{f.id}</span></td><td className="mono">{f.numero}</td><td>{item(f.item)?.item}</td><td className="num"><Cop v={f.evaluacion.valor} /></td>
              <td><Sem palabra={f.flujo.estado} /></td><td><Pasos f={f} /></td><td className="sec">{f.evaluacion.explicacion}</td>
            </tr>
          ))}
        </tbody>
      </table></div></div>
    </Pagina>
  );
}
