"use client";
import Link from "next/link";
import { useState } from "react";
import { Pagina, TablaPendientes } from "@/components/ui";
import { useDemo } from "@/lib/demo/estado";
import { Icono } from "@/components/iconos";
import { pendientesPagos } from "@/lib/demo/resumen";

export default function Pagos() {
  const { datos, guardado, facturaAccion } = useDemo();
  const [error, setError] = useState<string | null>(null);
  const filas = pendientesPagos(datos, guardado);
  return (
    <Pagina titulo="Lo que tienes pendiente hoy" sub="Pagos · segundas firmas primero, luego lo listo para pagar" roles={["pagos"]}
      acciones={<Link href="/control" className="btn btn-sec">Ver control del gasto</Link>}>
      {error && <div className="error" role="alert">{error}</div>}
      <TablaPendientes filas={filas} vacio="Una factura en rojo solo se libera con la firma de control interno y la tuya."
        accion={(f) => {
          const id = f.clave.replace(/-f2$/, "");
          const firma = guardado.liberaciones.find((l) => l.factura === id);
          return f.clave.endsWith("-f2") && firma ? (
            <button className="btn" onClick={() => setError(facturaAccion(id, { tipo: "firmar_liberacion", justificacion: firma.justificacion }))}>Firmar (2 de 2)</button>
          ) : (
            // El pago se registra en el expediente, con su confirmación y su aviso (13 dic 2026: sin botón en la tabla).
            <Link href={f.enlace} className="accion" aria-label={`Ver y pagar ${f.titulo}: ${f.detalle}`}>Ver y pagar<Icono nombre="flecha" tam={14} /></Link>
          );
        }} />
      <p className="sec" style={{ fontSize: 12, margin: 0 }}>En el MVP el pago se registra a mano o por CSV; no hay conexión con SIIF.</p>
    </Pagina>
  );
}
