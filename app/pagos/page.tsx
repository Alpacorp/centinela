"use client";
import Link from "next/link";
import { useState } from "react";
import { Cop, Pagina, Sem } from "@/components/ui";
import { USUARIOS, useDemo } from "@/lib/demo/estado";
import { nombreProveedor } from "@/lib/demo/datos";

export default function Pagos() {
  const { datos, guardado, facturaAccion } = useDemo();
  const [error, setError] = useState<string | null>(null);
  const firmas = guardado.liberaciones;
  const porPagar = datos.facturas.filter((f) => f.flujo.estado === "Para pago").sort((a, b) => Number(!!b.flujo.viaUrgente) - Number(!!a.flujo.viaUrgente));
  return (
    <Pagina titulo="Lo que tienes pendiente hoy" sub="Pagos · segundas firmas y facturas listas para pagar" roles={["pagos"]}>
      {error && <div className="error" role="alert">{error}</div>}
      <section>
        <h2>Liberaciones que esperan tu firma ({firmas.length})</h2>
        <table className="tabla">
          <tbody>
            {firmas.map((l) => {
              const f = datos.facturas.find((x) => x.id === l.factura)!;
              return (
                <tr key={l.factura}>
                  <td><Link className="mono" href={`/facturas/${f.id}`}>{f.id}</Link></td><td>{nombreProveedor(f.proveedor)}</td><td className="num"><Cop v={f.evaluacion.valor} /></td>
                  <td><Sem palabra={f.flujo.estado} /></td><td>Firma 1 de {USUARIOS.find((u) => u.id === l.revisa)?.nombre}: «{l.justificacion}»</td>
                  <td><button className="btn" onClick={() => setError(facturaAccion(f.id, { tipo: "firmar_liberacion", justificacion: l.justificacion }))}>Firmar (2 de 2)</button></td>
                </tr>
              );
            })}
            {firmas.length === 0 && <tr><td className="sec">Ninguna. Una factura en rojo solo se libera con la firma de control interno y la tuya.</td></tr>}
          </tbody>
        </table>
      </section>
      <section>
        <h2>Para pago ({porPagar.length})</h2>
        <table className="tabla">
          <thead><tr><th>ID</th><th>Proveedor</th><th>Rubro</th><th className="num">Valor</th><th>Estado</th><th></th></tr></thead>
          <tbody>
            {porPagar.map((f) => (
              <tr key={f.id}>
                <td><Link className="mono" href={`/facturas/${f.id}`}>{f.id}</Link></td><td>{nombreProveedor(f.proveedor)}</td><td>{f.rubro}</td>
                <td className="num"><Cop v={f.evaluacion.valor} /></td>
                <td><Sem palabra={f.flujo.estado} /> {f.flujo.viaUrgente && <span className="marca-urgente">Vía urgente</span>}</td>
                <td><button className="btn btn-sec" onClick={() => setError(facturaAccion(f.id, { tipo: "pagar" }))}>Registrar pago</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="sec" style={{ fontSize: 12 }}>En el MVP el pago se registra a mano o por CSV; no hay conexión con SIIF.</p>
      </section>
    </Pagina>
  );
}
