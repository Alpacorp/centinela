"use client";
import { Cop, Millones, Sem } from "@/components/ui";
import { Barra } from "@/components/ui";
import { useDemo } from "@/lib/demo/estado";
import { nombreProveedor, semilla } from "@/lib/demo/datos";

export default function Publico() {
  const { datos } = useDemo();
  const { filas, total } = datos.cuadre;
  const cuenta = (e: string) => datos.facturas.filter((f) => f.flujo.estado === e);
  const pagado = cuenta("Pagada").reduce((s, f) => s + f.evaluacion.valor, 0);
  const porProveedor = datos.proveedores.filter((p) => p.comprometido > 0).sort((a, b) => b.comprometido - a.comprometido);
  const vigente = semilla.movimientos.reduce((s, m) => s + (m.respaldoVerificado ? (m.tipo === "Salida" ? -m.monto : m.monto) : 0), 0);
  const decisiones = datos.facturas.filter((f) => f.flujo.viaUrgente).length;
  return (
    <>
      <Barra />
      <main className="contenedor pila">
        <div>
          <h1>¿En qué va la plata del sismo?</h1>
          <div className="sec">Sismo del Eje Cafetero · datos de demostración, ficticios · las mismas cifras que ve el gobierno, sin datos personales</div>
        </div>
        <div className="cifras">
          <div className="cifra"><div className="rotulo">Presupuesto vigente</div><div className="valor"><Millones v={vigente} /></div></div>
          <div className="cifra"><div className="rotulo">Comprometido</div><div className="valor"><Millones v={total.comprometido} /></div></div>
          <div className="cifra"><div className="rotulo">Facturado</div><div className="valor"><Millones v={total.facturado} /></div></div>
          <div className="cifra"><div className="rotulo">Para pago</div><div className="valor"><Millones v={total.paraPago} /></div></div>
          <div className="cifra"><div className="rotulo">En revisión o retenido</div><div className="valor"><Millones v={total.revisionORetenido} /></div></div>
        </div>
        <div className="fila">
          <section className="panel" style={{ flex: 3 }}>
            <h2>En qué se gasta · comprometido sobre tope</h2>
            {filas.map((r) => {
              const uso = r.tope ? Math.min(100, (r.comprometido * 100) / r.tope) : 0;
              return (
                <div key={r.nombre} className="fila" style={{ alignItems: "center", gap: 10, padding: "5px 0" }}>
                  <span style={{ width: 170 }}>{r.nombre}</span>
                  <div className={`uso ${r.comprometido >= r.tope ? "lleno" : ""}`} style={{ flex: 1 }} role="img" aria-label={`${r.nombre}: ${Math.round(uso)} % del tope`}><span style={{ width: `${uso}%` }} /></div>
                  <span className="mono" style={{ width: 150, textAlign: "right", fontSize: 13 }}><Millones v={r.comprometido} /> / <Millones v={r.tope} /></span>
                </div>
              );
            })}
          </section>
          <section className="panel" style={{ flex: 2 }}>
            <h2>Semáforo de las facturas</h2>
            <table className="tabla" style={{ border: 0 }}>
              <tbody>
                {["Para pago", "En revisión", "Retenida", "Pagada", "Rechazada"].map((e) => (
                  <tr key={e}><td><Sem palabra={e} /></td><td className="num mono">{cuenta(e).length}</td><td className="num"><Cop v={cuenta(e).reduce((s, f) => s + f.evaluacion.valor, 0)} /></td></tr>
                ))}
              </tbody>
            </table>
            <p className="sec" style={{ fontSize: 12 }}>Pagado: <Cop v={pagado} />. Vía urgente usada {decisiones} veces; cada una se publica con su justificación. Una alerta pide revisar: no es una acusación.</p>
          </section>
        </div>
        <section>
          <h2>Concentración por proveedor</h2>
          <table className="tabla">
            <thead><tr><th>Proveedor</th><th>NIT</th><th className="num">Comprometido</th><th className="num">Parte del total</th><th>Semáforo</th></tr></thead>
            <tbody>
              {porProveedor.map((p) => (
                <tr key={p.id}>
                  <td>{nombreProveedor(p.id)}</td><td className="mono">{semilla.proveedores.find((x) => x.id === p.id)?.nit}</td>
                  <td className="num"><Cop v={p.comprometido} /></td><td className="num mono">{((p.comprometido * 100) / total.comprometido).toFixed(1).replace(".", ",")} %</td>
                  <td><Sem palabra={p.semaforo} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="sec" style={{ fontSize: 12 }}>Proveedores y NIT ficticios. Los tiempos de revisión se publican cuando haya decisiones con fecha real.</p>
        </section>
      </main>
    </>
  );
}
