"use client";
import Link from "next/link";
import { Cop, Pagina, Sem } from "@/components/ui";
import { useDemo } from "@/lib/demo/estado";
import { semilla } from "@/lib/demo/datos";
import { NOMBRES_ALERTA_PROVEEDOR } from "@/lib/reglas";

export default function Proveedores() {
  const { datos } = useDemo();
  return (
    <Pagina titulo="Proveedores" sub="Validados contra RUES, SECOP, Procuraduría y SIGEP. En la demo los proveedores y sus NIT son ficticios."
      roles={["coordinadora", "control_interno"]}>
      <table className="tabla">
        <thead><tr><th>ID</th><th>Proveedor</th><th>NIT</th><th className="num">Límite</th><th className="num">Comprometido</th><th>Alertas</th><th>Semáforo</th></tr></thead>
        <tbody>
          {datos.proveedores.map((p) => {
            const base = semilla.proveedores.find((x) => x.id === p.id)!;
            const al = (Object.keys(p.alertas) as (keyof typeof p.alertas)[]).filter((k) => p.alertas[k]).map((k) => NOMBRES_ALERTA_PROVEEDOR[k]);
            return (
              <tr key={p.id}>
                <td className="mono">{p.id}</td>
                <td><Link href={`/proveedores/${p.id}`}>{base.nombre}</Link></td>
                <td className="mono">{base.nit}</td>
                <td className="num"><Cop v={p.limite} /></td>
                <td className="num"><Cop v={p.comprometido} /></td>
                <td>{al.length ? al.join(", ") : <span className="sec">Ninguna</span>}</td>
                <td><Sem palabra={p.semaforo} /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="sec" style={{ fontSize: 12 }}>Rojo: sancionado, conflicto de interés o dos alertas o más. Amarillo: una alerta. Las facturas de un proveedor en rojo suman 50 puntos.</p>
    </Pagina>
  );
}
