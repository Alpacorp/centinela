"use client";
import Link from "next/link";
import { Pagina, TablaPendientes } from "@/components/ui";
import { useDemo } from "@/lib/demo/estado";
import { Icono } from "@/components/iconos";
import { pendientesPagos } from "@/lib/demo/resumen";

export default function Pagos() {
  const { datos, guardado } = useDemo();
  const filas = pendientesPagos(datos, guardado);
  return (
    <Pagina titulo="Lo que tienes pendiente hoy" sub="Pagos · segundas firmas primero, luego lo listo para pagar" roles={["pagos"]}
      acciones={<Link href="/control" className="btn btn-sec">Ver control del gasto</Link>}>
      <TablaPendientes filas={filas} vacio="Una factura en rojo solo se libera con la firma de control interno y la tuya."
        accion={(f) => (
          // La segunda firma y el pago se hacen en el expediente: con la nota propia de Pagos y su confirmación.
          <Link href={f.enlace} className="accion" aria-label={`${f.accion}: ${f.titulo}, ${f.detalle}`}>{f.clave.endsWith("-f2") ? "Revisar y firmar" : "Ver y pagar"}<Icono nombre="flecha" tam={14} /></Link>
        )} />
      <p className="sec" style={{ fontSize: 12, margin: 0 }}>En el MVP el pago se registra a mano o por CSV; no hay conexión con SIIF.</p>
    </Pagina>
  );
}
