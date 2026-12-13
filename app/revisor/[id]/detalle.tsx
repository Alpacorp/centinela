"use client";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Cop, EtqRubro, Etiqueta, Pagina, Sem } from "@/components/ui";
import { FirmaVista } from "@/components/firma";
import { Icono } from "@/components/iconos";
import { useTituloPestana } from "@/components/titulo-pestana";
import { useDemo } from "@/lib/demo/estado";
import { item, nombreProveedor } from "@/lib/demo/datos";
import { estadoEntrega, fotosDeEjemplo, type EstadoEntrega } from "@/lib/demo/entregas";
import { etapaEnCurso, etapasFactura, leTocaFactura } from "@/lib/demo/etapas";
import { etiquetaAccion } from "@/lib/demo/etiquetas";
import { nombreDeUsuario } from "@/lib/demo/usuarios";

const QUE_SIGNIFICA: Record<EstadoEntrega, string> = {
  Completa: "Llegó todo lo esperado.",
  "En seguimiento": "Llegó menos y control interno todavía revisa la factura.",
  "Con novedad": "Llegó menos y la factura ya se decidió. La novedad queda en el historial.",
};
const TONO: Record<EstadoEntrega, string> = { Completa: "veredicto-verde", "En seguimiento": "veredicto-ambar", "Con novedad": "veredicto-rojo" };

export default function Detalle() {
  const { id } = useParams<{ id: string }>();
  const { datos, guardado } = useDemo();
  useTituloPestana(`Entrega ${id} · Centinela`);
  const volver = <Link href="/revisor" className="btn btn-sec"><Icono nombre="atras" tam={16} />Volver a mis entregas</Link>;
  const f = datos.facturas.find((x) => x.id === id);
  if (!f) return <Pagina titulo="Entrega no encontrada" roles={["revisor"]} acciones={volver}><p className="panel" style={{ margin: 0 }}>No hay una entrega con el código {id}.</p></Pagina>;
  if (!f.recibido) {
    return (
      <Pagina titulo={`Entrega de ${f.id}`} sub="Todavía no está confirmada." roles={["revisor"]} acciones={volver}>
        <p className="panel" style={{ margin: 0 }}>Esta entrega sigue pendiente. Confírmala en «Por confirmar», en Mis entregas.</p>
      </Pagina>
    );
  }

  const estado = estadoEntrega(f) ?? "Completa";
  const recibida = f.cantidadRecibida ?? f.cantidad;
  const propia = guardado.entregas[f.id];
  // Una entrega confirmada en esta demo no trae foto: aquí no hay cámara. Las de la hoja traen fotos de ejemplo.
  const fotos = propia ? [] : fotosDeEjemplo(f.rubro);
  const traza = guardado.decisiones.filter((d) => d.objeto === "factura" && d.id === f.id);
  const conPrimeraFirma = guardado.liberaciones.some((l) => l.factura === f.id);
  const etapas = etapasFactura(f, conPrimeraFirma);
  const { etapa, paso } = etapaEnCurso(etapas);
  const leToca = leTocaFactura(f, conPrimeraFirma);
  const unidad = item(f.item)?.unidad;

  return (
    <Pagina titulo={`Entrega de ${f.id}`} sub={<>{item(f.item)?.item} · {f.municipio} · {nombreProveedor(f.proveedor)}</>} roles={["revisor"]} acciones={volver}>
      <div className={`veredicto ${TONO[estado]}`}>
        <div className="veredicto-texto">
          <div className="veredicto-cabeza"><span className="sec">Tu revisión</span><Sem palabra={estado} /></div>
          <strong>{recibida === f.cantidad ? `Recibiste ${recibida.toLocaleString("es-CO")} de ${f.cantidad.toLocaleString("es-CO")}: completo.` : `Recibiste ${recibida.toLocaleString("es-CO")} de ${f.cantidad.toLocaleString("es-CO")}: faltaron ${(f.cantidad - recibida).toLocaleString("es-CO")}.`}</strong>
          <span>{QUE_SIGNIFICA[estado]} Lo confirmado no se edita: queda como constancia.</span>
        </div>
        <div className="veredicto-cifra"><span className="sec">La factura hoy</span><Sem palabra={f.flujo.estado} /></div>
      </div>

      <div className="fila">
        <section className="panel" style={{ flex: "1 1 360px" }} aria-labelledby="datos-entrega">
          <div className="panel-cabeza">
            <h2 id="datos-entrega">Lo que confirmaste</h2>
          </div>
          <dl className="pares">
            <div><dt>Qué llegó</dt><dd>{item(f.item)?.item}</dd></div>
            <div><dt>Rubro</dt><dd><EtqRubro rubro={f.rubro} /></dd></div>
            <div><dt>Lugar</dt><dd>{f.municipio}</dd></div>
            <div><dt>Proveedor</dt><dd>{nombreProveedor(f.proveedor)}</dd></div>
            <div><dt>Se cuenta por</dt><dd>{unidad}</dd></div>
            <div><dt>Esperado</dt><dd><span className="mono">{f.cantidad.toLocaleString("es-CO")}</span></dd></div>
            <div><dt>Recibido</dt><dd><span className="mono">{recibida.toLocaleString("es-CO")}</span></dd></div>
            <div><dt>Diferencia</dt><dd>{recibida === f.cantidad ? "Ninguna" : <strong style={{ color: "var(--rojo)" }}>Faltaron <span className="mono">{(f.cantidad - recibida).toLocaleString("es-CO")}</span></strong>}</dd></div>
            <div><dt>Observación</dt><dd>{propia?.observacion || (recibida < f.cantidad ? "Llegó menos de lo esperado" : "Sin observación")}</dd></div>
            <div><dt>Confirmó</dt><dd>{propia ? nombreDeUsuario(propia.revisor, nombreProveedor) : "Revisor en terreno (dato de la hoja de la demo)"}</dd></div>
            <div><dt>Valor de la factura</dt><dd><Cop v={f.evaluacion.valor} /></dd></div>
          </dl>
        </section>
        <section className="panel pila" style={{ flex: "1 1 360px", gap: 10 }} aria-labelledby="fotos-entrega">
          <div className="panel-cabeza">
            <h2 id="fotos-entrega" style={{ margin: 0 }}>Fotos de la entrega</h2>
          </div>
          {fotos.length === 0 ? (
            <p className="sec" style={{ margin: 0 }}>Sin foto: esta entrega se confirmó desde la demo, donde no hay cámara.</p>
          ) : (
            <>
              <ul className="fotos fotos-grandes">
                {fotos.map((x) => (
                  <li key={x.src}>
                    <a href={x.src} target="_blank" rel="noopener noreferrer" title="Abrir la foto en otra pestaña">
                      <Image src={x.src} alt={x.alt} width={x.ancho} height={x.alto} sizes="(max-width: 760px) 90vw, 320px" />
                      <span className="solo-lector"> (abre en otra pestaña)</span>
                    </a>
                    <span>{x.pie}</span>
                  </li>
                ))}
              </ul>
              <p className="sec" style={{ margin: 0, fontSize: 12.5 }}>Solo consulta: una foto cargada no se cambia ni se borra. Son fotos de ejemplo, de dominio público; no son de esta entrega.</p>
            </>
          )}
        </section>
      </div>

      <section className="panel pila" style={{ gap: 10 }} aria-labelledby="firmas-entrega">
        <div className="panel-cabeza">
          <h2 id="firmas-entrega" style={{ margin: 0 }}>Firmas del acta <span className="conteo">3 de 3</span></h2>
          <p className="sec" style={{ margin: 0 }}>El acta de la entrega lleva tres firmas: la del revisor, la del representante del proveedor en el sitio y la de quien recibe por la comunidad. Con las tres queda la constancia; después no se cambian.</p>
        </div>
        {propia ? (
          <div className="firmas-vistas">
            <FirmaVista rotulo="Revisor" firma={{ nombre: nombreDeUsuario(propia.revisor, nombreProveedor), trazo: "" }} />
            <FirmaVista rotulo="Proveedor · representante en el sitio" firma={propia.firmas.entrega} />
            <FirmaVista rotulo="Comunidad · quien recibe" firma={propia.firmas.recibe} />
          </div>
        ) : (
          <div className="firmas-vistas">
            <FirmaVista rotulo="Revisor" firma={{ nombre: "Revisor en terreno", trazo: "" }} />
            <FirmaVista rotulo="Proveedor · representante en el sitio" firma={{ nombre: `Delegado de ${nombreProveedor(f.proveedor)}`, trazo: "" }} />
            <FirmaVista rotulo="Comunidad · quien recibe" firma={{ nombre: `Responsable del punto en ${f.municipio}`, trazo: "" }} />
          </div>
        )}
        {!propia && <p className="sec" style={{ margin: 0, fontSize: 12.5 }}>Firmas de ejemplo: la hoja de la demo trae la entrega ya firmada, sin el trazo ni el nombre de las personas.</p>}
      </section>

      <section className="panel pila" style={{ gap: 10 }} aria-labelledby="que-paso">
        <div className="panel-cabeza">
          <h2 id="que-paso" style={{ margin: 0 }}>Qué pasó después con la factura</h2>
        </div>
        <p style={{ margin: 0 }}>
          Va en <strong>{etapa.nombre}</strong> <span className="sec">(paso {paso} de {etapas.length} · {etapa.detalle})</span>.{" "}
          {leToca ? `Le toca a ${leToca}.` : f.flujo.estado === "Pagada" ? "Ya se pagó." : "Ya no hay nada que decidir."}
        </p>
        {traza.length === 0 ? (
          <p className="sec" style={{ margin: 0 }}>La hoja de la demo trae esta entrega ya confirmada. Todavía no hay más movimientos sobre la factura en esta sesión.</p>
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
        <div><Link href={`/facturas/${f.id}`} className="accion">Ver el expediente completo de la factura {f.id}<Icono nombre="flecha" tam={14} /></Link></div>
      </section>
    </Pagina>
  );
}
