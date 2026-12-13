"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Pagina } from "@/components/armazon";
import { Copiable } from "@/components/copiar";
import { Icono } from "@/components/iconos";
import { Cop, Sem, palabraVisible } from "@/components/ui";
import { parametros } from "@/lib/demo/datos";
import { useDemo } from "@/lib/demo/estado";
import { EJEMPLOS_INSCRIPCION, consultaDesdeFuentes, estadoInscripcion, evaluarInscripcion, type ConsultaNit } from "@/lib/demo/inscripcion";
import { nombreDeUsuario } from "@/lib/demo/usuarios";
import { useEntrar } from "@/components/entradas";
import { Vinculacion } from "@/components/vinculacion";
import { ROLES_INSCRIBEN } from "@/lib/demo/eventos";
import { nombreProveedor } from "@/lib/demo/datos";
import { diasEntre } from "@/lib/reglas/numeros";
import type { VerificacionProveedor } from "@/lib/croma/proveedor";

// Los tres pasos, cortos: el detalle de cada regla sale en la tabla de resultados.
const PASOS = [
  { titulo: "Escribe el NIT", que: "La empresa ya debe estar en el SECOP" },
  { titulo: "Mira qué dicen las fuentes", que: "Regla por regla, con su semáforo" },
  { titulo: "Inscríbela", que: "Queda con su límite, lista para asignar" },
];

/** Qué consulta Centinela, en fichas. El SECOP es requisito; lo que no responde cuenta como alerta. */
function FuentesQueRevisa() {
  return (
    <aside className="insc-fuentes" aria-label="Qué se consulta">
      <p className="antetitulo" style={{ margin: 0 }}>Qué se consulta</p>
      <ul>
        <li><span className="ficha">SECOP</span><span>Registro como proveedor · <strong>requisito</strong></span></li>
        <li><span className="ficha">RUES</span><span>Matrícula, fecha de creación y renovación</span></li>
        <li><span className="ficha">DIAN</span><span>Facturación electrónica · dato pendiente</span></li>
        <li><span className="ficha">SIGEP</span><span>Servidores públicos · dato pendiente</span></li>
      </ul>
      <p className="sec" style={{ margin: 0, fontSize: 12.5 }}>Lo que una fuente no responde cuenta como alerta, nunca como verde.</p>
    </aside>
  );
}

type Fase = { fase: "inicio" } | { fase: "consultando" } | { fase: "error"; mensaje: string } | { fase: "listo"; consulta: ConsultaNit };

const limpio = (nit: string) => nit.replace(/[\s.]/g, "").replace(/-\d$/, "").replace(/\D/g, "").slice(0, 15);

export default function Inscripcion() {
  const { datos, usuario, inscribirProveedor } = useDemo();
  const [nit, setNit] = useState("");
  const [correo, setCorreo] = useState("");
  const [estado, setEstado] = useState<Fase>({ fase: "inicio" });
  const [confirmando, setConfirmando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [creado, setCreado] = useState<string | null>(null);
  const puedeInscribir = Boolean(usuario && ROLES_INSCRIBEN.includes(usuario.rol));
  const esEmpresa = usuario?.rol === "contratista";
  const entrar = useEntrar();

  async function consultar(valor: string) {
    setCreado(null); setError(null); setConfirmando(false);
    const yaInscrito = datos.padron.find((p) => p.nit === valor);
    if (yaInscrito) { setEstado({ fase: "error", mensaje: `Ese NIT ya está inscrito: ${nombreProveedor(yaInscrito.id)} (${yaInscrito.id}).` }); return; }
    const ejemplo = EJEMPLOS_INSCRIPCION.find((x) => x.nit === valor);
    if (ejemplo) { setEstado({ fase: "listo", consulta: ejemplo }); return; }
    if (valor.startsWith("999")) { setEstado({ fase: "error", mensaje: "Los NIT que empiezan por 999 son ficticios. Usa uno de los cuatro de ejemplo o el NIT de una empresa real." }); return; }
    setEstado({ fase: "consultando" });
    try {
      const r = await fetch("/api/croma/proveedor", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nit: valor }) });
      const j = (await r.json()) as { ok: boolean; error?: string; sinLlave?: boolean; verificacion?: VerificacionProveedor };
      if (!j.ok || !j.verificacion) {
        setEstado({ fase: "error", mensaje: j.sinLlave ? "La consulta en línea no está conectada en este servidor. Prueba con uno de los NIT de ejemplo." : j.error ?? "No se pudo consultar el NIT." });
        return;
      }
      const consulta = consultaDesdeFuentes(j.verificacion);
      setEstado(consulta ? { fase: "listo", consulta } : { fase: "error", mensaje: "Ese NIT no aparece en el RUES: sin matrícula mercantil no se puede inscribir." });
    } catch {
      setEstado({ fase: "error", mensaje: "No se pudo llegar al servidor." });
    }
  }
  const enviar = (e: FormEvent) => { e.preventDefault(); if (nit.length >= 6) void consultar(nit); };

  const consulta = estado.fase === "listo" ? estado.consulta : null;
  const ev = consulta ? evaluarInscripcion(consulta) : null;
  const correoValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim());
  const tardio = diasEntre(ev?.tarde ?? parametros.fecha_emergencia, parametros.fecha_emergencia) > parametros.tarde_dias;

  const inscribir = () => {
    if (!consulta) return;
    const r = inscribirProveedor({ ...consulta, correo: correo.trim() });
    setConfirmando(false);
    if ("error" in r) { setError(r.error); return; }
    setCreado(r.id); setEstado({ fase: "inicio" }); setNit(""); setCorreo(""); setError(null);
  };

  const nuevos = [...datos.inscritos].reverse();
  // En qué paso va: 1 escribir el NIT, 2 ver las fuentes, 3 inscribir; 4 cuando ya quedó inscrita.
  const paso = creado && !consulta ? 4 : !consulta ? 1 : confirmando || (ev?.cumpleRequisito && correoValido) ? 3 : 2;
  const evaluado = (id: string) => datos.proveedores.find((p) => p.id === id);

  // El contratista tiene su propio flujo, aparte y antes de sus facturas: vincula su usuario a su empresa.
  if (esEmpresa) return (
    <Pagina titulo="Inscripción de tu empresa" miga="Inscripción"
      sub="Primero inscribes tu empresa con su NIT y un correo; después ves tus asignaciones y facturas.">
      <Vinculacion proveedor="P06" />
    </Pagina>
  );

  return (
    <Pagina titulo="Inscripción de proveedores" miga="Inscripción"
      sub="Con el NIT y un correo, sin papeles: Centinela consulta las fuentes oficiales y le pone semáforo y límite."
      roles={["contratista", "coordinadora", "control_interno", "operador", "pagos"]}>
      <ol className="insc-pasos" aria-label="Cómo se inscribe una empresa">
        {PASOS.map((x, i) => (
          <li key={x.titulo} data-estado={paso > i + 1 ? "hecho" : paso === i + 1 ? "actual" : undefined} aria-current={paso === i + 1 ? "step" : undefined}>
            <span className="insc-num mono" aria-hidden="true">{paso > i + 1 ? <Icono nombre="listo" tam={14} /> : i + 1}</span>
            <span><strong>{x.titulo}</strong><span className="sec">{x.que}</span></span>
          </li>
        ))}
      </ol>

      {creado && (
        <div className="aviso" role="status" style={{ color: "var(--verde)", background: "var(--verde-fondo)", borderColor: "transparent" }}>
          {nombreProveedor(creado)} quedó inscrita como <strong>{creado}</strong>. Ya aparece abajo y en la lista de proveedores. <Link href={`/proveedores/${creado}`}>Ver su ficha</Link>
        </div>
      )}

      {puedeInscribir ? (
        <section className="panel pila" style={{ gap: 14 }} aria-labelledby="inscribir">
          <div className="panel-cabeza">
            <h2 id="inscribir" style={{ margin: 0 }}>{esEmpresa ? "Inscribir tu empresa" : "Registrar un proveedor nuevo"}</h2>
            <p className="sec" style={{ margin: 0 }}>{esEmpresa ? "Escribe el NIT de tu empresa: Centinela lo valida en las fuentes y, si está en el SECOP, queda inscrita." : "Escribe el NIT: Centinela lo valida en las fuentes y, si está en el SECOP, lo registras aquí."}</p>
          </div>
          <div className="insc-arriba">
            <div className="pila" style={{ gap: 12, minWidth: 0 }}>
              <form className="fila verificar-forma" onSubmit={enviar}>
                <label className="campo">NIT sin dígito de verificación
                  <input className="mono" inputMode="numeric" value={nit} onChange={(e) => setNit(limpio(e.target.value))} placeholder="Ej. 999200001" />
                </label>
                <button className="btn" type="submit" disabled={nit.length < 6 || estado.fase === "consultando"}>
                  <Icono nombre="buscar" tam={16} />{estado.fase === "consultando" ? "Consultando…" : "Consultar el NIT"}
                </button>
              </form>
              <div className="inscripcion-ejemplos">
                <span className="sec">¿Sin una empresa real? Prueba un NIT ficticio:</span>
                <ul className="lista-fichas">
                  {EJEMPLOS_INSCRIPCION.map((x) => (
                    <li key={x.nit}><button type="button" className="btn btn-sec btn-chico" title={x.pista} onClick={() => { setNit(x.nit); void consultar(x.nit); }}><span className="mono">{x.nit}</span> · {x.pista}</button></li>
                  ))}
                </ul>
              </div>
            </div>
            <FuentesQueRevisa />
          </div>
          {estado.fase === "error" && <p className="aviso-error" role="alert">{estado.mensaje}</p>}

          {consulta && ev && (
            <div className="pila" style={{ gap: 12 }} aria-live="polite">
              {!ev.cumpleRequisito && (
                <div className="veredicto veredicto-rojo" role="alert">
                  <div className="veredicto-texto">
                    <div className="veredicto-cabeza"><span className="sem sem-rojo">No se puede inscribir</span></div>
                    <strong style={{ fontSize: 17 }}>{consulta.nombre} no está registrada en el SECOP</strong>
                    <span>{consulta.sinDato.some((x) => x.startsWith("Registro en el SECOP")) ? "El SECOP no respondió y no se pudo comprobar el registro: vuelve a consultar en unos minutos." : "Debe registrarse primero como proveedor en el SECOP y volver con el mismo NIT."}</span>
                  </div>
                </div>
              )}
              <div className={`veredicto veredicto-${ev.semaforo === "Rojo" ? "rojo" : ev.semaforo === "Amarillo" ? "ambar" : "verde"}`}>
                <div className="veredicto-texto">
                  <div className="veredicto-cabeza"><Sem palabra={ev.semaforo} /><span className="sec">{consulta.origen === "croma" ? "Consultado en fuentes oficiales" : "Datos de ejemplo de la demo"}</span></div>
                  <strong style={{ fontSize: 17 }}>{consulta.nombre}</strong>
                  <span>NIT <Copiable valor={consulta.nit} de="NIT" />{ev.semaforo === "Verde" ? " · Ninguna regla se disparó." : " · Tiene alertas: se puede inscribir, y cada asignación que reciba pasará por revisión según su semáforo."}</span>
                </div>
                <div className="veredicto-cifra"><Cop v={ev.limite} /><span className="sec">límite de contratación{tardio ? " · reducido por inscripción tardía" : ""}</span></div>
              </div>
              <div className="tabla-caja"><div className="tabla-desliza" tabIndex={0} role="group" aria-label="Tabla: se desliza con las flechas si no cabe"><table className="tabla tabla-apilable">
                <caption className="solo-lector">Lo que dicen las fuentes, regla por regla</caption>
                <thead><tr><th>Regla</th><th>Dato</th><th>Fuente</th><th>Resultado</th></tr></thead>
                <tbody>
                  <tr><td className="celda-titulo"><strong>Registrada en el SECOP (requisito)</strong></td><td data-titulo="Dato">{ev.cumpleRequisito ? "Tiene perfil de proveedor" : "Sin perfil de proveedor"}</td><td className="sec" data-titulo="Fuente">SECOP</td><td data-titulo="Resultado">{ev.cumpleRequisito ? <Sem palabra="Cumple" /> : <span className="sem sem-rojo">No cumple</span>}</td></tr>
                  {ev.reglas.map((r) => (
                    <tr key={r.clave}><td className="celda-titulo"><strong>{r.regla}</strong></td><td data-titulo="Dato">{r.dato}</td><td className="sec" data-titulo="Fuente">{r.fuente}</td><td data-titulo="Resultado">{r.revisar ? <Sem palabra="Revisar" /> : <Sem palabra="Sin alerta" />}</td></tr>
                  ))}
                </tbody>
              </table></div></div>
              {consulta.sinDato.length > 0 && (
                <p className="sec" style={{ margin: 0, fontSize: 13 }}><strong>Sin dato de la fuente:</strong> {consulta.sinDato.join(" · ")}. Lo que falta cuenta como alerta hasta que se verifique.</p>
              )}
              {ev.cumpleRequisito && <label className="campo" style={{ maxWidth: 420 }}>Correo para los avisos
                <input type="email" autoComplete="email" value={correo} onChange={(e) => setCorreo(e.target.value)} placeholder="compras@empresa.co" />
              </label>}
              {error && <p className="aviso-error" role="alert">{error}</p>}
              {!ev.cumpleRequisito ? null : !confirmando ? (
                <div className="fila" style={{ alignItems: "center", flexWrap: "wrap" }}>
                  <button className="btn" disabled={!correoValido} onClick={() => setConfirmando(true)}>Inscribir esta empresa</button>
                  {!correoValido && <span className="sec" style={{ fontSize: 13 }}>Para inscribir: escribe un correo válido.</span>}
                </div>
              ) : (
                <div className="confirmar" role="alertdialog" aria-label="Confirmar la inscripción">
                  <p><strong>¿Inscribir a {consulta.nombre}?</strong> Queda como «{palabraVisible(ev.semaforo)}» y un límite de <Cop v={ev.limite} />, a nombre de {usuario ? nombreDeUsuario(usuario.id, nombreProveedor) : ""}. La inscripción no se borra.</p>
                  <div className="fila"><button className="btn" autoFocus onClick={inscribir}>Sí, inscribir</button><button className="btn btn-sec" onClick={() => setConfirmando(false)}>Volver</button></div>
                </div>
              )}
            </div>
          )}
        </section>
      ) : (
        <section className="panel insc-otro" aria-labelledby="inscribe-contratista">
          <div className="panel-cabeza">
            <h2 id="inscribe-contratista" style={{ margin: 0 }}>Desde tu rol solo se consulta</h2>
          </div>
          <div className="insc-arriba">
            <div className="pila" style={{ gap: 10, minWidth: 0 }}>
              <p className="sec" style={{ margin: 0 }}>Registran proveedores el contratista, la coordinadora y control interno: quien paga no da de alta al proveedor. Aquí sigues el estado de las inscripciones.</p>
              <div><button type="button" className="btn" onClick={() => entrar("coord-1", "/inscripcion")}>Registrar como coordinadora<Icono nombre="flecha" tam={16} /></button></div>
            </div>
            <FuentesQueRevisa />
          </div>
        </section>
      )}

      <section className="pila" style={{ gap: 12 }} aria-labelledby="estado-inscripciones">
        <div>
          <h2 id="estado-inscripciones" style={{ margin: 0 }}>Estado de las inscripciones <span className="conteo">{nuevos.length}</span></h2>
          <p className="sec" style={{ margin: "4px 0 0" }}>Las empresas inscritas en esta demo. Las que traía la hoja están en <Link href="/proveedores">Proveedores</Link>.</p>
        </div>
        {nuevos.length === 0 ? <p className="panel" style={{ margin: 0 }}>Todavía no hay inscripciones nuevas.</p> : (
          <div className="tabla-caja"><div className="tabla-desliza" tabIndex={0} role="group" aria-label="Tabla: se desliza con las flechas si no cabe"><table className="tabla">
            <thead><tr><th>Código</th><th>Empresa</th><th>NIT</th><th>Inscrita</th><th>Semáforo</th><th className="num">Límite</th><th>Estado</th><th><span className="solo-lector">Detalle</span></th></tr></thead>
            <tbody>
              {nuevos.map((p) => {
                const e = evaluado(p.id);
                return (
                  <tr key={p.id}>
                    <td data-titulo="Código"><Link href={`/proveedores/${p.id}`} className="ficha" aria-label={`${p.id}: ficha de ${p.nombre}`}>{p.id}</Link></td>
                    <td data-titulo="Empresa"><strong>{p.nombre}</strong><div className="sec celda-sub">{p.correo} · por {nombreDeUsuario(p.inscritoPor, nombreProveedor)}</div></td>
                    <td data-titulo="NIT"><Copiable valor={p.nit} de="NIT" /></td>
                    <td data-titulo="Inscrita"><span className="mono">{p.inscripcion}</span></td>
                    <td data-titulo="Semáforo">{e && <Sem palabra={e.semaforo} />}</td>
                    <td data-titulo="Límite" className="num">{e && <Cop v={e.limite} />}</td>
                    <td data-titulo="Estado">{e && <span className={`sem sem-${e.semaforo === "Verde" ? "verde" : "ambar"}`}>{estadoInscripcion(e.semaforo)}</span>}</td>
                    <td><Link href={`/proveedores/${p.id}`} className="accion" aria-label={`Ver ficha de ${p.nombre}`}>Ver ficha<Icono nombre="flecha" tam={14} /></Link></td>
                  </tr>
                );
              })}
            </tbody>
          </table></div></div>
        )}
      </section>
    </Pagina>
  );
}
