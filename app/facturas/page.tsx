"use client";
import Link from "next/link";
import { useState } from "react";
import { Cop, EtqAlertas, EtqRubro, Filtros, Pagina, Sem, useBusqueda } from "@/components/ui";
import { motivosFactura } from "@/lib/demo/explicar";
import { TablaDatos, type Columna } from "@/components/tabla";
import { useDemo } from "@/lib/demo/estado";
import { item, nombreProveedor } from "@/lib/demo/datos";

const FILTROS = ["Todas", "Retenida", "En revisión", "Para pago", "Pagada", "Rechazada"] as const;

export default function Facturas() {
  const { datos } = useDemo();
  const [filtro, setFiltro] = useState<(typeof FILTROS)[number]>("Todas");
  const { coincide, campo } = useBusqueda();
  type Fila = (typeof datos.facturas)[number];
  const cuenta = (e: string) => datos.facturas.filter((f) => f.flujo.estado === e).length;
  const lista = datos.facturas
    .filter((f) => filtro === "Todas" || f.flujo.estado === filtro)
    .filter((f) => coincide(f.id, f.numero, f.nit, f.cufe, nombreProveedor(f.proveedor), f.rubro, item(f.item)?.item));
  const columnas: Columna<Fila>[] = [
    { id: "id", titulo: "Factura", ancho: 96, orden: (f) => f.id, celda: (f) => <Link href={`/facturas/${f.id}`} className="ficha">{f.id}</Link> },
    { id: "fecha", titulo: "Fecha", ancho: 112, orden: (f) => f.fecha, celda: (f) => <span className="mono">{f.fecha}</span> },
    { id: "proveedor", titulo: "Proveedor", movil: "titulo", orden: (f) => nombreProveedor(f.proveedor), celda: (f) => <><strong>{nombreProveedor(f.proveedor)}</strong><div className="sec celda-sub celda-etq">{item(f.item)?.item} <EtqRubro rubro={f.rubro} /></div></> },
    { id: "valor", titulo: "Valor", num: true, ancho: 130, orden: (f) => f.evaluacion.valor, celda: (f) => <Cop v={f.evaluacion.valor} /> },
    { id: "puntaje", titulo: "Riesgo", num: true, ancho: 96, orden: (f) => f.evaluacion.puntaje, celda: (f) => <span className="mono">{f.evaluacion.puntaje}</span> },
    { id: "estado", titulo: "Estado", ancho: 170, orden: (f) => f.flujo.estado, celda: (f) => <><Sem palabra={f.flujo.estado} />{f.flujo.viaUrgente && <> <span className="marca-urgente">Vía urgente</span></>}</> },
    { id: "porque", titulo: "Por qué (puntos)", celda: (f) => (f.evaluacion.puntaje === 0 ? <span className="sec">Sin alertas</span> : <EtqAlertas alertas={motivosFactura(f, datos)} />) },
  ];
  return (
    <Pagina titulo="Facturas" sub={<><span className="mono">{datos.facturas.length}</span> facturas · cada una con su puntaje, su semáforo y el porqué</>} roles={["coordinadora", "control_interno", "pagos"]}>
      {campo("Buscar por factura, número, NIT, CUFE o proveedor")}
      <Filtros valor={filtro} onCambio={setFiltro}
        opciones={FILTROS.map((x) => ({ id: x, texto: x === "Todas" ? "Todas" : x === "Retenida" ? "Retenidas" : x === "Pagada" ? "Pagadas" : x === "Rechazada" ? "Rechazadas" : x, n: x === "Todas" ? datos.facturas.length : cuenta(x) }))} />
      <TablaDatos filas={lista} columnas={columnas} clave={(f) => f.id} rotulo="Facturas" vacio="Ninguna factura coincide con el filtro." />
    </Pagina>
  );
}
