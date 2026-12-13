"use client";
import Link from "next/link";
import { Cop, Pagina, Sem } from "@/components/ui";
import { useDemo } from "@/lib/demo/estado";
import { nombreProveedor } from "@/lib/demo/datos";

export default function Coordinadora() {
  const { datos } = useDemo();
  const rubros = datos.cuadre.filas.filter((r) => r.estado !== "Abierto").sort((a, b) => b.comprometido / (b.tope || 1) - a.comprometido / (a.tope || 1));
  const holgados = datos.cuadre.filas.filter((r) => r.estado === "Abierto").sort((a, b) => b.saldo - a.saldo);
  const revision = datos.asignaciones.filter((a) => a.decisionActual === "En revisión");
  const bloqueadas = datos.asignaciones.filter((a) => a.decisionActual === "Bloqueada").slice(-5).reverse();
  return (
    <Pagina titulo="Lo que tienes pendiente hoy" sub="Coordinadora · rubros que necesitan decisión y asignaciones frenadas" roles={["coordinadora"]}
      acciones={<Link className="btn" href="/asignaciones">Nueva asignación</Link>}>
      <section>
        <h2>Rubros que necesitan atención</h2>
        <table className="tabla">
          <thead><tr><th>Rubro</th><th className="num">Tope</th><th className="num">Comprometido</th><th className="num">Saldo</th><th>Estado</th><th>Qué hacer</th></tr></thead>
          <tbody>
            {rubros.map((r) => (
              <tr key={r.nombre}>
                <td>{r.nombre}</td><td className="num"><Cop v={r.tope} /></td><td className="num"><Cop v={r.comprometido} /></td><td className="num"><Cop v={r.saldo} /></td>
                <td><Sem palabra={r.estado} /></td>
                <td>{holgados[0] ? <>Reasignar porcentaje desde {holgados[0].nombre} (saldo <Cop v={holgados[0].saldo} />), con justificación; el operador lo revisa después.</> : "Sin rubros con saldo"}</td>
              </tr>
            ))}
            {rubros.length === 0 && <tr><td colSpan={6} className="sec">Todos los rubros están abiertos.</td></tr>}
          </tbody>
        </table>
      </section>
      <section>
        <h2>Asignaciones esperando a control interno</h2>
        <table className="tabla">
          <tbody>
            {revision.map((a) => <tr key={a.id}><td className="mono">{a.id}</td><td>{nombreProveedor(a.proveedor)}</td><td>{a.rubro}</td><td className="num"><Cop v={a.monto} /></td><td><Sem palabra="En revisión" /></td><td className="sec">Proveedor en rojo. Tú no la decides: la decide control interno.</td></tr>)}
            {revision.length === 0 && <tr><td className="sec">Ninguna.</td></tr>}
          </tbody>
        </table>
      </section>
      <section>
        <h2>Últimas asignaciones bloqueadas</h2>
        <table className="tabla">
          <tbody>
            {bloqueadas.map((a) => <tr key={a.id}><td className="mono">{a.id}</td><td>{nombreProveedor(a.proveedor)}</td><td className="num"><Cop v={a.monto} /></td><td><Sem palabra="Bloqueada" /></td><td>{a.revision.porQue}</td></tr>)}
          </tbody>
        </table>
      </section>
    </Pagina>
  );
}
