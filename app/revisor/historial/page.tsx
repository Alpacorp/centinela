"use client";
// Historial de mis revisiones: lo que el revisor ya confirmó, solo para consultar (13 dic 2026: sale de «Mis entregas»
// a su propia página, a pedido del equipo).
import Link from "next/link";
import { useState } from "react";
import { EtqRubro, Filtros, Pagina, Sem, useBusqueda } from "@/components/ui";
import { TablaDatos, type Columna } from "@/components/tabla";
import { Icono } from "@/components/iconos";
import { useDemo, type FacturaDemo } from "@/lib/demo/estado";
import { item, nombreProveedor } from "@/lib/demo/datos";
import { estadoEntrega, fotosDeEjemplo, type EstadoEntrega } from "@/lib/demo/entregas";

type Filtro = "Todas" | EstadoEntrega;
const QUE_SIGNIFICA: Record<EstadoEntrega, string> = {
  Completa: "Llegó todo lo esperado.",
  "En seguimiento": "Llegó menos y control interno todavía revisa la factura.",
  "Con novedad": "Llegó menos y la factura ya se decidió. La novedad queda en el historial.",
};

export default function HistorialRevisor() {
  const { datos, guardado } = useDemo();
  const historial = datos.facturas.filter((f) => f.recibido).reverse();
  const estado = (f: FacturaDemo) => estadoEntrega(f) ?? "Completa";
  const cuenta = (e: EstadoEntrega) => historial.filter((f) => estado(f) === e).length;
  const [filtro, setFiltro] = useState<Filtro>("Todas");
  const { coincide, campo } = useBusqueda();
  const lista = historial.filter((f) => filtro === "Todas" || estado(f) === filtro)
    .filter((f) => coincide(f.id, item(f.item)?.item, f.municipio, f.rubro, nombreProveedor(f.proveedor), estado(f)));
  // Una entrega confirmada en esta demo no trae foto: aquí no hay cámara. Las de la hoja traen fotos de ejemplo.
  const fotos = (f: FacturaDemo) => (guardado.entregas[f.id] ? [] : fotosDeEjemplo(f.rubro));
  const recibida = (f: FacturaDemo) => f.cantidadRecibida ?? f.cantidad;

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
    <Pagina titulo="Historial de mis revisiones" miga="Historial" roles={["revisor"]}
      sub="Solo consulta. Abre el detalle para ver las firmas, las fotos, la observación y en qué va la factura."
      acciones={<Link className="btn btn-sec" href="/revisor"><Icono nombre="atras" tam={16} />Volver a mis entregas</Link>}>
      <section className="pila" aria-label="Historial" style={{ gap: 12 }}>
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
