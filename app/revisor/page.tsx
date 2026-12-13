"use client";
import { useState } from "react";
import { Pagina } from "@/components/ui";
import { useDemo } from "@/lib/demo/estado";
import { item, nombreProveedor } from "@/lib/demo/datos";

export default function Revisor() {
  const { datos, guardado, confirmarEntrega } = useDemo();
  const pendientes = datos.facturas.filter((f) => !f.recibido && f.flujo.estado !== "Rechazada");
  const hechas = Object.keys(guardado.entregas);
  const [cant, setCant] = useState<Record<string, string>>({});
  const [obs, setObs] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<Record<string, string | null>>({});
  return (
    <Pagina titulo="Mis entregas" sub="Confirma lo que llegó. La cantidad esperada ya viene puesta: si está completa, no escribes nada." roles={["revisor"]}>
      <div className="pila" style={{ maxWidth: 420 }}>
        {pendientes.length === 0 && <p className="panel">Nada pendiente. {hechas.length > 0 && `Confirmaste: ${hechas.join(", ")}.`}</p>}
        {pendientes.map((f) => {
          const q = cant[f.id] ?? String(f.cantidad);
          const falta = Number(q) < f.cantidad;
          return (
            <section key={f.id} className="panel pila" style={{ gap: 8 }}>
              <div><strong>{item(f.item)?.item}</strong> · {f.municipio}</div>
              <div className="sec" style={{ fontSize: 13 }}>{nombreProveedor(f.proveedor)} · factura <span className="mono">{f.id}</span> · esperado <span className="mono">{f.cantidad.toLocaleString("es-CO")}</span> {item(f.item)?.unidad}</div>
              <label className="campo">Cantidad recibida<input className="mono" inputMode="numeric" value={q} onChange={(e) => setCant({ ...cant, [f.id]: e.target.value.replace(/\D/g, "") })} style={{ fontSize: 18 }} /></label>
              {falta && <label className="campo">Observación (obligatoria si falta algo)<textarea rows={2} value={obs[f.id] ?? ""} onChange={(e) => setObs({ ...obs, [f.id]: e.target.value })} /></label>}
              <p className="sec" style={{ fontSize: 12, margin: 0 }}>Foto con hora y ubicación: estará en la versión para celular.</p>
              <button className="btn" style={{ justifyContent: "center", padding: "10px" }} onClick={() => setMsg({ ...msg, [f.id]: confirmarEntrega(f.id, Number(q), obs[f.id] ?? "") })}>Confirmar entrega</button>
              {msg[f.id] && <div className="error">{msg[f.id]}</div>}
            </section>
          );
        })}
      </div>
    </Pagina>
  );
}
