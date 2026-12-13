"use client";
import { Copiable } from "@/components/copiar";
import Link from "next/link";
import { useRef } from "react";
import { Icono } from "@/components/iconos";
import { Cop, EtqAlertas, Pagina, Sem } from "@/components/ui";
import { TablaDatos, type Columna } from "@/components/tabla";
import { VerificarNit } from "@/components/verificar-nit";
import { useDemo } from "@/lib/demo/estado";
import { parametros } from "@/lib/demo/datos";
import { NOMBRES_ALERTA_PROVEEDOR } from "@/lib/reglas";

export default function Proveedores() {
  const { datos } = useDemo();
  type Fila = (typeof datos.proveedores)[number];
  const base = (p: Fila) => datos.padron.find((x) => x.id === p.id)!;
  const alertas = (p: Fila) => (Object.keys(p.alertas) as (keyof typeof p.alertas)[]).filter((k) => p.alertas[k]).map((k) => NOMBRES_ALERTA_PROVEEDOR[k]);
  const columnas: Columna<Fila>[] = [
    { id: "id", titulo: "Código", ancho: 90, orden: (p) => p.id, celda: (p) => <Link href={`/proveedores/${p.id}`} className="ficha">{p.id}</Link> },
    { id: "nombre", titulo: "Proveedor", movil: "titulo", orden: (p) => base(p).nombre ?? "", celda: (p) => <><strong>{base(p).nombre}</strong><div className="sec celda-sub">NIT <Copiable valor={base(p).nit} de="NIT" /></div></> },
    { id: "limite", titulo: "Límite", num: true, ancho: 150, orden: (p) => p.limite, celda: (p) => <Cop v={p.limite} /> },
    { id: "comprometido", titulo: "Comprometido", num: true, ancho: 150, orden: (p) => p.comprometido, celda: (p) => <Cop v={p.comprometido} /> },
    { id: "alertas", titulo: "Alertas", orden: (p) => alertas(p).length, celda: (p) => <EtqAlertas alertas={alertas(p).map((nombre) => ({ nombre }))} /> },
    { id: "semaforo", titulo: "Semáforo", ancho: 120, orden: (p) => p.semaforo, celda: (p) => <Sem palabra={p.semaforo} /> },
  ];
  const modal = useRef<HTMLDialogElement>(null);
  const cuantos = (s: string) => datos.proveedores.filter((p) => p.semaforo === s).length;
  const SEMAFORO = [
    { palabra: "Rojo", ayuda: `Sancionado, con conflicto de interés o con dos alertas o más. Sus facturas suman ${parametros.w_rojo} puntos de riesgo.` },
    { palabra: "Amarillo", ayuda: "Tiene una alerta. Sus asignaciones y facturas se revisan con más cuidado." },
    { palabra: "Verde", ayuda: "Sin alertas en RUES, SECOP, Procuraduría ni SIGEP." },
  ];
  return (
    <Pagina titulo="Proveedores" sub="Validados contra RUES, SECOP, Procuraduría y SIGEP. En la demo los proveedores y sus NIT son ficticios."
      roles={["coordinadora", "control_interno"]}
      acciones={<>
        <ul className="indicadores" aria-label="Qué significa cada color del semáforo">
          {SEMAFORO.map((x, i) => (
            <li key={x.palabra} className="indicador" tabIndex={0} aria-describedby={`semaforo-ayuda-${i}`}>
              <Sem palabra={x.palabra} /><span className="mono">{cuantos(x.palabra)}</span>
              <span role="tooltip" id={`semaforo-ayuda-${i}`} className="indicador-globo">{x.ayuda}</span>
            </li>
          ))}
        </ul>
        <button type="button" className="btn" onClick={() => modal.current?.showModal()}><Icono nombre="buscar" tam={16} />Verificar un NIT real</button>
      </>}>
      <TablaDatos filas={datos.proveedores} columnas={columnas} clave={(p) => p.id} porPagina={0} rotulo="Proveedores" />
      <dialog ref={modal} className="modal" aria-label="Verificar un NIT real" onClick={(e) => { if (e.target === e.currentTarget) modal.current?.close(); }}>
        <button type="button" className="modal-cerrar" aria-label="Cerrar" onClick={() => modal.current?.close()}><Icono nombre="cerrar" tam={18} /></button>
        <VerificarNit />
      </dialog>
    </Pagina>
  );
}
