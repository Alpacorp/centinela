"use client";
import Link from "next/link";
import { Cop, Pagina, Panel, Sem, TablaPendientes } from "@/components/ui";
import { useDemo } from "@/lib/demo/estado";
import { nombreProveedor } from "@/lib/demo/datos";
import { pendientesCoordinadora } from "@/lib/demo/resumen";

export default function Coordinadora() {
  const { datos } = useDemo();
  const filas = pendientesCoordinadora(datos);
  const bloqueadas = datos.asignaciones.filter((a) => a.decisionActual === "Bloqueada").slice(-5).reverse();
  return (
    <Pagina titulo="Lo que tienes pendiente hoy" sub="Coordinadora · rubros que necesitan decisión y asignaciones frenadas" roles={["coordinadora"]}
      acciones={<><Link href="/control" className="btn btn-sec">Ver control del gasto</Link><Link className="btn" href="/asignaciones">Nueva asignación</Link></>}>
      <TablaPendientes filas={filas} vacio="Todos los rubros están abiertos y no hay asignaciones esperando." />
      <p className="sec" style={{ fontSize: 12, margin: 0 }}>
        Reasignar porcentaje entre rubros pide justificación; el operador lo revisa después. Las asignaciones a un proveedor en rojo las decide control interno.
      </p>
      <Panel titulo="Últimas asignaciones bloqueadas" nota="el motor las frena antes de comprometer el cupo">
        {bloqueadas.length === 0 ? <p className="sec" style={{ margin: 0 }}>Ninguna.</p> : (
          <div className="tabla-caja"><div className="tabla-desliza" tabIndex={0} role="group" aria-label="Tabla: se desliza con las flechas si no cabe"><table className="tabla tabla-apilable">
            <thead><tr><th>Asignación</th><th>Proveedor</th><th className="num">Monto</th><th>Estado</th><th>Por qué</th></tr></thead>
            <tbody>
              {bloqueadas.map((a) => (
                <tr key={a.id}><td className="celda-titulo"><Link href={`/asignaciones/${a.id}`} className="ficha" aria-label={`Ver detalle de la asignación ${a.id}`}>{a.id}</Link></td><td data-titulo="Proveedor">{nombreProveedor(a.proveedor)}</td><td className="num" data-titulo="Monto"><Cop v={a.monto} /></td><td data-titulo="Estado"><Sem palabra="Bloqueada" /></td><td data-titulo="Por qué">{a.revision.porQue}</td></tr>
              ))}
            </tbody>
          </table></div></div>
        )}
      </Panel>
    </Pagina>
  );
}
