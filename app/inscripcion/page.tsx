"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Pagina } from "@/components/armazon";
import { Copiable } from "@/components/copiar";
import { Icono } from "@/components/iconos";
import { Cop, Sem } from "@/components/ui";
import { parametros } from "@/lib/demo/datos";
import { useDemo } from "@/lib/demo/estado";
import { EJEMPLOS_INSCRIPCION, consultaDesdeFuentes, estadoInscripcion, evaluarInscripcion, type ConsultaNit } from "@/lib/demo/inscripcion";
import { nombreDeUsuario } from "@/lib/demo/usuarios";
import { nombreProveedor } from "@/lib/demo/datos";
import { diasEntre } from "@/lib/reglas/numeros";
import type { VerificacionProveedor } from "@/lib/croma/proveedor";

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
  const puedeInscribir = usuario?.rol === "contratista";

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
  const evaluado = (id: string) => datos.proveedores.find((p) => p.id === id);

  return (
    <Pagina titulo={puedeInscribir ? "Inscripción de proveedores" : "Inscripciones de proveedores"} miga="Inscripción"
      sub="Una empresa se inscribe solo con su NIT y un correo. Centinela consulta las fuentes oficiales, le pone semáforo y le calcula el límite: no hay que subir papeles."
      roles={["contratista", "coordinadora", "control_interno", "operador", "pagos"]}>
      <ol className="whatsapp-pasos" aria-label="Cómo funciona la inscripción">
        <li><strong>Escribes el NIT.</strong> La empresa ya debe estar registrada como proveedor en el SECOP. Centinela lo comprueba y consulta además el RUES, la DIAN y el SIGEP.</li>
        <li><strong>Ves qué dicen las fuentes.</strong> Cada regla con su dato, y el semáforo que resulta. Lo que una fuente no responde nunca sale en verde.</li>
        <li><strong>Queda inscrita.</strong> Con su límite de contratación, lista para recibir asignaciones. Si salió con alertas, una persona la revisa antes de comprometer plata.</li>
      </ol>

      <div className="requisito" role="note">
        <Icono nombre="control" tam={18} />
        <span><strong>Requisito: estar en el SECOP.</strong> Solo se puede inscribir una empresa que ya esté registrada como proveedor en el SECOP, el sistema de compras públicas. Si no aparece ahí, primero debe registrarse en el SECOP y después volver.</span>
      </div>

      {creado && (
        <div className="aviso" role="status" style={{ color: "var(--verde)", background: "var(--verde-fondo)", borderColor: "transparent" }}>
          {nombreProveedor(creado)} quedó inscrita como <strong>{creado}</strong>. Ya aparece abajo y en la lista de proveedores. <Link href={`/proveedores/${creado}`}>Ver su ficha</Link>
        </div>
      )}

      {puedeInscribir ? (
        <section className="panel pila" style={{ gap: 12 }} aria-labelledby="inscribir">
          <div className="panel-cabeza">
            <h2 id="inscribir">Inscribir una empresa</h2>
            <span className="sec">Requisito: estar en el SECOP. Fuentes: RUES y SECOP, por medio de Croma; la DIAN y el SIGEP quedan como dato pendiente.</span>
          </div>
          <form className="fila verificar-forma" onSubmit={enviar}>
            <label className="campo">NIT sin dígito de verificación
              <input className="mono" inputMode="numeric" value={nit} onChange={(e) => setNit(limpio(e.target.value))} placeholder="Ej. 999200001" />
            </label>
            <button className="btn" type="submit" disabled={nit.length < 6 || estado.fase === "consultando"}>
              <Icono nombre="buscar" tam={16} />{estado.fase === "consultando" ? "Consultando…" : "Consultar el NIT"}
            </button>
          </form>
          <div className="inscripcion-ejemplos">
            <span className="sec">Para probar sin una empresa real, cuatro NIT ficticios:</span>
            <ul className="lista-fichas">
              {EJEMPLOS_INSCRIPCION.map((x) => (
                <li key={x.nit}><button type="button" className="btn btn-sec btn-chico" title={x.pista} onClick={() => { setNit(x.nit); void consultar(x.nit); }}><span className="mono">{x.nit}</span> · {x.pista}</button></li>
              ))}
            </ul>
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
              <div className="tabla-caja"><div className="tabla-desliza" tabIndex={0} role="group" aria-label="Tabla: se desliza con las flechas si no cabe"><table className="tabla">
                <caption className="solo-lector">Lo que dicen las fuentes, regla por regla</caption>
                <thead><tr><th>Regla</th><th>Dato</th><th>Fuente</th><th>Resultado</th></tr></thead>
                <tbody>
                  <tr><td><strong>Registrada en el SECOP (requisito)</strong></td><td>{ev.cumpleRequisito ? "Tiene perfil de proveedor" : "Sin perfil de proveedor"}</td><td className="sec">SECOP</td><td>{ev.cumpleRequisito ? <Sem palabra="Cumple" /> : <span className="sem sem-rojo">No cumple</span>}</td></tr>
                  {ev.reglas.map((r) => (
                    <tr key={r.clave}><td><strong>{r.regla}</strong></td><td>{r.dato}</td><td className="sec">{r.fuente}</td><td>{r.revisar ? <Sem palabra="Revisar" /> : <Sem palabra="Sin alerta" />}</td></tr>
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
                  <p><strong>¿Inscribir a {consulta.nombre}?</strong> Queda con semáforo {ev.semaforo.toLowerCase()} y un límite de <Cop v={ev.limite} />, a nombre de {usuario ? nombreDeUsuario(usuario.id, nombreProveedor) : ""}. La inscripción no se borra.</p>
                  <div className="fila"><button className="btn" autoFocus onClick={inscribir}>Sí, inscribir</button><button className="btn btn-sec" onClick={() => setConfirmando(false)}>Volver</button></div>
                </div>
              )}
            </div>
          )}
        </section>
      ) : (
        <p className="panel" style={{ margin: 0 }}>La inscripción la hace cada empresa, entrando como <strong>Contratista</strong>, con su NIT y un correo. Aquí ves el estado de las que se han inscrito.</p>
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
                    <td><Link href={`/proveedores/${p.id}`} className="accion" aria-label={`Ver la ficha de ${p.nombre}`}>Ver ficha<Icono nombre="flecha" tam={14} /></Link></td>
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
