"use client";
// Movimientos del fondo: toda la plata que entra o sale. El presupuesto no se escribe: es la suma de estos movimientos.
import Link from "next/link";
import { useRef, useState, type RefObject } from "react";
import { Cop, EtqRubro, EtqTipo, Filtros, LineaContable, Pagina, Sem, useBusqueda } from "@/components/ui";
import { Ayuda } from "@/components/ayuda";
import { Icono } from "@/components/iconos";
import { TablaDatos, type Columna } from "@/components/tabla";
import { useDemo, type MovimientoDemo, type MovimientoNuevo } from "@/lib/demo/estado";
import { HOY_DEMO, parametros, semilla } from "@/lib/demo/datos";
import {
  cuentaEnPresupuesto, disponibleParaRetirar, estadoRubro, presupuestoVigente, registro, revisarMovimiento, topeRubro, type Movimiento,
} from "@/lib/reglas";

type Filtro = "Todos" | "Entrada" | "Salida" | "Sin respaldo";
const ACTORES: { id: Movimiento["tipoActor"]; texto: string }[] = [
  { id: "Público", texto: "Público (Nación, departamento, municipio)" },
  { id: "Cooperación", texto: "Cooperación internacional" },
  { id: "Privado", texto: "Privado (empresa, fundación)" },
];

function Registrar({ caja }: { caja: RefObject<HTMLDialogElement | null> }) {
  const { datos, usuario, registrarMovimiento } = useDemo();
  const [tipo, setTipo] = useState<"Entrada" | "Salida">("Entrada");
  const [actor, setActor] = useState("");
  const [tipoActor, setTipoActor] = useState<Movimiento["tipoActor"]>("Cooperación");
  const [monto, setMonto] = useState("50000000");
  const [destino, setDestino] = useState("");
  const [respaldo, setRespaldo] = useState(true);
  const [soporte, setSoporte] = useState("");
  const aportes = datos.movimientos.filter((m) => m.tipo === "Entrada" && m.respaldoVerificado);
  const [de, setDe] = useState(aportes[0]?.id ?? "");
  const [porConfirmar, setPorConfirmar] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hecho, setHecho] = useState<string | null>(null);
  const puede = usuario?.rol === "coordinadora";
  const m = Math.max(0, Math.round(Number(monto.replace(/\D/g, "")) || 0));
  const aporte = aportes.find((x) => x.id === de);

  // El movimiento tal como quedaría, para mostrar antes de registrarlo qué cambia.
  const nuevo: Omit<Movimiento, "id"> = tipo === "Entrada"
    ? { fecha: HOY_DEMO, tipo, monto: m, actor: actor.trim(), tipoActor, respaldoVerificado: respaldo, destino: destino || null, descuentaDe: null }
    : { fecha: HOY_DEMO, tipo, monto: m, actor: aporte?.actor ?? "", tipoActor: aporte?.tipoActor ?? "Público", respaldoVerificado: true, destino: aporte?.destino ?? null, descuentaDe: de || null };
  // Un campo sin llenar no es un error: se pide el dato que falta y el efecto se muestra igual.
  const sinActor = tipo === "Entrada" && !actor.trim();
  const motivo = revisarMovimiento(sinActor ? { ...nuevo, actor: "Por definir" } : nuevo, datos.movimientos, semilla.rubros);
  const falta = motivo ?? (sinActor ? "Escribe quién aporta" : (nuevo.respaldoVerificado || tipo === "Salida") && !soporte.trim() ? "Escribe el soporte: el acto administrativo o el certificado de la transferencia" : null);
  // Un recorte puede dejar sin plata asignaciones que ya se hicieron con ese aporte: se permite, pero se avisa.
  const saldoAporte = datos.aportes.find((x) => x.id === de)?.saldo ?? 0;
  const descubierto = tipo === "Salida" && !motivo ? Math.max(0, m - saldoAporte) : 0;
  const despues = [...datos.movimientos, { ...nuevo, id: "nuevo" }];
  const antesFondo = presupuestoVigente(datos.movimientos);
  const despuesFondo = presupuestoVigente(despues);
  // Todos los rubros, para ver los topes de un vistazo; los que cambian se resaltan.
  const topes = datos.cuadre.filas.map((r) => {
    const tope = topeRubro(r.nombre, despues, semilla.rubros, datos.cambios).tope;
    return { nombre: r.nombre, antes: r.tope, despues: tope, comprometido: r.comprometido, estadoAntes: r.estado, estadoDespues: estadoRubro(r.comprometido, tope, parametros) };
  });
  const cambia = topes.filter((r) => r.antes !== r.despues);

  const registrar = () => {
    const cuerpo: MovimientoNuevo = { tipo, monto: m, actor: nuevo.actor, tipoActor: nuevo.tipoActor, respaldo: nuevo.respaldoVerificado, destino: nuevo.destino, descuentaDe: nuevo.descuentaDe, soporte };
    const r = registrarMovimiento(cuerpo);
    setPorConfirmar(false);
    if ("error" in r) { setError(r.error); setHecho(null); return; }
    setError(null);
    setHecho(`Quedó registrado como ${r.id}${tipo === "Entrada" && !respaldo ? ". No suma al fondo hasta que control interno verifique su respaldo" : ". El presupuesto y los topes ya se recalcularon"}.`);
    setActor(""); setSoporte("");
  };

  return (
    <dialog ref={caja} className="cajon" aria-labelledby="registrar-movimiento" onClick={(e) => { if (e.target === e.currentTarget) caja.current?.close(); }}>
      <header className="cajon-cabeza">
        <h2 id="registrar-movimiento" style={{ margin: 0 }}>Registrar un movimiento</h2>
        <p className="sec" style={{ margin: "4px 0 0" }}>
          Aquí se anota la plata que llega al fondo o que sale de él. Con cada movimiento Centinela recalcula sola el presupuesto y el tope de cada rubro: debajo ves el efecto en los topes antes de registrarlo.
        </p>
        <button type="button" className="modal-cerrar cajon-cerrar" aria-label="Cerrar" onClick={() => caja.current?.close()}><Icono nombre="cerrar" tam={18} /></button>
      </header>
      <div className="cajon-cuerpo pila mov-registro" style={{ gap: 12 }}>
      <Filtros valor={tipo} onCambio={(v) => { setTipo(v); setPorConfirmar(false); }} opciones={[
        { id: "Entrada", texto: "Entra plata (aporte)" },
        { id: "Salida", texto: "Sale plata (devolución o recorte)" },
      ]} />
      {tipo === "Entrada" ? (
        <div className="fila" style={{ flexWrap: "wrap", gap: 12 }}>
          <div className="campo campo-ancho"><span className="campo-rotulo"><label htmlFor="mv-actor">Quién aporta</label></span>
            <input id="mv-actor" value={actor} maxLength={80} placeholder="Entidad, agencia o empresa" onChange={(e) => setActor(e.target.value)} /></div>
          <div className="campo"><span className="campo-rotulo"><label htmlFor="mv-tipo-actor">Tipo de aportante</label><Ayuda de="Tipo de aportante"
            texto="Los recursos públicos se registran por obligación. La cooperación y los privados registran su aporte de forma voluntaria, para que se vea de dónde salió cada peso." /></span>
            <select id="mv-tipo-actor" value={tipoActor} onChange={(e) => setTipoActor(e.target.value as Movimiento["tipoActor"])}>{ACTORES.map((a) => <option key={a.id} value={a.id}>{a.texto}</option>)}</select></div>
          <div className="campo"><span className="campo-rotulo"><label htmlFor="mv-monto">Monto (COP)</label></span>
            <input id="mv-monto" className="mono" inputMode="numeric" value={m.toLocaleString("es-CO")} onChange={(e) => setMonto(e.target.value)} style={{ width: 170, textAlign: "right" }} /></div>
          <div className="campo"><span className="campo-rotulo"><label htmlFor="mv-destino">Para qué se puede usar</label><Ayuda de="Destino del aporte"
            texto="De uso libre: se reparte entre todos los rubros según su porcentaje. Con destino: solo sube el tope de un rubro y solo paga asignaciones de ese rubro, como la cooperación que llega «solo para agua»." /></span>
            <select id="mv-destino" value={destino} onChange={(e) => setDestino(e.target.value)}>
              <option value="">De uso libre: se reparte entre los rubros</option>
              {semilla.rubros.map((r) => <option key={r.nombre} value={r.nombre}>Solo para {r.nombre}</option>)}
            </select></div>
          <div className="campo campo-ancho"><span className="campo-rotulo"><label htmlFor="mv-soporte">Soporte{respaldo ? "" : " (cuando lo haya)"}</label><Ayuda de="Soporte"
            texto="El documento que prueba que la plata existe: el acto administrativo o el certificado de la transferencia. Sin soporte, el aporte queda anunciado pero no suma al fondo." /></span>
            <input id="mv-soporte" value={soporte} maxLength={200} placeholder="Resolución 123 de 2026 o certificado de transferencia" onChange={(e) => setSoporte(e.target.value)} disabled={!respaldo} />
            <label className="campo-casilla"><input type="checkbox" checked={respaldo} onChange={(e) => setRespaldo(e.target.checked)} /> Tiene respaldo verificable</label>
          </div>
        </div>
      ) : (
        <div className="fila" style={{ flexWrap: "wrap", gap: 12 }}>
          <div className="campo campo-ancho"><span className="campo-rotulo"><label htmlFor="mv-de">De qué aporte sale</label><Ayuda de="De qué aporte sale"
            texto="Toda salida dice de qué aporte se descuenta. Así el saldo de cada aporte siempre cuadra y se sabe a quién se le devolvió." /></span>
            <select id="mv-de" value={de} onChange={(e) => setDe(e.target.value)}>
              {aportes.map((a) => <option key={a.id} value={a.id}>{a.id} · {a.actor} · le quedan COP {disponibleParaRetirar(a.id, datos.movimientos).toLocaleString("es-CO")}</option>)}
            </select></div>
          <div className="campo"><span className="campo-rotulo"><label htmlFor="mv-monto-s">Monto (COP)</label></span>
            <input id="mv-monto-s" className="mono" inputMode="numeric" value={m.toLocaleString("es-CO")} onChange={(e) => setMonto(e.target.value)} style={{ width: 170, textAlign: "right" }} /></div>
          <div className="campo campo-ancho"><span className="campo-rotulo"><label htmlFor="mv-soporte-s">Soporte y motivo</label></span>
            <input id="mv-soporte-s" value={soporte} maxLength={200} placeholder="Acto que ordena la devolución o el recorte" onChange={(e) => setSoporte(e.target.value)} /></div>
        </div>
      )}

      <div className={`veredicto ${motivo ? "veredicto-rojo" : (tipo === "Entrada" && !respaldo) || descubierto > 0 ? "veredicto-ambar" : "veredicto-verde"}`} role="status">
        <div className="veredicto-texto">
          <div className="veredicto-cabeza"><span className="sec">Qué pasa si lo registras</span></div>
          {motivo ? <strong>No se puede registrar: {motivo}.</strong> : tipo === "Entrada" && !respaldo ? (
            <><strong>Queda anunciado, pero no suma al fondo.</strong><span>Sin respaldo el presupuesto no cambia. Sumará desde el día en que control interno verifique el soporte.</span></>
          ) : (
            <>
              <strong>El fondo pasa de <Cop v={antesFondo} /> a <Cop v={despuesFondo} /> ({despuesFondo >= antesFondo ? "+" : "−"}<Cop v={Math.abs(despuesFondo - antesFondo)} />).</strong>
              <span>{nuevo.destino ? `Solo cambia el tope de ${nuevo.destino}, porque el aporte tiene destino.` : "Cambian los topes de todos los rubros, cada uno según su porcentaje."}</span>
              {descubierto > 0 && <span><strong>Revisar:</strong> a ese aporte solo le quedan <Cop v={saldoAporte} /> sin asignar. Quedarían <Cop v={descubierto} /> ya comprometidos sin plata que los respalde.</span>}
            </>
          )}
        </div>
      </div>
      {porConfirmar ? (
          <div className="confirmar" role="alertdialog" aria-label="Confirmar el movimiento">
            <span>Vas a registrar una <strong>{tipo.toLowerCase()}</strong> de <Cop v={m} />. No se borra: para corregirla se registra el movimiento contrario.</span>
            <button className="btn" autoFocus onClick={registrar}>Sí, registrar</button>
            <button className="btn btn-sec" onClick={() => setPorConfirmar(false)}>Cancelar</button>
          </div>
        ) : (
          <button className="btn" disabled={!puede || Boolean(falta)} aria-describedby={falta ? "falta-movimiento" : undefined} onClick={() => setPorConfirmar(true)}>Registrar {tipo === "Entrada" ? "entrada" : "salida"}</button>
        )}
      {falta && !motivo && <p id="falta-movimiento" className="sec" style={{ margin: 0, fontSize: 12.5 }}>Para registrar: {falta.toLowerCase()}.</p>}
      {!puede && <p className="sec" style={{ margin: 0, fontSize: 12 }}>Solo la coordinadora registra movimientos. Puedes probar el efecto sin registrar.</p>}
      {error && <div className="error" role="alert">{error}</div>}
      {hecho && <div className="aviso" role="status" style={{ color: "var(--verde)", background: "var(--verde-fondo)" }}>{hecho}</div>}
      {(
        <div className="tabla-caja"><div className="tabla-desliza" tabIndex={0} role="group" aria-label="Tabla: se desliza con las flechas si no cabe"><table className="tabla tabla-compacta tabla-apilable">
          <caption className="tabla-titulo">Topes de los rubros{cambia.length > 0 && !motivo ? ` · cambian ${cambia.length}` : ""} <span className="sec">· el tope de un rubro es su porcentaje del fondo de uso libre, más los aportes con destino a ese rubro</span></caption>
          <thead><tr><th>Rubro</th><th className="num">Tope hoy</th><th className="num">Tope después</th><th className="num">Diferencia</th><th className="num">Comprometido</th><th>Cómo queda</th></tr></thead>
          <tbody>
            {topes.map((r) => (
              <tr key={r.nombre} className={r.estadoDespues === "Sobrecomprometido" ? "fila-roja" : r.antes !== r.despues && !motivo ? "fila-cambia" : undefined}>
                <td className="celda-titulo"><EtqRubro rubro={r.nombre} /></td>
                <td className="num" data-titulo="Tope hoy"><Cop v={r.antes} /></td>
                <td className="num" data-titulo="Tope después"><strong><Cop v={r.despues} /></strong></td>
                <td className="num" data-titulo="Diferencia"><span className="mono">{r.despues >= r.antes ? "+" : "−"}{Math.abs(r.despues - r.antes).toLocaleString("es-CO")}</span></td>
                <td className="num" data-titulo="Comprometido"><Cop v={r.comprometido} /></td>
                <td data-titulo="Cómo queda"><Sem palabra={r.estadoDespues} />{r.estadoDespues !== r.estadoAntes && <span className="sec"> antes: {r.estadoAntes}</span>}</td>
              </tr>
            ))}
          </tbody>
        </table></div></div>
      )}
      </div>
    </dialog>
  );
}

export default function Movimientos() {
  const { datos } = useDemo();
  // El registro va en un cajón lateral que abre «Registrar movimiento» (13 dic 2026, a pedido del equipo).
  const cajon = useRef<HTMLDialogElement>(null);
  const [filtro, setFiltro] = useState<Filtro>("Todos");
  const { coincide, campo } = useBusqueda();

  const movs = datos.movimientos;
  const entro = movs.filter((m) => m.tipo === "Entrada").reduce((s, m) => s + cuentaEnPresupuesto(m), 0);
  const salio = movs.filter((m) => m.tipo === "Salida").reduce((s, m) => s - cuentaEnPresupuesto(m), 0);
  const sinRespaldo = movs.filter((m) => !m.respaldoVerificado);
  const lista = [...movs].reverse()
    .filter((m) => filtro === "Todos" || (filtro === "Sin respaldo" ? !m.respaldoVerificado : m.tipo === filtro))
    .filter((m) => coincide(m.id, m.actor, m.tipoActor, m.destino ?? "libre", m.fecha));
  const aporte = (id: string) => datos.aportes.find((a) => a.id === id)!;

  const columnas: Columna<MovimientoDemo>[] = [
    { id: "id", titulo: "Código", ancho: 104, orden: (m) => m.id, ayuda: "Cada entrada o salida de plata del fondo tiene un código. No se borra ni se edita.", celda: (m) => <><Link href={`/movimientos/${m.id}`} className="ficha">{m.id}</Link><div className="sec mono celda-sub">{m.fecha}</div></> },
    { id: "tipo", titulo: "Tipo", ancho: 100, orden: (m) => m.tipo, ayuda: "Entrada: plata que llega al fondo. Salida: plata que se devuelve o se recorta; siempre dice de qué aporte sale.", celda: (m) => <><EtqTipo tipo={m.tipo} />{m.descuentaDe ? <div className="sec celda-sub">de {m.descuentaDe}</div> : null}</> },
    { id: "actor", titulo: "Quién", movil: "titulo", orden: (m) => m.actor, celda: (m) => <><strong>{m.actor}</strong><div className="sec celda-sub celda-etq">{m.tipoActor} <EtqTipo tipo={registro(m)} /></div></> },
    { id: "monto", titulo: "Monto", num: true, ancho: 140, ayuda: "Las entradas suman y las salidas restan. Un aporte sin respaldo verificado no suma todavía.", orden: (m) => m.monto, celda: (m) => <span className="mono">{m.tipo === "Salida" ? "−" : ""}{m.monto.toLocaleString("es-CO")}</span> },
    { id: "destino", titulo: "Uso", ancho: 170, ayuda: "De uso libre: se reparte entre todos los rubros. Con destino: solo sirve para un rubro.", orden: (m) => m.destino ?? "", celda: (m) => (m.destino ? <EtqRubro rubro={m.destino} /> : <span className="sec">De uso libre</span>) },
    { id: "respaldo", titulo: "Respaldo", ancho: 136, ayuda: "El documento que prueba que la plata existe. Un aporte sin respaldo verificado queda anunciado, pero no suma al presupuesto: vale cero hasta que se verifique.", orden: (m) => (m.respaldoVerificado ? 1 : 0), celda: (m) => <Sem palabra={m.respaldoVerificado ? "Verificado" : "Sin respaldo"} /> },
    { id: "saldo", titulo: "Saldo libre", num: true, ancho: 140, ayuda: "Lo que le queda al aporte después de descontar las salidas y las asignaciones que se pagaron con él.", orden: (m) => aporte(m.id).saldo ?? -1, celda: (m) => (aporte(m.id).saldo === null ? <span className="sec">—</span> : <strong><Cop v={aporte(m.id).saldo!} /></strong>) },
    { id: "accion", titulo: "", ancho: 116, movil: "accion", celda: (m) => (
      <Link href={`/movimientos/${m.id}`} className="accion" aria-label={`${m.respaldoVerificado ? "Ver detalle del" : "Verificar el respaldo del"} movimiento ${m.id}`}>{m.respaldoVerificado ? "Ver detalle" : "Verificar"}<Icono nombre="flecha" tam={14} /></Link>
    ) },
  ];

  return (
    <Pagina titulo="Movimientos del fondo" sub="Toda la plata que entra al fondo de la emergencia o sale de él. El presupuesto no se escribe a mano: es la suma de estos movimientos."
      roles={["coordinadora", "control_interno", "pagos", "operador"]}
      acciones={<>
        <Link className="btn btn-sec" href="/presupuesto">Ver cómo se reparte<Icono nombre="flecha" tam={16} /></Link>
        <button type="button" className="btn" onClick={() => cajon.current?.showModal()}><Icono nombre="movimientos" tam={16} />Registrar movimiento</button>
      </>}>
      <LineaContable terminos={[
        { rotulo: "Entró con respaldo", valor: entro, nota: `${movs.filter((m) => m.tipo === "Entrada" && m.respaldoVerificado).length} aportes` },
        { rotulo: "Salió", valor: salio, nota: `${movs.filter((m) => m.tipo === "Salida").length} salidas`, op: "−" },
        { rotulo: "Presupuesto del fondo", valor: entro - salio, nota: "lo que se reparte entre los rubros", op: "=" },
        { rotulo: "Anunciado sin respaldo", valor: sinRespaldo.reduce((s, m) => s + m.monto, 0), nota: "no suma hasta verificarse", aparte: true },
      ]} />
      <ol className="whatsapp-pasos" aria-label="Cómo funciona">
        <li><strong>Entra o sale plata.</strong> Se registra aquí con quién la aporta, cuánto y con qué soporte.</li>
        <li><strong>Centinela recalcula sola.</strong> El presupuesto es la suma de los movimientos con respaldo verificado.</li>
        <li><strong>Cambian los topes de los rubros.</strong> Cada rubro recibe su porcentaje del fondo. Nadie escribe un tope a mano.</li>
      </ol>

      <Registrar caja={cajon} />

      <section className="pila" style={{ gap: 12 }} aria-labelledby="lista-movimientos">
        <div>
          <h2 id="lista-movimientos" style={{ margin: 0 }}>Movimientos registrados <span className="conteo">{movs.length}</span></h2>
          <p className="sec" style={{ margin: "4px 0 0" }}>Un renglón por movimiento. Abre el detalle para ver su soporte y qué asignaciones se pagaron con él.</p>
        </div>
        <div className="barra-lista">
          <Filtros valor={filtro} onCambio={setFiltro} opciones={[
            { id: "Todos", texto: "Todos", n: movs.length },
            { id: "Entrada", texto: "Entradas", n: movs.filter((m) => m.tipo === "Entrada").length },
            { id: "Salida", texto: "Salidas", n: movs.filter((m) => m.tipo === "Salida").length },
            { id: "Sin respaldo", texto: "Sin respaldo", n: sinRespaldo.length },
          ]} />
          {campo("Buscar por aportante, código o rubro")}
        </div>
        <TablaDatos filas={lista} columnas={columnas} clave={(m) => m.id} rotulo="Movimientos registrados" porPagina={10} vacio="Ningún movimiento coincide." />
      </section>
    </Pagina>
  );
}
