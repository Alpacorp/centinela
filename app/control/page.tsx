"use client";
// Control del gasto (lienzo «Control»): cifras, presupuesto por rubro, alertas abiertas y trazabilidad.
import { Copiable } from "@/components/copiar";
import Link from "next/link";
import { useState } from "react";
import { Cop, EtqRubro, Filtros, Pagina, Panel, Sem, Titular, useBusqueda } from "@/components/ui";
import { FondoBarra, RubrosGrafico } from "@/components/graficos";
import { TablaDatos } from "@/components/tabla";
import { Icono } from "@/components/iconos";
import { INICIO_ROL, useDemo } from "@/lib/demo/estado";
import { nombreProveedor } from "@/lib/demo/datos";
import { alertaPrincipal, barrasRubro, cifras, entregado, soportesGasto } from "@/lib/demo/resumen";
import { MetricaSoportes } from "@/components/soportes";

type Vista = "todos" | "alerta" | "girar" | "retenidas";

export default function Control() {
  const { datos, usuario } = useDemo();
  const [vista, setVista] = useState<Vista>("todos");
  const { coincide, campo } = useBusqueda();
  const c = cifras(datos);
  const barras = barrasRubro(datos);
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
      acciones={<><Link href={inicio} className="btn btn-sec">Ver pendientes</Link><Link href="/publico" className="btn btn-sec">Ver tablero público</Link></>}>
      <Titular valor={retenido} frase="retenidos antes de pagarse"
        nota={<>En <span className="mono">{retenidas.length}</span> facturas en rojo que solo se liberan con dos firmas. Otras <span className="mono">{enRevision.length}</span> esperan revisión por <Cop v={suma(enRevision)} />.</>} />
      <Panel titulo="Cómo va el fondo" nota="pasa el cursor o toca cada parte para ver la cifra" fuente="asignaciones aprobadas, entregas confirmadas y pagos registrados en Centinela">
        <FondoBarra filas={barras} disponible={c.disponible} />
      </Panel>

      <div className="columnas">
        <Panel titulo="Presupuesto por rubro" nota="todos en la misma escala" fuente="asignaciones aprobadas, entregas confirmadas y pagos registrados en Centinela" style={{ flex: "2 1 560px" }}>
          <RubrosGrafico filas={barras} />
        </Panel>
        <Panel titulo={<>Alertas abiertas <span className="mono">({abiertas.length})</span></>} style={{ flex: "1 1 340px" }}
          nota={<Link href={inicio}>Ver todas</Link>}>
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

      <MetricaSoportes datos={datos} />
      <Panel titulo="Trazabilidad de gastos" nota="asignación, entrega en terreno y factura de cada gasto" fuente="facturas cargadas en Centinela; la consulta a la DIAN es simulada en la demo">
        <div className="herramientas">
          <Filtros valor={vista} onCambio={setVista} opciones={[
            { id: "todos", texto: "Todos", n: datos.facturas.length },
            { id: "alerta", texto: "Con alerta", n: datos.facturas.filter(filtro.alerta).length },
            { id: "girar", texto: "Por girar", n: datos.facturas.filter(filtro.girar).length },
            { id: "retenidas", texto: "Retenidas", n: datos.facturas.filter(filtro.retenidas).length },
          ]} />
          {campo("Buscar NIT, factura, CUFE o proveedor")}
        </div>
        <TablaDatos filas={filas} clave={(f) => f.id} porPagina={10} rotulo="Trazabilidad de gastos" vacio="Nada coincide con la búsqueda." columnas={[
          { id: "gasto", titulo: "Gasto", ancho: 170, orden: (f) => f.id, celda: (f) => <><Link href={`/facturas/${f.id}`} className="ficha">{f.id}</Link> <span className="sec celda-sub"><Copiable valor={f.numero} de="número de factura" /></span></> },
          { id: "proveedor", titulo: "Proveedor", movil: "titulo", orden: (f) => nombreProveedor(f.proveedor), celda: (f) => <><strong>{nombreProveedor(f.proveedor)}</strong><div className="celda-sub"><EtqRubro rubro={f.rubro} /></div></> },
          { id: "valor", titulo: "Valor", num: true, ancho: 140, orden: (f) => f.evaluacion.valor, celda: (f) => <Cop v={f.evaluacion.valor} /> },
          { id: "soportes", titulo: "Soportes", celda: (f) => {
            const acta = f.recibido ? Math.round((entregado(f) * 100) / (f.evaluacion.valor || 1)) : 0;
            const s4 = soportesGasto(f, datos);
            return (
              <span className="soportes">
                <span className={s4.proveedor ? "soporte" : "soporte soporte-falta"}>Proveedor {s4.proveedor ? "validado" : "por validar"}</span>
                <span className={s4.rubro ? "soporte" : "soporte soporte-falta"}>Asignación {s4.rubro ? "aprobada" : asignado(f.proveedor, f.rubro) > 0 ? "en revisión" : "no"}</span>
                <span className={f.recibido ? "soporte" : "soporte soporte-falta"}>Entrega {f.recibido ? <span className="mono">{Math.min(acta, 100)} %</span> : "sin constancia"}</span>
                <span className={f.evaluacion.alertas.noExisteDian ? "soporte soporte-falta" : "soporte"}>DIAN {f.evaluacion.alertas.noExisteDian ? "no existe" : "sí"}</span>
              </span>
            );
          } },
          { id: "estado", titulo: "Estado", ancho: 130, orden: (f) => f.flujo.estado, celda: (f) => <Sem palabra={f.flujo.estado} /> },
          { id: "accion", titulo: "", ancho: 120, movil: "accion", celda: (f) => <Link href={`/facturas/${f.id}`} className="accion">Ver rastro<Icono nombre="flecha" tam={14} /></Link> },
        ]} />
      </Panel>
    </Pagina>
  );
}
