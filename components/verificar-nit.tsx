"use client";
// Verifica una empresa real en RUES y SECOP por medio de Croma. El navegador solo habla con la ruta del servidor:
// la llave nunca llega aquí. Un NIT ya consultado sale de la caché y no gasta créditos.
import { Copiar } from "./copiar";
import { useState, type FormEvent } from "react";
import { Cop, Sem } from "@/components/ui";
import { Icono } from "@/components/iconos";
import { NOMBRES_ALERTA_PROVEEDOR } from "@/lib/reglas";
import { ALERTAS_VERIFICABLES, COSTO_VERIFICACION, type VerificacionProveedor } from "@/lib/croma/proveedor";

type Estado =
  | { fase: "inicio" } | { fase: "cargando" } | { fase: "error"; mensaje: string }
  | { fase: "listo"; v: VerificacionProveedor };

const ESTADO_FUENTE = { ok: "Respondió", sin_registro: "Sin registro", no_disponible: "No disponible" } as const;
const fecha = (iso: string | null) => (iso ? iso.slice(0, 10) : "—");

export function VerificarNit() {
  const [nit, setNit] = useState("");
  const [estado, setEstado] = useState<Estado>({ fase: "inicio" });

  async function verificar(refrescar: boolean) {
    setEstado({ fase: "cargando" });
    try {
      const r = await fetch("/api/croma/proveedor", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nit, refrescar }) });
      const j = (await r.json()) as { ok: boolean; error?: string; verificacion?: VerificacionProveedor };
      setEstado(j.ok && j.verificacion ? { fase: "listo", v: j.verificacion } : { fase: "error", mensaje: j.error ?? "No se pudo verificar." });
    } catch {
      setEstado({ fase: "error", mensaje: "No se pudo llegar al servidor." });
    }
  }
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (nit.trim()) void verificar(false);
  };

  const v = estado.fase === "listo" ? estado.v : null;
  const disparadas = v ? ALERTAS_VERIFICABLES.filter((a) => v.alertas[a] === true) : [];
  const sinDato = v ? ALERTAS_VERIFICABLES.filter((a) => v.alertas[a] === null) : [];
  const semaforo = !v ? null : disparadas.includes("sancionado") || disparadas.length >= 2 ? "Rojo" : disparadas.length === 1 ? "Amarillo" : sinDato.length ? null : "Verde";

  return (
    <section className="panel" aria-labelledby="verificar-nit">
      <div className="panel-cabeza">
        <h2 id="verificar-nit">Verificar un NIT real en fuentes oficiales</h2>
        <span className="sec">RUES y SECOP, por medio de Croma · {COSTO_VERIFICACION} créditos la primera vez; después sale de la caché</span>
      </div>
      <form className="fila verificar-forma" onSubmit={enviar}>
        <label className="campo">NIT sin dígito de verificación
          <input className="mono" inputMode="numeric" value={nit} onChange={(e) => setNit(e.target.value.replace(/[^\d]/g, "").slice(0, 15))} placeholder="Ej. 800123456" />
        </label>
        <button className="btn" type="submit" disabled={nit.length < 6 || estado.fase === "cargando"}>
          <Icono nombre="buscar" tam={16} />{estado.fase === "cargando" ? "Consultando…" : "Verificar"}
        </button>
        {v && <button className="btn btn-sec" type="button" onClick={() => void verificar(true)}>Refrescar ({COSTO_VERIFICACION} créditos)</button>}
      </form>
      {estado.fase === "inicio" && <p className="sec verificar-nota">Los proveedores de la demo son ficticios y no se consultan. Aquí se puede probar con el NIT de cualquier empresa: Centinela trae su matrícula, su trayectoria en contratación y sus sanciones, y aplica las mismas reglas.</p>}
      {estado.fase === "error" && <p className="aviso-error" role="alert">{estado.mensaje}</p>}
      {v && (
        <div className="verificar-resultado" aria-live="polite">
          <div className="fila" style={{ alignItems: "center", flexWrap: "wrap" }}>
            <strong style={{ fontSize: 16 }}>{v.nombre ?? "Sin registro en el RUES"}</strong>
            <span className="ficha">NIT {v.nit}</span><Copiar valor={v.nit} de={`NIT ${v.nit}`} />
            {semaforo ? <Sem palabra={semaforo} /> : <span className="sem sem-neutro">Verificación incompleta</span>}
            <span className="sec" style={{ marginLeft: "auto", fontSize: 12.5 }}>{v.creditos === 0 ? "De la caché: 0 créditos" : `Consulta nueva: ${v.creditos} créditos`}</span>
          </div>
          <div className="tabla-caja"><div className="tabla-desliza" tabIndex={0} role="group" aria-label="Tabla: se desliza con las flechas si no cabe"><table className="tabla tabla-apilable">
            <thead><tr><th>Regla</th><th>Dato</th><th>Fuente</th><th>Resultado</th></tr></thead>
            <tbody>
              {([
                ["recienCreado", v.fechaMatricula ? `Matrícula del ${v.fechaMatricula}` : "Sin fecha de matrícula", "RUES"],
                ["sinRenovar", v.ultimoAnoRenovado ? `Renovada en ${v.ultimoAnoRenovado}` : "Sin año de renovación", "RUES"],
                ["sinTrayectoria", v.contratosPrevios === null ? "Sin respuesta" : `${v.contratosPrevios} contratos públicos`, "SECOP"],
                ["sancionado", v.sanciones === null ? "Sin respuesta" : v.sanciones === 1 ? "1 sanción" : `${v.sanciones} sanciones`, "SECOP"],
              ] as const).map(([a, dato, fuente]) => (
                <tr key={a}>
                  <td className="celda-titulo"><strong>{NOMBRES_ALERTA_PROVEEDOR[a]}</strong></td><td data-titulo="Dato">{dato}</td><td className="sec" data-titulo="Fuente">{fuente}</td>
                  <td data-titulo="Resultado">{v.alertas[a] === null ? <span className="sem sem-neutro">Sin dato</span> : v.alertas[a] ? <Sem palabra="Revisar" /> : <Sem palabra="Sin alerta" />}</td>
                </tr>
              ))}
            </tbody>
          </table></div></div>
          <dl className="verificar-datos">
            <div><dt>Actividad</dt><dd>{v.ciiu ? <><span className="mono">{v.ciiu}</span> · {v.actividad}</> : "—"}</dd></div>
            <div><dt>Ingresos{v.anoIngresos ? ` ${v.anoIngresos}` : ""}</dt><dd>{v.ingresos === null ? "Sin dato" : <Cop v={v.ingresos} />}</dd></div>
            <div><dt>Matrícula</dt><dd>{v.estadoMatricula ?? "—"}</dd></div>
          </dl>
          {v.avisos.map((a) => <p key={a} className="sec verificar-nota"><Icono nombre="reloj" tam={14} /> {a}</p>)}
          <p className="sec verificar-nota">
            {v.fuentes.map((f) => `${f.fuente}: ${ESTADO_FUENTE[f.estado]}${f.nota ? ` (${f.nota.toLowerCase()})` : ""}${f.estado !== "no_disponible" ? ` · dato del ${fecha(f.asOf ?? f.consultadoEn)}` : ""}`).join(" · ")}.
            {" "}Solo se consultan datos de la empresa. Las alertas piden revisar: no son una conclusión.
          </p>
        </div>
      )}
    </section>
  );
}
