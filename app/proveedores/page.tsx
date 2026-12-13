"use client";
import { Copiable } from "@/components/copiar";
import Link from "next/link";
import { Cop, EtqAlertas, Pagina, Sem } from "@/components/ui";
import { TablaDatos, type Columna } from "@/components/tabla";
import { VerificarNit } from "@/components/verificar-nit";
import { useDemo } from "@/lib/demo/estado";
import { semilla } from "@/lib/demo/datos";
import { NOMBRES_ALERTA_PROVEEDOR } from "@/lib/reglas";

export default function Proveedores() {
  const { datos } = useDemo();
  type Fila = (typeof datos.proveedores)[number];
  const base = (p: Fila) => semilla.proveedores.find((x) => x.id === p.id)!;
  const alertas = (p: Fila) => (Object.keys(p.alertas) as (keyof typeof p.alertas)[]).filter((k) => p.alertas[k]).map((k) => NOMBRES_ALERTA_PROVEEDOR[k]);
  const columnas: Columna<Fila>[] = [
    { id: "id", titulo: "Código", ancho: 90, orden: (p) => p.id, celda: (p) => <Link href={`/proveedores/${p.id}`} className="ficha">{p.id}</Link> },
    { id: "nombre", titulo: "Proveedor", movil: "titulo", orden: (p) => base(p).nombre ?? "", celda: (p) => <><strong>{base(p).nombre}</strong><div className="sec celda-sub">NIT <Copiable valor={base(p).nit} de="NIT" /></div></> },
    { id: "limite", titulo: "Límite", num: true, ancho: 150, orden: (p) => p.limite, celda: (p) => <Cop v={p.limite} /> },
    { id: "comprometido", titulo: "Comprometido", num: true, ancho: 150, orden: (p) => p.comprometido, celda: (p) => <Cop v={p.comprometido} /> },
    { id: "alertas", titulo: "Alertas", orden: (p) => alertas(p).length, celda: (p) => <EtqAlertas alertas={alertas(p).map((nombre) => ({ nombre }))} /> },
    { id: "semaforo", titulo: "Semáforo", ancho: 120, orden: (p) => p.semaforo, celda: (p) => <Sem palabra={p.semaforo} /> },
  ];
  return (
    <Pagina titulo="Proveedores" sub="Validados contra RUES, SECOP, Procuraduría y SIGEP. En la demo los proveedores y sus NIT son ficticios."
      roles={["coordinadora", "control_interno"]}>
      <TablaDatos filas={datos.proveedores} columnas={columnas} clave={(p) => p.id} porPagina={0} rotulo="Proveedores" />
      <p className="sec" style={{ fontSize: 12 }}>Rojo: sancionado, conflicto de interés o dos alertas o más. Amarillo: una alerta. Las facturas de un proveedor en rojo suman 50 puntos.</p>
      <VerificarNit />
    </Pagina>
  );
}
