"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Cop, EtqRubro, Etiqueta, Pagina, Sem } from "@/components/ui";
import { Ayuda } from "@/components/ayuda";
import { Icono } from "@/components/iconos";
import { TablaDatos, type Columna } from "@/components/tabla";
import { useDemo, type AsignacionDemo } from "@/lib/demo/estado";
import { GLOSARIO } from "@/lib/demo/glosario";
import { ClaveDecisiones, TablaRevision, efectoDecision } from "./revision";
import { HOY_DEMO, nombreProveedor, parametros, semilla } from "@/lib/demo/datos";
import { decidirAsignacion, limiteProveedor, proponerFuente, revisarAsignacion, semaforoAlAsignar } from "@/lib/reglas";

function NuevaAsignacion() {
  const { datos, asignar, usuario } = useDemo();
  const [rubro, setRubro] = useState("Salud");
  const [proveedor, setProveedor] = useState("P06");
  const [monto, setMonto] = useState("10000000");
  const [municipio, setMunicipio] = useState("Pereira");
  const [fecha, setFecha] = useState(HOY_DEMO);
  const [fuenteElegida, setFuenteElegida] = useState<string>("");
  const [creada, setCreada] = useState<{ id: string; decision: string } | null>(null);
  const [errorAsignar, setErrorAsignar] = useState<string | null>(null);

  const m = Math.max(0, Math.round(Number(monto.replace(/\D/g, "")) || 0));
  const propuesta = proponerFuente(m, fecha, datos.movimientos, datos.reservas);
  const fuente = fuenteElegida || propuesta || "M01";
  const prov = datos.padron.find((p) => p.id === proveedor)!;
  const revision = useMemo(() => revisarAsignacion(
    { id: "nueva", fecha, rubro, proveedor, monto: m, municipio, fuente },
    { movimientos: datos.movimientos, rubros: semilla.rubros, cambios: datos.cambios, municipios: semilla.municipios, reservas: datos.reservas, limiteProveedor: limiteProveedor(prov, parametros) },
  ), [fecha, rubro, proveedor, m, municipio, fuente, datos.reservas, datos.movimientos, datos.cambios, prov]);
  // El semáforo del proveedor con lo que ya tiene comprometido más esta asignación: una asignación grande puede
  // ponerlo en rojo por tamaño atípico, y entonces va a revisión (doc 03, §2).
  const semaforo = semaforoAlAsignar(prov, revision.comprometidoProveedor, m, revision.reservaCupo, parametros);
  const decision = decidirAsignacion(revision, semaforo);
  const puede = usuario?.rol === "coordinadora";

  const fuentes = datos.movimientos.filter((x) => x.tipo === "Entrada");
  const bloqueada = decision === "Bloqueada";

  return (
    <section className="panel pila" style={{ gap: 14 }} aria-labelledby="nueva-asignacion">
      <div className="panel-cabeza">
        <h2 id="nueva-asignacion" style={{ margin: 0 }}>Nueva asignación<Ayuda de="Asignación" termino="asignacion" /></h2>
        <p className="sec" style={{ margin: "4px 0 0" }}>
          Una asignación compromete plata del fondo con un proveedor: es la orden de compra. Mientras llenas los datos, Centinela la revisa sola y te dice, antes de comprometer, si cabe y por qué.
        </p>
      </div>
      <div className="fila" style={{ flexWrap: "wrap", gap: 12 }}>
        <div className="campo"><span className="campo-rotulo"><label htmlFor="as-rubro">Rubro</label><Ayuda de="Rubro" termino="rubro" /></span>
          <select id="as-rubro" value={rubro} onChange={(e) => setRubro(e.target.value)}>{semilla.rubros.map((r) => <option key={r.nombre}>{r.nombre}</option>)}</select></div>
        <div className="campo"><span className="campo-rotulo"><label htmlFor="as-proveedor">Proveedor</label><Ayuda de="Proveedor" termino="proveedor" /></span>
          <select id="as-proveedor" value={proveedor} onChange={(e) => setProveedor(e.target.value)}>{datos.padron.map((p) => <option key={p.id} value={p.id}>{p.id} · {p.nombre}</option>)}</select></div>
        <div className="campo"><span className="campo-rotulo"><label htmlFor="as-monto">Monto (COP)</label><Ayuda de="Monto" termino="monto" /></span>
          <input id="as-monto" className="mono" inputMode="numeric" value={m.toLocaleString("es-CO")} onChange={(e) => setMonto(e.target.value)} style={{ width: 150, textAlign: "right" }} /></div>
        <div className="campo"><span className="campo-rotulo"><label htmlFor="as-municipio">Municipio</label><Ayuda de="Municipio" termino="municipio" /></span>
          <select id="as-municipio" value={municipio} onChange={(e) => setMunicipio(e.target.value)}>{semilla.municipios.map((x) => <option key={x.divipola}>{x.nombre}</option>)}</select></div>
        <div className="campo"><span className="campo-rotulo"><label htmlFor="as-fecha">Fecha</label></span>
          <input id="as-fecha" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} /></div>
        <div className="campo campo-ancho"><span className="campo-rotulo"><label htmlFor="as-aporte">De qué aporte sale la plata</label><Ayuda de="Aporte" termino="aporte" /></span>
          <select id="as-aporte" value={fuente} aria-describedby="ayuda-aporte" onChange={(e) => setFuenteElegida(e.target.value)}>
            {fuentes.map((x) => <option key={x.id} value={x.id}>{x.id} · {x.actor} · {x.destino ? `solo para ${x.destino}` : "de uso libre"}</option>)}
          </select>
          <span id="ayuda-aporte" className="campo-ayuda">
            {fuenteElegida && fuenteElegida !== propuesta
              ? "Elegiste este aporte. Abajo se comprueba si sirve."
              : propuesta ? "Sugerido por Centinela: el aporte de uso libre más antiguo que todavía tiene saldo. Puedes elegir otro." : "Ningún aporte de uso libre tiene saldo para este monto. Elige uno y mira abajo por qué no sirve."}
          </span>
        </div>
      </div>

      <TablaRevision revision={revision} semaforo={semaforo} municipio={municipio} fuente={fuente} />

      <div className={`veredicto ${bloqueada ? "veredicto-rojo" : decision === "En revisión" ? "veredicto-ambar" : "veredicto-verde"}`} role="status">
        <div className="veredicto-texto">
          <div className="veredicto-cabeza"><span className="sec">Resultado de la revisión</span><Sem palabra={decision} /></div>
          <strong>{revision.porQue}</strong>
          <span>{bloqueada ? "No se compromete ni un peso. Si la registras, queda el intento con su motivo, sin reservar cupo ni saldo." : efectoDecision(decision).replace("Reservó", "Reserva")}</span>
        </div>
        <button className={bloqueada ? "btn btn-sec" : "btn"} disabled={!puede || m <= 0}
          onClick={() => {
            const r = asignar({ fecha, rubro, proveedor, monto: m, municipio, fuente });
            setCreada("id" in r ? { id: r.id, decision } : null);
            setErrorAsignar("error" in r ? r.error : null);
          }}>{bloqueada ? "Registrar el intento" : decision === "En revisión" ? "Asignar y enviar a revisión" : "Asignar"}</button>
      </div>
      <ClaveDecisiones />
      {!puede && <p className="sec" style={{ margin: 0, fontSize: 12 }}>Solo la coordinadora asigna. Puedes probar la revisión.</p>}
      {errorAsignar && <div className="error" role="alert">{errorAsignar}</div>}
      {creada && (
        <div className="aviso" role="status" style={creada.decision === "Bloqueada" ? undefined : { color: "var(--verde)", background: "var(--verde-fondo)" }}>
          Quedó registrada como {creada.id}{creada.decision === "Bloqueada" ? ", bloqueada: no reservó cupo ni saldo" : creada.decision === "En revisión" ? ", en revisión: la decide control interno" : ""}.{" "}
          <Link href={`/asignaciones/${creada.id}`}>Ver el detalle de {creada.id}</Link>
        </div>
      )}
    </section>
  );
}

const COLUMNAS: Columna<AsignacionDemo>[] = [
  { id: "id", titulo: "Asignación", ancho: 120, orden: (a) => a.id, celda: (a) => <><Link href={`/asignaciones/${a.id}`} className="ficha">{a.id}</Link><div className="sec mono celda-sub">{a.fecha}</div></> },
  { id: "proveedor", titulo: "Proveedor", movil: "titulo", orden: (a) => nombreProveedor(a.proveedor), celda: (a) => <><strong>{nombreProveedor(a.proveedor)}</strong><div className="sec celda-sub celda-etq">{a.municipio} <EtqRubro rubro={a.rubro} /></div></> },
  { id: "monto", titulo: "Monto", num: true, ancho: 140, ayuda: GLOSARIO.monto, orden: (a) => a.monto, celda: (a) => <Cop v={a.monto} /> },
  { id: "aporte", titulo: "Aporte", ancho: 110, ayuda: GLOSARIO.aporte, orden: (a) => a.fuente, celda: (a) => <Etiqueta tono="oliva"><span className="mono">{a.fuente}</span></Etiqueta> },
  { id: "decision", titulo: "Decisión", ancho: 150, orden: (a) => a.decisionActual, celda: (a) => <Sem palabra={a.decisionActual} /> },
  { id: "porque", titulo: "Por qué", ayuda: GLOSARIO.porQue, celda: (a) => a.revision.porQue },
  { id: "accion", titulo: "", ancho: 130, movil: "accion", celda: (a) => (
    <Link href={`/asignaciones/${a.id}`} className="accion" aria-label={`${a.decisionActual === "En revisión" ? "Decidir" : "Ver detalle de"} la asignación ${a.id}`}>{a.decisionActual === "En revisión" ? "Decidir" : "Ver detalle"}<Icono nombre="flecha" tam={14} /></Link>
  ) },
];

export default function Asignaciones() {
  const { datos } = useDemo();
  return (
    <Pagina titulo="Asignaciones" sub="Aquí se compromete la plata del fondo con cada proveedor. Ninguna asignación reserva un peso sin pasar antes por la revisión automática."
      roles={["coordinadora", "control_interno"]}>
      <NuevaAsignacion />
      <div>
        <h2 style={{ margin: "8px 0 0" }}>Asignaciones registradas <span className="conteo">{datos.asignaciones.length}</span></h2>
        <p className="sec" style={{ margin: "4px 0 0" }}>Un renglón por asignación. Abre el detalle para ver su revisión completa, quién decidió y las facturas que se cobraron.</p>
      </div>
      <TablaDatos filas={[...datos.asignaciones].reverse()} columnas={COLUMNAS} clave={(a) => a.id} rotulo="Asignaciones registradas" porPagina={10} vacio="Todavía no hay asignaciones." />
    </Pagina>
  );
}
