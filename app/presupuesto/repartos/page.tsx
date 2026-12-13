"use client";
// Reasignar entre rubros: el deslizador que pasa puntos de un rubro a otro y el historial de repartos.
// Era parte de /presupuesto; va aparte, como subsección del menú «Presupuesto» (13 de diciembre de 2026).
import Link from "next/link";
import { Fragment, useState } from "react";
import { Cop, EtqRubro, Etiqueta, Pagina, Sem } from "@/components/ui";
import { Ayuda } from "@/components/ayuda";
import { Icono } from "@/components/iconos";
import { useDemo } from "@/lib/demo/estado";
import { HOY_DEMO, nombreProveedor, parametros, semilla } from "@/lib/demo/datos";
import { nombreDeUsuario } from "@/lib/demo/usuarios";
import { estadoRubro, revisarCambio, topeRubro } from "@/lib/reglas";

// El deslizador avanza de medio punto porcentual en medio punto.
const PASO_BP = 50;

export default function Repartos() {
  return (
    <Pagina titulo="Reasignar entre rubros" miga="Reasignar entre rubros"
      sub="Para darle más a un rubro, otro cede: se pasan puntos de porcentaje y los porcentajes siempre suman 100 %. Aplica al instante y otra persona lo revisa después."
      roles={["coordinadora", "control_interno", "pagos", "operador"]}
      acciones={<Link className="btn btn-sec" href="/presupuesto"><Icono nombre="atras" tam={16} />Volver a presupuesto</Link>}>
      <Repartir />
      <Historial />
    </Pagina>
  );
}

function Repartir() {
  const { datos, usuario, repartir } = useDemo();
  const filas = datos.cuadre.filas;
  // Propuesta: le da al rubro más apretado y le quita al que tiene más saldo libre.
  const apretado = [...filas].sort((a, b) => (b.tope ? b.comprometido / b.tope : 0) - (a.tope ? a.comprometido / a.tope : 0))[0]?.nombre ?? "";
  const holgado = [...filas].filter((r) => r.nombre !== apretado).sort((a, b) => b.saldo - a.saldo)[0]?.nombre ?? "";
  const [recibe, setRecibe] = useState(apretado);
  const [cede, setCede] = useState(holgado);
  const [puntos, setPuntos] = useState(PASO_BP * 2);
  const [justificacion, setJustificacion] = useState("");
  const [porConfirmar, setPorConfirmar] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hecho, setHecho] = useState<string | null>(null);
  const puede = usuario?.rol === "coordinadora";
  const fila = (n: string) => filas.find((r) => r.nombre === n);
  const maximo = fila(cede)?.porcentajeVigenteBp ?? 0;
  const bp = Math.min(puntos, maximo);
  const cambio = { fecha: HOY_DEMO, cede, recibe, puntosBp: bp };
  const motivo = revisarCambio(cambio, semilla.rubros, datos.cambios);
  const despues = [...datos.cambios, { ...cambio, id: "nuevo" }];
  // Todos los rubros, para comparar: los dos que cambian y los demás, que se quedan como están.
  const efecto = filas.map((r) => {
    const n = r.nombre;
    const t = motivo ? { porcentajeBp: r.porcentajeVigenteBp, tope: r.tope } : topeRubro(n, datos.movimientos, semilla.rubros, despues);
    return { nombre: n, papel: n === cede ? "Cede" : n === recibe ? "Recibe" : null, antesBp: r.porcentajeVigenteBp, despuesBp: t.porcentajeBp, antes: r.tope, despues: t.tope, comprometido: r.comprometido, estadoAntes: r.estado, estadoDespues: estadoRubro(r.comprometido, t.tope, parametros) };
  });
  const dejaMal = efecto.find((e) => e.papel === "Cede" && (e.estadoDespues === "Sobrecomprometido" || e.estadoDespues === "Bloqueado") && e.estadoDespues !== e.estadoAntes);

  const aplicar = () => {
    const r = repartir(cede, recibe, bp, justificacion);
    setPorConfirmar(false);
    if ("error" in r) { setError(r.error); setHecho(null); return; }
    setError(null); setJustificacion("");
    setHecho(`Quedó aplicado como ${r.id}. Los topes ya cambiaron; control interno lo revisa después.`);
  };

  return (
    <section className="panel pila" style={{ gap: 14 }} aria-labelledby="repartir">
      <div className="panel-cabeza">
        <h2 id="repartir" style={{ margin: 0 }}>Repartir el fondo entre rubros<Ayuda de="Repartir entre rubros"
          texto="El tope de un rubro no se escribe: es su porcentaje del fondo. Para subirlo se le pasan puntos de otro rubro. Aplica al instante con la firma de la coordinadora y una segunda persona lo revisa después." /></h2>
        <p className="sec" style={{ margin: "4px 0 0" }}>
          Mueve el deslizador para pasar puntos del porcentaje de un rubro a otro. Abajo ves todos los rubros, con los dos que cambian resaltados, antes de aplicar. Las asignaciones ya hechas no cambian.
        </p>
      </div>
      <div className="fila" style={{ flexWrap: "wrap", gap: 12, alignItems: "flex-end" }}>
        <div className="campo"><span className="campo-rotulo"><label htmlFor="rp-cede">Le quita a</label></span>
          <select id="rp-cede" value={cede} onChange={(e) => { setCede(e.target.value); setPorConfirmar(false); }}>
            {filas.map((r) => <option key={r.nombre} value={r.nombre}>{r.nombre} · tiene {(r.porcentajeVigenteBp / 100).toLocaleString("es-CO")} %</option>)}
          </select></div>
        <div className="campo"><span className="campo-rotulo"><label htmlFor="rp-recibe">Le da a</label></span>
          <select id="rp-recibe" value={recibe} onChange={(e) => { setRecibe(e.target.value); setPorConfirmar(false); }}>
            {filas.map((r) => <option key={r.nombre} value={r.nombre}>{r.nombre} · tiene {(r.porcentajeVigenteBp / 100).toLocaleString("es-CO")} %</option>)}
          </select></div>
        <div className="campo deslizador"><span className="campo-rotulo"><label htmlFor="rp-puntos">Puntos que pasan</label><Ayuda de="Puntos porcentuales"
          texto="Un punto es el 1 % del fondo de uso libre. Pasar 2 puntos de Reserva a Salud baja Reserva 2 % y sube Salud 2 %: la suma sigue en 100 %." /></span>
          <div className="deslizador-fila">
            <input id="rp-puntos" type="range" min={PASO_BP} max={Math.max(PASO_BP, maximo)} step={PASO_BP} value={bp} disabled={maximo < PASO_BP}
              aria-valuetext={`${(bp / 100).toLocaleString("es-CO")} puntos porcentuales`} onChange={(e) => { setPuntos(Number(e.target.value)); setPorConfirmar(false); }} />
            <output htmlFor="rp-puntos" className="mono deslizador-valor">{(bp / 100).toLocaleString("es-CO", { minimumFractionDigits: 1 })} pts</output>
          </div>
          <span className="campo-ayuda">De {(PASO_BP / 100).toLocaleString("es-CO")} en {(PASO_BP / 100).toLocaleString("es-CO")}, hasta los {(maximo / 100).toLocaleString("es-CO")} puntos que tiene {cede}.</span>
        </div>
      </div>

      <div className="tabla-caja"><div className="tabla-desliza" tabIndex={0} role="group" aria-label="Tabla: se desliza con las flechas si no cabe"><table className="tabla tabla-compacta tabla-apilable">
        <caption className="tabla-titulo">Cómo quedan todos los rubros <span className="sec">· solo cambian el que cede y el que recibe</span></caption>
        <thead><tr><th>Rubro</th><th className="num">Porcentaje</th><th className="num">Tope hoy</th><th className="num">Tope después</th><th className="num">Comprometido</th><th>Cómo queda</th></tr></thead>
        <tbody>
          {efecto.map((e) => (
            <tr key={e.nombre} className={e.estadoDespues === "Sobrecomprometido" ? "fila-roja" : e.papel ? "fila-cambia" : undefined}>
              <td className="celda-titulo"><EtqRubro rubro={e.nombre} /> {e.papel ? <Etiqueta tono={e.papel === "Cede" ? "tierra" : "oliva"}>{e.papel}</Etiqueta> : <span className="sec">sin cambio</span>}</td>
              <td className="num" data-titulo="Porcentaje"><span className="mono">{(e.antesBp / 100).toLocaleString("es-CO")} % → <strong>{(e.despuesBp / 100).toLocaleString("es-CO")} %</strong></span></td>
              <td className="num" data-titulo="Tope hoy"><Cop v={e.antes} /></td>
              <td className="num" data-titulo="Tope después"><strong><Cop v={e.despues} /></strong></td>
              <td className="num" data-titulo="Comprometido"><Cop v={e.comprometido} /></td>
              <td data-titulo="Cómo queda"><Sem palabra={e.estadoDespues} />{e.estadoDespues !== e.estadoAntes && <span className="sec"> antes: {e.estadoAntes}</span>}</td>
            </tr>
          ))}
        </tbody>
      </table></div></div>

      <label className="campo" style={{ maxWidth: 640 }}>Justificación de este cambio (una sola para todo el reparto; queda pública en el historial)
        <textarea rows={2} value={justificacion} maxLength={400} placeholder="Por qué hace falta mover estos puntos" onChange={(e) => setJustificacion(e.target.value)} /></label>

      <div className={`veredicto ${motivo ? "veredicto-rojo" : dejaMal ? "veredicto-ambar" : "veredicto-verde"}`} role="status">
        <div className="veredicto-texto">
          <div className="veredicto-cabeza"><span className="sec">Qué pasa si lo aplicas</span></div>
          {motivo ? <strong>No se puede aplicar: {motivo}.</strong> : (
            <>
              <strong>{recibe} sube a {(efecto.find((e) => e.nombre === recibe)!.despuesBp / 100).toLocaleString("es-CO")} % y {cede} baja a {(efecto.find((e) => e.nombre === cede)!.despuesBp / 100).toLocaleString("es-CO")} %.</strong>
              <span>{dejaMal ? `Ojo: ${dejaMal.nombre} queda ${dejaMal.estadoDespues}. No se deshace nada, pero ese rubro no admitirá asignaciones nuevas.` : "Aplica al instante. Las asignaciones anteriores se quedan como estaban; las nuevas usan el tope nuevo."}</span>
            </>
          )}
        </div>
        {porConfirmar ? (
          <div className="confirmar" role="alertdialog" aria-label="Confirmar el reparto">
            <span>Vas a pasar <strong>{(bp / 100).toLocaleString("es-CO")} puntos</strong> de {cede} a {recibe}. No se borra: para deshacerlo se aplica el cambio contrario.</span>
            <button className="btn" autoFocus onClick={aplicar}>Sí, aplicar</button>
            <button className="btn btn-sec" onClick={() => setPorConfirmar(false)}>Cancelar</button>
          </div>
        ) : (
          <button className="btn" disabled={!puede || Boolean(motivo) || !justificacion.trim()} onClick={() => setPorConfirmar(true)}>Aplicar el reparto</button>
        )}
      </div>
      {!puede && <p className="sec" style={{ margin: 0, fontSize: 12 }}>Solo la coordinadora cambia los porcentajes. Puedes mover el deslizador para ver el efecto.</p>}
      {puede && !motivo && !justificacion.trim() && <p className="sec" style={{ margin: 0, fontSize: 12.5 }}>Para aplicar: escribe la justificación.</p>}
      {error && <div className="error" role="alert">{error}</div>}
      {hecho && <div className="aviso" role="status" style={{ color: "var(--verde)", background: "var(--verde-fondo)" }}>{hecho}</div>}
    </section>
  );
}

function Historial() {
  const { datos, usuario, revisarReparto } = useDemo();
  const [nota, setNota] = useState<Record<string, string>>({});
  const [error, setError] = useState<Record<string, string | null>>({});
  const revisa = usuario?.rol === "control_interno" || usuario?.rol === "operador";
  const cambios = [...datos.cambios].reverse();
  return (
    <section className="pila" style={{ gap: 8 }} aria-labelledby="historial-repartos">
      <div>
        <h2 id="historial-repartos" style={{ margin: 0 }}>Historial de repartos <span className="conteo">{cambios.length}</span></h2>
        <p className="sec" style={{ margin: "4px 0 0" }}>Cada cambio de porcentaje, con quién lo aplicó y por qué. Una segunda persona lo revisa después: quien lo aplicó no lo revisa.</p>
      </div>
      <div className="tabla-caja"><div className="tabla-desliza" tabIndex={0} role="group" aria-label="Tabla: se desliza con las flechas si no cabe"><table className="tabla tabla-apilable">
        <thead><tr><th style={{ width: 110 }}>Cambio</th><th>De → a</th><th className="num">Puntos</th><th>Justificación</th><th>Aplicó</th><th style={{ width: 260 }}>Revisión<Ayuda de="Revisión posterior"
          texto="El cambio aplica al instante para no frenar compras urgentes. Después lo mira una segunda persona, que deja constancia de que lo revisó." /></th></tr></thead>
        <tbody>
          {cambios.map((c) => (
            <tr key={c.id}>
              <td><span className="ficha">{c.id}</span><div className="sec mono celda-sub">{c.fecha}</div></td>
              <td className="celda-titulo"><EtqRubro rubro={c.cede} /> → <EtqRubro rubro={c.recibe} /></td>
              <td className="num" data-titulo="Puntos"><span className="mono">{(c.puntosBp / 100).toLocaleString("es-CO")}</span></td>
              <td data-titulo="Justificación">{c.justificacion || <span className="sec">En la hoja de la demo</span>}</td>
              <td data-titulo="Aplicó">{nombreDeUsuario(c.aplicadoPor, nombreProveedor)}</td>
              <td data-titulo="Revisión">
                {c.revision ? <><Sem palabra="Revisado" /><div className="sec celda-sub">{nombreDeUsuario(c.revision.quien, nombreProveedor)}{c.revision.nota ? ` · ${c.revision.nota}` : ""}</div></> : (
                  <div className="pila" style={{ gap: 6 }}>
                    <Sem palabra="Por revisar" />
                    {revisa && (
                      <>
                        <label className="campo campo-suelto"><span className="solo-lector">Nota de la revisión de {c.id}</span><input placeholder="Nota (opcional)" value={nota[c.id] ?? ""} maxLength={200} onChange={(e) => setNota({ ...nota, [c.id]: e.target.value })} /></label>
                        <div><button className="btn btn-sec btn-chico" onClick={() => setError({ ...error, [c.id]: revisarReparto(c.id, nota[c.id] ?? "") })}>Marcar revisado</button></div>
                      </>
                    )}
                    {error[c.id] && <div className="error" role="alert" style={{ fontSize: 12.5 }}>{error[c.id]}</div>}
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table></div></div>
    </section>
  );
}
