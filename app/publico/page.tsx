"use client";
// Tablero ciudadano (lienzo «Público»): sin registro, sin datos personales, las mismas cifras del gobierno.
import { useState } from "react";
import { Barra, BarrasRubro, Cop, Filtros, Folio, LineaContable, Panel, Sem, Titular, pct, useBusqueda } from "@/components/ui";
import { useDemo } from "@/lib/demo/estado";
import { nombreProveedor, semilla } from "@/lib/demo/datos";
import { barrasRubro, cifras, entregado, esPagada } from "@/lib/demo/resumen";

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

  const mapa = new Map<string, Contrato>();
  for (const r of datos.reservas) {
    const clave = `${r.proveedor}|${r.rubro}`;
    const prev = mapa.get(clave);
    if (prev) { prev.asignado += r.monto; continue; }
    const p = datos.proveedores.find((x) => x.id === r.proveedor);
    const fs = datos.facturas.filter((f) => f.proveedor === r.proveedor && f.rubro === r.rubro && f.flujo.estado !== "Rechazada");
    mapa.set(clave, {
      clave, proveedor: nombreProveedor(r.proveedor), nit: semilla.proveedores.find((x) => x.id === r.proveedor)?.nit ?? "", rubro: r.rubro,
      asignado: r.monto, facturado: fs.reduce((s, f) => s + f.evaluacion.valor, 0), entregado: fs.reduce((s, f) => s + entregado(f), 0),
      pagado: fs.filter(esPagada).reduce((s, f) => s + f.evaluacion.valor, 0), semaforo: p?.semaforo ?? "—",
    });
  }
  const contratos = [...mapa.values()].sort((a, b) => b.asignado - a.asignado);
  const rubros = [...new Set(contratos.map((x) => x.rubro))];
  const visibles = contratos.filter((x) => rubro === "todos" || x.rubro === rubro).filter((x) => coincide(x.proveedor, x.nit, x.rubro));

  const abiertas = datos.facturas.filter((f) => f.flujo.estado === "Retenida" || f.flujo.estado === "En revisión").length;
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
    <>
      <Barra />
      <main className="contenedor pila">
        <div className="cabeza">
          <div>
            <Folio seccion="tablero público" />
            <h1>¿En qué va la plata del sismo?</h1>
            <div className="sec cabeza-sub">Sismo del Eje Cafetero · portal ciudadano sin registro · sin datos personales</div>
          </div>
          <div className="cabeza-acciones">
            <button className="btn btn-sec" onClick={descargar}>Descargar datos (CSV)</button>
          </div>
        </div>

        <Titular valor={retenido} frase="retenidos antes de pagarse"
          nota={<>En <span className="mono">{retenidas}</span> facturas que una regla marcó en rojo. Ninguna se paga hasta que dos personas distintas las revisen y firmen.</>} />
        <LineaContable terminos={[
          { rotulo: "Disponible", valor: c.disponible, nota: "fondos confirmados" },
          { rotulo: "Comprometido", valor: c.comprometido, nota: pct(c.comprometido, c.disponible), op: "−" },
          { rotulo: "Saldo por asignar", valor: c.disponible - c.comprometido, nota: pct(c.disponible - c.comprometido, c.disponible), op: "=" },
          { rotulo: "Entregado con constancia", valor: c.conActa, nota: pct(c.conActa, c.disponible), aparte: true },
          { rotulo: "Girado a proveedores", valor: c.girado, nota: pct(c.girado, c.disponible), aparte: true },
        ]} />

        <div className="columnas">
          <Panel titulo="En qué se gasta" nota="millones de pesos" fuente="las mismas asignaciones, entregas y pagos que ve el gobierno" style={{ flex: "2 1 560px" }}>
            <BarrasRubro filas={barrasRubro(datos)} />
          </Panel>
          <Panel titulo="Alertas de control" style={{ flex: "1 1 300px" }}>
            <dl className="pares">
              <div><dt>Abiertas</dt><dd className="mono">{abiertas}</dd></div>
              <div><dt>Pagos retenidos</dt><dd className="mono">{retenidas}</dd></div>
              <div><dt>Resueltas con explicación</dt><dd className="mono">{resueltas}</dd></div>
              <div><dt>Vía urgente usada</dt><dd className="mono">{urgentes.length}</dd></div>
            </dl>
            {urgentes.length > 0 && (
              <ul className="sec" style={{ fontSize: 12, paddingLeft: 18, margin: "8px 0 0" }}>
                {urgentes.map((f) => <li key={f.id}>{f.id}: «{f.flujo.viaUrgente!.justificacion}»</li>)}
              </ul>
            )}
            <p className="sec" style={{ fontSize: 12, margin: "8px 0 0" }}>Cada decisión se publica con su explicación. Una alerta pide revisar: no es una acusación.</p>
          </Panel>
        </div>

        <Panel titulo="Contratos" nota="por proveedor y rubro">
          <div className="herramientas" style={{ marginBottom: 8 }}>
            <Filtros valor={rubro} onCambio={setRubro} opciones={[
              { id: "todos", texto: "Todos", n: contratos.length },
              ...rubros.map((r) => ({ id: r, texto: r })),
            ]} />
            {campo("Buscar proveedor, NIT o rubro")}
          </div>
          <table className="tabla tabla-alta">
            <thead>
              <tr><th>Proveedor</th><th>Rubro</th><th className="num">Asignado</th><th className="num">Facturado</th><th className="num">Entregado</th><th className="num">Pagado</th><th className="num">Parte del total</th><th>Semáforo</th></tr>
            </thead>
            <tbody>
              {visibles.map((x) => (
                <tr key={x.clave}>
                  <td>{x.proveedor}<div className="sec mono" style={{ fontSize: 12 }}>{x.nit}</div></td>
                  <td>{x.rubro}</td>
                  <td className="num"><Cop v={x.asignado} /></td>
                  <td className="num"><Cop v={x.facturado} /></td>
                  <td className="num mono">{x.facturado ? `${Math.round((x.entregado * 100) / x.facturado)} %` : "—"}</td>
                  <td className="num"><Cop v={x.pagado} /></td>
                  <td className="num mono">{c.comprometido ? `${((x.asignado * 100) / c.comprometido).toFixed(1).replace(".", ",")} %` : "—"}</td>
                  <td><Sem palabra={x.semaforo} /></td>
                </tr>
              ))}
              {visibles.length === 0 && <tr><td colSpan={8} className="sec">Nada coincide con la búsqueda.</td></tr>}
            </tbody>
          </table>
          <p className="sec" style={{ fontSize: 12, margin: "6px 0 0" }}>Proveedores y NIT ficticios. Entregado: lo recibido en terreno sobre lo facturado.</p>
        </Panel>
        <p className="sec" style={{ fontSize: 12, margin: 0 }}>Cifras en pesos colombianos (COP). Datos de demostración, ficticios.</p>
      </main>
    </>
  );
}
