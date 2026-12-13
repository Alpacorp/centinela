"use client";
import Link from "next/link";
import { useState } from "react";
import { Cop, Filtros, Pagina, Sem, TablaPendientes, useAhora } from "@/components/ui";
import { useDemo } from "@/lib/demo/estado";
import { nombreProveedor } from "@/lib/demo/datos";
import { pendientesControl } from "@/lib/demo/resumen";

export default function Pendientes() {
  const { datos, usuario, guardado } = useDemo();
  const [vista, setVista] = useState<"decidir" | "solas">("decidir");
  const ahora = useAhora();
  const filas = pendientesControl(datos, guardado, usuario?.id, ahora);
  const solas = datos.facturas.filter((f) => f.evaluacion.puntaje === 0 && f.flujo.estado === "Para pago");
  const ultimas = [...guardado.decisiones].reverse().slice(0, 3);
  return (
    <Pagina titulo="Lo que tienes pendiente hoy" roles={["control_interno"]}
      sub="Control interno · primero lo rojo, luego lo ámbar · datos sintéticos"
      acciones={<Link href="/control" className="accion">Ver control del gasto ›</Link>}>
      <div className="herramientas">
        <Filtros valor={vista} onCambio={setVista} opciones={[
          { id: "decidir", texto: "Por decidir", n: filas.length },
          { id: "solas", texto: "Pasaron solas a pago", n: solas.length },
        ]} />
      </div>
      {vista === "decidir" ? (
        <TablaPendientes filas={filas}
          vacio={ultimas.length > 0 ? <>Lo último que se resolvió: {ultimas.map((d) => `${d.id} (${d.accion})`).join(", ")}.</> : "Todo lo cargado pasó las reglas."} />
      ) : (
        <table className="tabla tabla-alta">
          <thead><tr><th>Factura</th><th>Proveedor</th><th>Rubro</th><th className="num">Valor</th><th>Estado</th></tr></thead>
          <tbody>
            {solas.map((f) => (
              <tr key={f.id}>
                <td><Link className="mono" href={`/facturas/${f.id}`}>{f.id}</Link></td><td>{nombreProveedor(f.proveedor)}</td><td>{f.rubro}</td>
                <td className="num"><Cop v={f.evaluacion.valor} /></td><td><Sem palabra="Para pago" /> <span className="sec">puntaje 0</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="sec" style={{ fontSize: 12, margin: 0 }}>
        Decides tú; quien cargó la factura no puede. Si nadie decide en el plazo, la alerta pasa a la siguiente persona de control interno.
      </p>
    </Pagina>
  );
}
