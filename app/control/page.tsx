"use client";
import Link from "next/link";
import { Cop, Pagina, Sem } from "@/components/ui";
import { useDemo } from "@/lib/demo/estado";
import { nombreProveedor } from "@/lib/demo/datos";

interface FilaPendiente {
  clave: string;
  orden: number;
  objeto: string;
  enlace: string;
  monto: number;
  palabra: string;
  razon: string;
  accion: string;
}

export default function Control() {
  const { datos, usuario, guardado } = useDemo();
  const filas: FilaPendiente[] = [];

  for (const f of datos.facturas) {
    const v = f.flujo.viaUrgente;
    if (v && !v.resultado) {
      filas.push({
        clave: f.id + "vu", orden: 0, objeto: `Factura ${f.id} · ${nombreProveedor(f.proveedor)}`, enlace: `/facturas/${f.id}`,
        monto: f.evaluacion.valor, palabra: f.flujo.estado,
        razon: v.activadaPor === usuario?.id ? "Vía urgente que activaste: la revisa otra persona de control interno" : `Vía urgente por revisar: «${v.justificacion}»`,
        accion: v.activadaPor === usuario?.id ? "Ver" : "Revisar vía urgente",
      });
    }
    if (f.flujo.estado === "Retenida" || f.flujo.estado === "En revisión") {
      const firma1 = guardado.liberaciones.some((l) => l.factura === f.id);
      filas.push({
        clave: f.id, orden: f.flujo.estado === "Retenida" ? 1000 - f.evaluacion.puntaje : 2000 - f.evaluacion.puntaje,
        objeto: `Factura ${f.id} · ${nombreProveedor(f.proveedor)}`, enlace: `/facturas/${f.id}`, monto: f.evaluacion.valor,
        palabra: f.flujo.estado, razon: `${f.evaluacion.explicacion}${firma1 ? " · firma 1 de 2 lista, falta pagos" : ""}`,
        accion: "Abrir expediente",
      });
    }
  }
  for (const a of datos.asignaciones) {
    if (a.decisionActual === "En revisión") {
      filas.push({
        clave: a.id, orden: 1500, objeto: `Asignación ${a.id} · ${nombreProveedor(a.proveedor)}`, enlace: `/asignaciones#${a.id}`,
        monto: a.monto, palabra: "En revisión", razon: `Proveedor en rojo · ${a.rubro}, ${a.municipio}`, accion: "Decidir",
      });
    }
  }
  filas.sort((x, y) => x.orden - y.orden);
  const ultimas = [...guardado.decisiones].reverse().slice(0, 3);

  return (
    <Pagina titulo="Lo que tienes pendiente hoy" sub="Control interno · primero lo rojo, luego lo ámbar" roles={["control_interno"]}>
      {filas.length === 0 ? (
        <div className="panel">
          <strong>Nada pendiente.</strong>
          {ultimas.length > 0 && <ul>{ultimas.map((d, i) => <li key={i} className="sec">{d.id}: {d.accion} · {d.nota}</li>)}</ul>}
        </div>
      ) : (
        <table className="tabla">
          <thead>
            <tr><th>Objeto</th><th className="num">Monto</th><th>Estado</th><th>Por qué</th><th></th></tr>
          </thead>
          <tbody>
            {filas.map((r) => (
              <tr key={r.clave}>
                <td>{r.objeto}</td>
                <td className="num"><Cop v={r.monto} /></td>
                <td><Sem palabra={r.palabra} /></td>
                <td>{r.razon}</td>
                <td style={{ whiteSpace: "nowrap" }}><Link href={r.enlace}>{r.accion}</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="sec" style={{ fontSize: 12 }}>
        {filas.length} pendientes. Lo que pasó solo (puntaje 0) está en <Link href="/facturas">Facturas</Link>. Decides tú; quien cargó la factura no puede.
      </p>
    </Pagina>
  );
}
