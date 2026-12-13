"use client";
import Link from "next/link";
import { useState } from "react";
import { Cop, Filtros, Pagina, Sem } from "@/components/ui";
import { useDemo } from "@/lib/demo/estado";
import { item, nombreProveedor } from "@/lib/demo/datos";

const FILTROS = ["Todas", "Retenida", "En revisión", "Para pago", "Pagada", "Rechazada"] as const;

export default function Facturas() {
  const { datos } = useDemo();
  const [filtro, setFiltro] = useState<(typeof FILTROS)[number]>("Todas");
  const cuenta = (e: string) => datos.facturas.filter((f) => f.flujo.estado === e).length;
  const lista = datos.facturas.filter((f) => filtro === "Todas" || f.flujo.estado === filtro);
  return (
    <Pagina titulo="Trazabilidad de facturas" sub="Cada factura con su puntaje, su semáforo y el porqué · datos sintéticos" roles={["coordinadora", "control_interno", "pagos"]}>
      <Filtros valor={filtro} onCambio={setFiltro}
        opciones={FILTROS.map((x) => ({ id: x, texto: x, n: x === "Todas" ? datos.facturas.length : cuenta(x) }))} />
      <table className="tabla tabla-alta">
        <thead>
          <tr><th>ID</th><th>Fecha</th><th>Proveedor</th><th>Ítem</th><th>Rubro</th><th className="num">Valor</th><th className="num">Puntaje</th><th>Estado</th><th>Por qué</th></tr>
        </thead>
        <tbody>
          {lista.map((f) => (
            <tr key={f.id}>
              <td><Link href={`/facturas/${f.id}`} className="mono">{f.id}</Link></td>
              <td className="mono">{f.fecha}</td>
              <td>{nombreProveedor(f.proveedor)}</td>
              <td>{item(f.item)?.item}</td>
              <td>{f.rubro}</td>
              <td className="num"><Cop v={f.evaluacion.valor} /></td>
              <td className="num mono">{f.evaluacion.puntaje}</td>
              <td>
                <Sem palabra={f.flujo.estado} />{" "}
                {f.flujo.viaUrgente && <span className="marca-urgente">Vía urgente</span>}
              </td>
              <td className="sec">{f.evaluacion.explicacion}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Pagina>
  );
}
