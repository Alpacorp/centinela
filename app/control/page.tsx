"use client";
// Control del gasto (lienzo «Control»): cifras, presupuesto por rubro, alertas abiertas y trazabilidad.
import Link from "next/link";
import { useState } from "react";
import { BarrasRubro, Cop, Filtros, LineaContable, Pagina, Panel, Sem, Titular, pct, useBusqueda } from "@/components/ui";
import { INICIO_ROL, useDemo } from "@/lib/demo/estado";
import { nombreProveedor } from "@/lib/demo/datos";
import { alertaPrincipal, barrasRubro, cifras, entregado } from "@/lib/demo/resumen";

type Vista = "todos" | "alerta" | "girar" | "retenidas";

export default function Control() {
  const { datos, usuario } = useDemo();
  const [vista, setVista] = useState<Vista>("todos");
  const { coincide, campo } = useBusqueda();
  const c = cifras(datos);
  const suma = (fs: typeof datos.facturas) => fs.reduce((t, f) => t + f.evaluacion.valor, 0);
  const retenidas = datos.facturas.filter((f) => f.flujo.estado === "Retenida");
  const enRevision = datos.facturas.filter((f) => f.flujo.estado === "En revisión");
  const retenido = suma(retenidas);
  const abiertas = datos.facturas
    .filter((f) => f.flujo.estado === "Retenida" || f.flujo.estado === "En revisión")
    .sort((a, b) => b.evaluacion.puntaje - a.evaluacion.puntaje);
  const filtro: Record<Vista, (f: (typeof datos.facturas)[number]) => boolean> = {
    todos: () => true,
    alerta: (f) => f.evaluacion.puntaje > 0,
    girar: (f) => f.flujo.estado === "Para pago",
    retenidas: (f) => f.flujo.estado === "Retenida",
  };
  const asignado = (p: string, r: string) => datos.reservas.filter((x) => x.proveedor === p && x.rubro === r).reduce((s, x) => s + x.monto, 0);
  const filas = datos.facturas.filter(filtro[vista]).filter((f) => coincide(f.id, f.numero, f.nit, f.cufe, nombreProveedor(f.proveedor), f.rubro));
  const inicio = usuario ? INICIO_ROL[usuario.rol] : "/";

  return (
    <Pagina folio="control del gasto" titulo="Control del gasto" sub="Las mismas cifras que ve el tablero público" roles={["coordinadora", "control_interno", "pagos"]}
      acciones={<><Link href={inicio} className="accion">Ver pendientes ›</Link><Link href="/publico" className="accion">Ver tablero público ›</Link></>}>
      <Titular valor={retenido} frase="retenidos antes de pagarse"
        nota={<>En <span className="mono">{retenidas.length}</span> facturas en rojo que solo se liberan con dos firmas. Otras <span className="mono">{enRevision.length}</span> esperan revisión por <Cop v={suma(enRevision)} />.</>} />
      <LineaContable terminos={[
        { rotulo: "Disponible", valor: c.disponible, nota: "tope de los rubros" },
        { rotulo: "Comprometido", valor: c.comprometido, nota: pct(c.comprometido, c.disponible), op: "−" },
        { rotulo: "Saldo por asignar", valor: c.disponible - c.comprometido, nota: pct(c.disponible - c.comprometido, c.disponible), op: "=" },
        { rotulo: "Entregado con constancia", valor: c.conActa, nota: pct(c.conActa, c.disponible), aparte: true },
        { rotulo: "Girado a proveedores", valor: c.girado, nota: pct(c.girado, c.disponible), aparte: true },
      ]} />

      <div className="columnas">
        <Panel titulo="Presupuesto por rubro" nota="millones de pesos" fuente="asignaciones aprobadas, entregas confirmadas y pagos registrados en Centinela" style={{ flex: "2 1 560px" }}>
          <BarrasRubro filas={barrasRubro(datos)} />
        </Panel>
        <Panel titulo={<>Alertas abiertas <span className="mono">({abiertas.length})</span></>} style={{ flex: "1 1 340px" }}
          nota={<Link href={inicio}>Ver pendientes ›</Link>}>
          {abiertas.length === 0 ? <p className="sec" style={{ margin: 0 }}>Ninguna.</p> : (
            <ul className="lista-alertas">
              {abiertas.slice(0, 6).map((f) => (
                <li key={f.id}>
                  <Link href={`/facturas/${f.id}`}>
                    <span>
                      <strong>{alertaPrincipal(f)}</strong>
                      <div className="sec" style={{ fontSize: 12 }}>{f.id} · {nombreProveedor(f.proveedor)} · <Cop v={f.evaluacion.valor} /></div>
                    </span>
                    <Sem palabra={f.flujo.estado} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {abiertas.length > 6 && <p className="sec" style={{ fontSize: 12, margin: "6px 0 0" }}>Y {abiertas.length - 6} más en pendientes.</p>}
        </Panel>
      </div>

      <Panel titulo="Trazabilidad de gastos" nota="asignación, entrega en terreno y factura de cada gasto" fuente="facturas cargadas en Centinela; la consulta a la DIAN es simulada en la demo">
        <div className="herramientas" style={{ marginBottom: 8 }}>
          <Filtros valor={vista} onCambio={setVista} opciones={[
            { id: "todos", texto: "Todos", n: datos.facturas.length },
            { id: "alerta", texto: "Con alerta", n: datos.facturas.filter(filtro.alerta).length },
            { id: "girar", texto: "Por girar", n: datos.facturas.filter(filtro.girar).length },
            { id: "retenidas", texto: "Retenidas", n: datos.facturas.filter(filtro.retenidas).length },
          ]} />
          {campo("Buscar NIT, factura, CUFE o proveedor")}
        </div>
        <table className="tabla tabla-alta">
          <thead>
            <tr><th>Gasto</th><th>Proveedor</th><th>Rubro</th><th className="num">Valor</th><th>Soportes</th><th>Estado</th><th></th></tr>
          </thead>
          <tbody>
            {filas.map((f) => {
              const a = asignado(f.proveedor, f.rubro);
              const acta = f.recibido ? Math.round((entregado(f) * 100) / (f.evaluacion.valor || 1)) : 0;
              return (
                <tr key={f.id}>
                  <td><span className="mono">{f.id}</span> <span className="sec mono" style={{ fontSize: 12 }}>{f.numero}</span></td>
                  <td>{nombreProveedor(f.proveedor)}</td>
                  <td>{f.rubro}</td>
                  <td className="num"><Cop v={f.evaluacion.valor} /></td>
                  <td style={{ fontSize: 13 }}>
                    Asignación {a > 0 ? "sí" : <strong style={{ color: "var(--rojo)" }}>no</strong>}
                    {" · "}Entrega {f.recibido ? <span className="mono">{Math.min(acta, 100)} %</span> : <strong style={{ color: "var(--rojo)" }}>sin constancia</strong>}
                    {" · "}DIAN {f.evaluacion.alertas.noExisteDian ? <strong style={{ color: "var(--rojo)" }}>no existe</strong> : "sí"}
                  </td>
                  <td><Sem palabra={f.flujo.estado} /></td>
                  <td><Link href={`/facturas/${f.id}`} className="accion">Ver rastro ›</Link></td>
                </tr>
              );
            })}
            {filas.length === 0 && <tr><td colSpan={7} className="sec">Nada coincide con la búsqueda.</td></tr>}
          </tbody>
        </table>
      </Panel>
    </Pagina>
  );
}
