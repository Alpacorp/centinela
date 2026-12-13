"use client";
import Link from "next/link";
import { useState } from "react";
import { Cop, EtqRubro, Filtros, Pagina, Sem, TablaPendientes, useAhora } from "@/components/ui";
import { etiquetaAccion } from "@/lib/demo/etiquetas";
import { TablaDatos } from "@/components/tabla";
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
      sub="Control interno · primero lo rojo, luego lo ámbar"
      acciones={<Link href="/control" className="btn btn-sec">Ver control del gasto</Link>}>
      <Filtros valor={vista} onCambio={setVista} opciones={[
        { id: "decidir", texto: "Por decidir", n: filas.length },
        { id: "solas", texto: "Pasaron solas a pago", n: solas.length },
      ]} />
      {vista === "decidir" ? (
        <TablaPendientes filas={filas}
          vacio={ultimas.length > 0 ? <>Lo último que se resolvió: {ultimas.map((d) => `${d.id} (${etiquetaAccion(d.accion).texto.toLowerCase()})`).join(", ")}.</> : "Todo lo cargado pasó las reglas."} />
      ) : (
        <TablaDatos filas={solas} clave={(f) => f.id} rotulo="Pasaron solas a pago" vacio="Ninguna factura ha pasado sola a pago." columnas={[
          { id: "id", titulo: "Factura", ancho: 96, orden: (f) => f.id, celda: (f) => <Link className="ficha" href={`/facturas/${f.id}`}>{f.id}</Link> },
          { id: "proveedor", titulo: "Proveedor", movil: "titulo", orden: (f) => nombreProveedor(f.proveedor), celda: (f) => <strong>{nombreProveedor(f.proveedor)}</strong> },
          { id: "rubro", titulo: "Rubro", orden: (f) => f.rubro, celda: (f) => <EtqRubro rubro={f.rubro} /> },
          { id: "valor", titulo: "Valor", num: true, ancho: 150, orden: (f) => f.evaluacion.valor, celda: (f) => <Cop v={f.evaluacion.valor} /> },
          { id: "estado", titulo: "Estado", ancho: 200, celda: () => <><Sem palabra="Para pago" /> <span className="sec">puntaje 0</span></> },
        ]} />
      )}
      <p className="sec" style={{ fontSize: 12, margin: 0 }}>
        Decides tú; quien cargó la factura no puede. Si nadie decide en el plazo, la alerta pasa a la siguiente persona de control interno.
      </p>
    </Pagina>
  );
}
