"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Cop, EtqRubro, Etiqueta, Pagina, Sem } from "@/components/ui";
import { Ayuda } from "@/components/ayuda";
import { Icono } from "@/components/iconos";
import { useTituloPestana } from "@/components/titulo-pestana";
import { useDemo } from "@/lib/demo/estado";
import { item, nombreProveedor } from "@/lib/demo/datos";
import { etiquetaAccion } from "@/lib/demo/etiquetas";
import { nombreDeUsuario } from "@/lib/demo/usuarios";
import { TablaRevision, efectoDecision } from "../revision";

/** El dato que explica la decisión, con el enlace a donde se puede comprobar. Sigue el orden de las revisiones
 * de lib/reglas/asignacion.ts: la primera que falla es la que bloquea. */
function fuenteDeLaDecision(a: { decisionActual: string; rubro: string; municipio: string; proveedor: string; fuente: string; semaforoProveedor: string;
  revision: { montoValido: boolean; cabeTope: boolean; en054: boolean; cabeLimite: boolean; fuenteSirve: boolean } }): { texto: string; href: string } | null {
  const r = a.revision;
  if (a.decisionActual === "Bloqueada" || a.decisionActual === "Rechazada") {
    if (!r.montoValido) return null;
    if (!r.cabeTope) return { texto: `Ver el tope del rubro ${a.rubro} en Presupuesto`, href: "/presupuesto" };
    if (!r.en054) return { texto: `Ver en el mapa los municipios del Reporte 054`, href: "/mapa" };
    if (!r.cabeLimite) return { texto: `Ver el límite y lo comprometido de ${nombreProveedor(a.proveedor)}`, href: `/proveedores/${a.proveedor}` };
    if (!r.fuenteSirve) return { texto: `Ver el aporte ${a.fuente} y su saldo`, href: `/movimientos/${a.fuente}` };
  }
  if (a.semaforoProveedor === "Rojo") return { texto: `Ver por qué ${nombreProveedor(a.proveedor)} está en rojo`, href: `/proveedores/${a.proveedor}` };
  return null;
}

const TONO_VEREDICTO: Record<string, string> = { Aprobada: "veredicto-verde", "En revisión": "veredicto-ambar", Bloqueada: "veredicto-rojo", Rechazada: "veredicto-rojo" };

export default function Detalle() {
  const { id } = useParams<{ id: string }>();
  const { datos, guardado, usuario, decidirAsignacion } = useDemo();
  const [nota, setNota] = useState("");
  const [porConfirmar, setPorConfirmar] = useState<"aprobar" | "rechazar" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hecho, setHecho] = useState<string | null>(null);
  useTituloPestana(`Asignación ${id} · Centinela`);
  const volver = <Link href="/asignaciones" className="btn btn-sec"><Icono nombre="atras" tam={16} />Volver a asignaciones</Link>;
  const a = datos.asignaciones.find((x) => x.id === id);
  if (!a) return <Pagina titulo="Asignación no encontrada" roles={["coordinadora", "control_interno"]} acciones={volver}><p className="panel" style={{ margin: 0 }}>No hay una asignación con el código {id}.</p></Pagina>;

  const aporte = datos.movimientos.find((x) => x.id === a.fuente);
  const fuente = fuenteDeLaDecision(a);
  const traza = guardado.decisiones.filter((d) => d.objeto === "asignacion" && d.id === a.id);
  const facturas = datos.facturas.filter((f) => f.proveedor === a.proveedor && f.rubro === a.rubro);
  const decide = a.decisionActual === "En revisión" && (usuario?.rol === "control_interno" || usuario?.rol === "coordinadora");
  const confirmar = (accion: "aprobar" | "rechazar") => {
    const e = decidirAsignacion(a.id, accion, nota);
    setError(e);
    setHecho(e ? null : accion === "aprobar" ? "Quedó aprobada: mantiene reservados el cupo y el saldo." : "Quedó rechazada: el cupo y el saldo quedaron libres.");
    setPorConfirmar(null);
    if (!e) setNota("");
  };

  return (
    <Pagina titulo={`Asignación ${a.id}`} sub={`${nombreProveedor(a.proveedor)} · ${a.rubro} · ${a.municipio} · ${a.fecha}`} roles={["coordinadora", "control_interno", "pagos", "operador"]} acciones={volver}>
      <div className={`veredicto ${TONO_VEREDICTO[a.decisionActual] ?? ""}`}>
        <div className="veredicto-texto">
          <div className="veredicto-cabeza"><span className="sec">En qué quedó</span><Sem palabra={a.decisionActual} /><Ayuda de="Decisión" termino="decision" /></div>
          <strong>{a.revision.porQue}</strong>
          <span>{efectoDecision(a.decisionActual)}</span>
          {fuente && <Link className="veredicto-fuente" href={fuente.href}>{fuente.texto}<Icono nombre="flecha" tam={14} /></Link>}
        </div>
        <div className="veredicto-cifra"><span className="sec">Monto</span><Cop v={a.monto} /></div>
      </div>
      {hecho && <div className="aviso" role="status" style={{ color: "var(--verde)", background: "var(--verde-fondo)" }}>{hecho}</div>}

      {decide && (
        <section className="panel pila" style={{ gap: 10 }} aria-labelledby="decidir">
          <div className="panel-cabeza">
            <h2 id="decidir" style={{ margin: 0 }}>Te toca decidir</h2>
            <p className="sec" style={{ margin: 0 }}>Pasó las cuatro comprobaciones, pero el proveedor está en rojo. Mira sus alertas en la ficha del proveedor y deja una nota con el motivo.</p>
          </div>
          <label className="campo" style={{ maxWidth: 520 }}>Nota de la decisión<textarea rows={2} value={nota} onChange={(e) => setNota(e.target.value)} /></label>
          {porConfirmar ? (
            <div className="confirmar" role="alertdialog" aria-label="Confirmar la decisión">
              <span>Vas a <strong>{porConfirmar === "aprobar" ? "aprobar" : "rechazar"}</strong> la asignación {a.id}. Queda en el historial y no se puede deshacer.</span>
              <button className="btn" autoFocus onClick={() => confirmar(porConfirmar)}>Sí, confirmar</button>
              <button className="btn btn-sec" onClick={() => setPorConfirmar(null)}>Cancelar</button>
            </div>
          ) : (
            <div className="fila" style={{ gap: 8 }}>
              <button className="btn" onClick={() => setPorConfirmar("aprobar")}>Aprobar</button>
              <button className="btn btn-sec" onClick={() => setPorConfirmar("rechazar")}>Rechazar</button>
            </div>
          )}
          {error && <div className="error" role="alert">{error}</div>}
        </section>
      )}

      <div className="fila">
        <section className="panel" style={{ flex: "1 1 360px" }} aria-labelledby="datos-asignacion">
          <div className="panel-cabeza">
            <h2 id="datos-asignacion">Qué se comprometió</h2>
          </div>
          <dl className="pares">
            <div><dt>Proveedor</dt><dd><Link href={`/proveedores/${a.proveedor}`}>{nombreProveedor(a.proveedor)}</Link> <Sem palabra={a.semaforoProveedor} /></dd></div>
            <div><dt>Rubro</dt><dd><EtqRubro rubro={a.rubro} /></dd></div>
            <div><dt>Municipio</dt><dd>{a.municipio}</dd></div>
            <div><dt>Monto</dt><dd><Cop v={a.monto} /></dd></div>
            <div><dt>Fecha de la solicitud</dt><dd className="mono">{a.fecha}</dd></div>
            <div><dt>Aporte que la paga</dt><dd><Link href={`/movimientos/${a.fuente}`} className="ficha">{a.fuente}</Link> {aporte ? `${aporte.actor} · ${aporte.destino ? `solo para ${aporte.destino}` : "de uso libre"}` : ""}</dd></div>
            <div><dt>La registró</dt><dd>{nombreDeUsuario(a.asignadaPor, nombreProveedor)}</dd></div>
          </dl>
        </section>
        <section className="panel" style={{ flex: "1 1 360px" }} aria-labelledby="traza-asignacion">
          <div className="panel-cabeza">
            <h2 id="traza-asignacion">Traza</h2>
          </div>
          {traza.length === 0 ? (
            <p className="sec" style={{ margin: 0 }}>Esta asignación viene en la hoja de la demo, ya revisada. No tiene más movimientos en esta sesión.</p>
          ) : (
            <ol className="traza">
              {traza.map((d, i) => (
                <li key={i}>
                  <span className="mono sec">{d.cuando.slice(0, 16).replace("T", " ")}</span>
                  <Etiqueta tono={etiquetaAccion(d.accion).tono}>{etiquetaAccion(d.accion).texto}</Etiqueta>
                  <span>{nombreDeUsuario(d.quien, nombreProveedor)}{d.nota ? ` · ${d.nota}` : ""}</span>
                </li>
              ))}
            </ol>
          )}
          <p className="sec" style={{ margin: "10px 0 0", fontSize: 12.5 }}>Cada paso queda guardado con quién y cuándo. Nada se borra ni se edita.</p>
        </section>
      </div>

      <TablaRevision revision={a.revision} semaforo={a.semaforoProveedor} municipio={a.municipio} fuente={a.fuente} antes={false} />

      <section className="pila" style={{ gap: 8 }} aria-labelledby="facturas-asignacion">
        <div>
          <h2 id="facturas-asignacion" style={{ margin: 0 }}>Facturas de este proveedor en {a.rubro} <span className="conteo">{facturas.length}</span></h2>
          <p className="sec" style={{ margin: "4px 0 0" }}>Lo que el proveedor ha cobrado contra lo comprometido en este rubro.</p>
        </div>
        {facturas.length === 0 ? <p className="panel" style={{ margin: 0 }}>{a.decisionActual === "Bloqueada" || a.decisionActual === "Rechazada" ? "No reservó plata, así que no hay facturas contra ella." : "Todavía no hay facturas cargadas."}</p> : (
          <div className="tabla-caja"><div className="tabla-desliza" tabIndex={0} role="group" aria-label="Tabla: se desliza con las flechas si no cabe"><table className="tabla tabla-apilable">
            <thead><tr><th style={{ width: 110 }}>Factura</th><th>Ítem</th><th className="num">Valor</th><th>Estado</th><th></th></tr></thead>
            <tbody>
              {facturas.map((f) => (
                <tr key={f.id}>
                  <td><Link href={`/facturas/${f.id}`} className="ficha">{f.id}</Link></td>
                  <td className="celda-titulo"><strong>{item(f.item)?.item}</strong><div className="sec celda-sub">{f.municipio} · <span className="mono">{f.fecha}</span></div></td>
                  <td className="num" data-titulo="Valor"><Cop v={f.evaluacion.valor} /></td>
                  <td data-titulo="Estado"><Sem palabra={f.flujo.estado} /></td>
                  <td className="celda-accion"><Link href={`/facturas/${f.id}`} className="accion" aria-label={`Ver detalle de la factura ${f.id}`}>Ver detalle<Icono nombre="flecha" tam={14} /></Link></td>
                </tr>
              ))}
            </tbody>
          </table></div></div>
        )}
      </section>
    </Pagina>
  );
}
