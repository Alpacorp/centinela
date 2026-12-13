"use client";
// Tablero ciudadano (lienzo «Público»): sin registro, sin datos personales, las mismas cifras del gobierno.
import { Copiable } from "@/components/copiar";
import { useState } from "react";
import { Armazon, Cop, EtqRubro, Filtros, Migas, Panel, Sem, Titular, useBusqueda } from "@/components/ui";
import { FacturasEnElTiempo, FondoBarra, PuntosFacturas, ProveedoresBarras, RubrosGrafico } from "@/components/graficos";
import { TablaDatos } from "@/components/tabla";
import { useDemo } from "@/lib/demo/estado";
import { nombreProveedor } from "@/lib/demo/datos";
import { barrasRubro, cifras, entregado, esPagada, giradoDe } from "@/lib/demo/resumen";
import { GuiaVista } from "@/components/guia";
import { MetricaSoportes } from "@/components/soportes";
import { NOMBRE_RESERVADO, proveedoresNombrables } from "@/lib/demo/publico";

interface Contrato {
  clave: string;
  proveedor: string;
  nit: string;
  rubro: string;
  asignado: number;
  facturado: number;
  entregado: number;
  pagado: number;
  semaforo: string;
}

function csv(filas: Contrato[]): string {
  const c = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const cab = ["proveedor", "nit", "rubro", "asignado_cop", "facturado_cop", "entregado_cop", "pagado_cop", "semaforo_proveedor"];
  return [cab.join(","), ...filas.map((f) => [f.proveedor, f.nit, f.rubro, f.asignado, f.facturado, f.entregado, f.pagado, f.semaforo].map(c).join(","))].join("\n");
}

export default function Publico() {
  const { datos, guardado } = useDemo();
  const [rubro, setRubro] = useState("todos");
  const { coincide, campo } = useBusqueda();
  const c = cifras(datos);

  // Una alerta sin revisar no se publica con nombre propio (doc 02): esos proveedores salen sin nombre ni NIT.
  const nombrables = proveedoresNombrables({ proveedores: datos.proveedores, asignaciones: datos.asignaciones, decisiones: guardado.decisiones });
  // Primero, una fila por proveedor y rubro, con lo asignado sumado.
  const pares = new Map<string, { proveedor: string; rubro: string; asignado: number }>();
  for (const r of datos.reservas) {
    const k = `${r.proveedor}|${r.rubro}`;
    const prev = pares.get(k);
    if (prev) prev.asignado += r.monto;
    else pares.set(k, { proveedor: r.proveedor, rubro: r.rubro, asignado: r.monto });
  }
  // Después, los proveedores con alertas por revisar de un rubro se juntan en una sola fila: la plata se ve, la cara no.
  const mapa = new Map<string, Contrato>();
  for (const x of pares.values()) {
    const fs = datos.facturas.filter((f) => f.proveedor === x.proveedor && f.rubro === x.rubro && f.flujo.estado !== "Rechazada");
    const cifrasFila = {
      asignado: x.asignado, facturado: fs.reduce((s, f) => s + f.evaluacion.valor, 0), entregado: fs.reduce((s, f) => s + entregado(f), 0),
      pagado: fs.filter(esPagada).reduce((s, f) => s + giradoDe(f), 0),
    };
    if (nombrables.has(x.proveedor)) {
      const clave = `${x.proveedor}|${x.rubro}`;
      const semaforo = datos.proveedores.find((p) => p.id === x.proveedor)?.semaforo ?? "—";
      mapa.set(clave, { clave, proveedor: nombreProveedor(x.proveedor), nit: datos.padron.find((p) => p.id === x.proveedor)?.nit ?? "", rubro: x.rubro, ...cifrasFila, semaforo });
      continue;
    }
    const clave = `reservado|${x.rubro}`;
    const prev = mapa.get(clave);
    if (!prev) { mapa.set(clave, { clave, proveedor: NOMBRE_RESERVADO, nit: "", rubro: x.rubro, ...cifrasFila, semaforo: "En revisión" }); continue; }
    prev.asignado += cifrasFila.asignado; prev.facturado += cifrasFila.facturado; prev.entregado += cifrasFila.entregado; prev.pagado += cifrasFila.pagado;
  }
  const contratos = [...mapa.values()].sort((a, b) => b.asignado - a.asignado);
  const rubros = [...new Set(contratos.map((x) => x.rubro))];
  const visibles = contratos.filter((x) => rubro === "todos" || x.rubro === rubro).filter((x) => coincide(x.proveedor, x.nit, x.rubro));

  const barras = barrasRubro(datos);
  const fechadas = datos.facturas.map((f) => ({ id: f.id, rubro: f.rubro, valor: f.evaluacion.valor, estado: f.flujo.estado, fecha: f.fecha }));
  const puntos = fechadas;
  const porProveedor = new Map<string, { clave: string; nombre: string; valor: number; semaforo: string }>();
  for (const x of contratos) {
    const k = x.nit || "reservado";
    const prev = porProveedor.get(k);
    if (prev) prev.valor += x.asignado;
    else porProveedor.set(k, { clave: k, nombre: x.proveedor, valor: x.asignado, semaforo: x.semaforo });
  }
  const proveedores = [...porProveedor.values()];
  const lasRetenidas = datos.facturas.filter((f) => f.flujo.estado === "Retenida");
  const retenidas = lasRetenidas.length;
  const retenido = lasRetenidas.reduce((t, f) => t + f.evaluacion.valor, 0);
  const resueltas = new Set(guardado.decisiones.filter((d) => d.objeto === "factura" && d.accion !== "cargar" && d.nota).map((d) => d.id)).size;
  const urgentes = datos.facturas.filter((f) => f.flujo.viaUrgente);

  const descargar = () => {
    const url = URL.createObjectURL(new Blob(["﻿" + csv(contratos)], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "centinela-contratos-demo.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Armazon completa>
      <main className="contenido pila" id="contenido">
        <Migas />
        <div className="cabeza">
          <div>
            <h1>¿En qué va la plata del sismo?</h1>
            <div className="sec cabeza-sub">Sismo del Eje Cafetero · portal ciudadano sin registro · sin datos personales</div>
          </div>
          <div className="cabeza-acciones">
            <button className="btn btn-sec" onClick={descargar}>Descargar datos (CSV)</button>
          </div>
        </div>
        <GuiaVista />

        <Titular valor={retenido} frase="retenidos antes de pagarse"
          nota={<>En <span className="mono">{retenidas}</span> facturas que una regla marcó en rojo. Ninguna se paga hasta que dos personas distintas las revisen y firmen.</>} />
        <Panel titulo="Cómo va el fondo" nota="pasa el cursor o toca cada parte para ver la cifra" fuente="las mismas asignaciones, entregas y pagos que ve el gobierno">
          <FondoBarra filas={barras} disponible={c.disponible} />
        </Panel>

        <MetricaSoportes datos={datos} />
        <div className="columnas">
          <Panel titulo="En qué se gasta" nota="cada rubro contra su tope" fuente="asignaciones aprobadas y entregas confirmadas" style={{ flex: "2 1 560px" }}>
            <RubrosGrafico filas={barras} />
          </Panel>
          <Panel titulo="A quién se le asigna" nota="proveedores por monto asignado" fuente="asignaciones aprobadas" style={{ flex: "1 1 300px" }}>
            <ProveedoresBarras items={proveedores} />
          </Panel>
        </div>

        <div className="columnas">
          <Panel titulo="Cómo va cada factura" nota="cuántas hay en cada estado" style={{ flex: "1 1 360px" }}>
            <PuntosFacturas facturas={puntos} />
            <p className="sec" style={{ fontSize: 12, margin: "12px 0 0" }}>
              {resueltas > 0 && <><span className="mono">{resueltas}</span> {resueltas === 1 ? "decisión publicada" : "decisiones publicadas"} con su explicación. </>}
              Una alerta pide revisar: no es una acusación.
            </p>
            {urgentes.length > 0 && (
              <ul className="sec" style={{ fontSize: 12, paddingLeft: 18, margin: "6px 0 0" }}>
                {urgentes.map((f) => <li key={f.id}>Vía urgente en {f.id}: «{f.flujo.viaUrgente!.justificacion}»</li>)}
              </ul>
            )}
          </Panel>
          <Panel titulo="Facturas en el tiempo" nota="valor por día, según su estado" fuente="facturas cargadas en Centinela" style={{ flex: "1 1 420px" }}>
            <FacturasEnElTiempo facturas={fechadas} />
          </Panel>
        </div>

        <Panel titulo="Contratos" nota="por proveedor y rubro">
          <div className="herramientas">
            <Filtros valor={rubro} onCambio={setRubro} opciones={[
              { id: "todos", texto: "Todos", n: contratos.length },
              ...rubros.map((r) => ({ id: r, texto: r })),
            ]} />
            {campo("Buscar proveedor, NIT o rubro")}
          </div>
          <TablaDatos filas={visibles} clave={(x) => x.clave} porPagina={10} rotulo="Contratos" vacio="Nada coincide con la búsqueda." columnas={[
            { id: "proveedor", titulo: "Proveedor", movil: "titulo", orden: (x) => x.proveedor, celda: (x) => <><strong>{x.proveedor}</strong><div className="sec celda-sub">{x.nit ? <>NIT <Copiable valor={x.nit} de="NIT" /></> : "El nombre se publica cuando control interno revise sus alertas"}</div></> },
            { id: "rubro", titulo: "Rubro", orden: (x) => x.rubro, celda: (x) => <EtqRubro rubro={x.rubro} /> },
            { id: "asignado", titulo: "Asignado", num: true, orden: (x) => x.asignado, celda: (x) => <Cop v={x.asignado} /> },
            { id: "facturado", titulo: "Facturado", num: true, orden: (x) => x.facturado, celda: (x) => <Cop v={x.facturado} /> },
            { id: "entregado", titulo: "Entregado", num: true, orden: (x) => (x.facturado ? x.entregado / x.facturado : -1), celda: (x) => <span className="mono">{x.facturado ? `${Math.round((x.entregado * 100) / x.facturado)} %` : "—"}</span> },
            { id: "pagado", titulo: "Pagado", num: true, orden: (x) => x.pagado, celda: (x) => <Cop v={x.pagado} /> },
            { id: "parte", titulo: "Parte del total", num: true, orden: (x) => x.asignado, celda: (x) => <span className="mono">{c.comprometido ? `${((x.asignado * 100) / c.comprometido).toFixed(1).replace(".", ",")} %` : "—"}</span> },
            { id: "semaforo", titulo: "Semáforo", ancho: 120, orden: (x) => x.semaforo, celda: (x) => <Sem palabra={x.semaforo} /> },
          ]} />
          <p className="sec" style={{ fontSize: 12, margin: "6px 0 0" }}>Proveedores y NIT ficticios. Entregado: lo recibido en terreno sobre lo facturado. Una alerta sin revisar no se publica con nombre propio: puede ser un error y dañar a un proveedor honesto.</p>
        </Panel>
      </main>
    </Armazon>
  );
}
