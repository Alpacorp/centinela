"use client";
// Piezas comunes: cifras, semáforo, tarjetas, filtros y tablas. El armazón vive en ./armazon y se reexporta aquí.
import Link from "next/link";
import { Fragment, useEffect, useState, type ReactNode } from "react";
import { pesos } from "@/lib/reglas/numeros";
import type { BarraRubro, FilaPendiente } from "@/lib/demo/resumen";
import { TONO_TIPO, tipoPendiente, tonoRubro, type TipoRegistro, type TonoEtiqueta } from "@/lib/demo/etiquetas";
import { Icono } from "./iconos";
import { TablaDatos, type Columna } from "./tabla";

export { Armazon, Migas, Pagina } from "./armazon";

export function Cop({ v }: { v: number }) {
  return <span className="mono"><span className="cop">COP </span>{pesos(v)}</span>;
}

/** Millones con coma decimal: «COP 792,31 M». */
export function Millones({ v, cop = true }: { v: number; cop?: boolean }) {
  const m = v / 1_000_000;
  return <span className="mono">{cop ? "COP " : ""}{m.toLocaleString("es-CO", { maximumFractionDigits: 2 })} M</span>;
}

export function Porcentaje({ bp }: { bp: number }) {
  return <span className="mono">{(bp / 100).toLocaleString("es-CO", { maximumFractionDigits: 2 })} %</span>;
}

type Tono = "rojo" | "ambar" | "verde" | "neutro";
const TONO: Record<string, Tono> = {
  // Factura
  // Entrega en terreno
  Completa: "verde", "En seguimiento": "ambar", "Con novedad": "rojo", Verificado: "verde", Revisado: "verde", "Por revisar": "ambar",
  "Para pago": "verde", "En revisión": "ambar", Retenida: "rojo", Pagada: "neutro", "Pagada con observación": "rojo", Rechazada: "neutro", Cargada: "neutro",
  "Vía urgente": "rojo", "Sin respaldo": "ambar",
  // Asignación
  Aprobada: "verde", Bloqueada: "rojo",
  // Proveedor y factura
  Verde: "verde", Amarillo: "ambar", Rojo: "rojo", Ámbar: "ambar",
  // Rubro
  Abierto: "verde", "En alerta": "ambar", Bloqueado: "rojo", Sobrecomprometido: "rojo",
  // Verificación de un NIT
  Revisar: "ambar", "Sin alerta": "verde", Cumple: "verde",
};

export const tonoDe = (palabra: string): Tono => TONO[palabra] ?? "neutro";

/** Etiqueta de categoría (rubro, tipo de registro, alerta): rectangular y sin punto. El color agrupa y el texto nombra. Los estados van con `Sem`. */
export function Etiqueta({ children, tono = "gris", title }: { children: ReactNode; tono?: TonoEtiqueta; title?: string }) {
  return <span className={`etq etq-${tono}`} title={title}>{children}</span>;
}
export const EtqRubro = ({ rubro }: { rubro: string }) => <Etiqueta tono={tonoRubro(rubro)}>{rubro}</Etiqueta>;
export const EtqTipo = ({ tipo }: { tipo: TipoRegistro }) => <Etiqueta tono={TONO_TIPO[tipo]}>{tipo}</Etiqueta>;
/** Lista de alertas como etiquetas neutras, con sus puntos si los hay. */
export function EtqAlertas({ alertas }: { alertas: { nombre: string; puntos?: number; dato?: string }[] }) {
  if (alertas.length === 0) return <span className="sec">Ninguna</span>;
  return (
    <span className="etqs">
      {alertas.map((a) => <span key={a.nombre} className="etq etq-alerta" title={a.dato}>{a.nombre}{a.puntos !== undefined && <span className="mono etq-puntos">+{a.puntos}</span>}</span>)}
    </span>
  );
}

/** Sello del expediente: el estado, grande y con su palabra. */
export function Sello({ palabra }: { palabra: string }) {
  return <span className={`sello sello-${tonoDe(palabra)}`}>{palabra}</span>;
}

export function Sem({ palabra, puntaje }: { palabra: string; puntaje?: number }) {
  return (
    <span className={`sem sem-${TONO[palabra] ?? "neutro"}`} title={puntaje !== undefined ? `Puntaje de riesgo: ${puntaje} de 100` : undefined}>
      {palabra}{puntaje !== undefined && <span className="mono"> · {puntaje}</span>}
    </span>
  );
}

/** Recuadro con título y una nota a la derecha (lienzo: secciones con borde). */
export function Panel({ titulo, nota, fuente, children, className = "", style }: {
  titulo: ReactNode; nota?: ReactNode; fuente?: ReactNode; children: ReactNode; className?: string; style?: React.CSSProperties;
}) {
  return (
    <section className={`panel ${className}`} style={style}>
      <div className="panel-cabeza">
        <h2>{titulo}</h2>
        {nota && <span className="sec" style={{ fontSize: 12 }}>{nota}</span>}
      </div>
      {children}
      {fuente && <p className="fuente">Fuente: {fuente}</p>}
    </section>
  );
}

/** Titular de periódico: una sola cifra protagonista con su frase. */
export function Titular({ valor, frase, nota }: { valor: number; frase: string; nota?: ReactNode }) {
  return (
    <div className="titular">
      <span className="titular-cifra"><Millones v={valor} /></span>
      <span className="titular-frase">{frase}</span>
      {nota && <p className="titular-nota">{nota}</p>}
    </div>
  );
}

export interface Termino { rotulo: string; valor: number; nota?: ReactNode; op?: "−" | "="; aparte?: boolean; /** Si es un conteo y no pesos. */ conteo?: boolean }

/** Línea contable: los términos se leen como una cuenta (disponible − comprometido = saldo). */
export function LineaContable({ terminos }: { terminos: Termino[] }) {
  return (
    <div className="linea-contable" role="group" aria-label="Cuentas del fondo">
      {terminos.map((t) => (
        <Fragment key={t.rotulo}>
          {t.op && <span className="op" aria-hidden="true">{t.op}</span>}
          <div className={`termino ${t.aparte ? "aparte" : ""}`}>
            <div className="lc-rotulo">{t.rotulo}</div>
            <div className="lc-valor">{t.conteo ? t.valor.toLocaleString("es-CO") : <Millones v={t.valor} />}</div>
            {t.nota && <div className="nota">{t.nota}</div>}
          </div>
        </Fragment>
      ))}
    </div>
  );
}

export const pct = (parte: number, total: number) => (total ? `${Math.round((parte * 100) / total)} % del disponible` : "—");

/** Una barra por rubro, todas en la misma escala: comprometido, girado, entregado y la marca del tope. */
/** Color de la barra de un rubro según su estado: el mismo código del semáforo, siempre con su palabra al lado o en el detalle. */
const TONO_BARRA: Record<string, "verde" | "ambar" | "rojo"> = { Abierto: "verde", "En alerta": "ambar", Bloqueado: "rojo", Sobrecomprometido: "rojo" };

export function BarrasRubro({ filas }: { filas: BarraRubro[] }) {
  const m = (v: number) => (v / 1_000_000).toLocaleString("es-CO", { maximumFractionDigits: 1 });
  const max = Math.max(1, ...filas.map((r) => Math.max(r.tope, r.comprometido, r.girado + r.conActaPorPagar)));
  const w = (v: number) => `${(v * 100) / max}%`;
  const pct = (v: number, de: number) => (de ? Math.round((v * 100) / de) : 0);
  // El detalle sale al pasar el cursor por las barras o al enfocarlas, se puede recorrer con el cursor y se cierra con Escape (WCAG 1.4.13).
  const [cerrado, setCerrado] = useState<string | null>(null);
  return (
    <div>
      {filas.map((r, i) => {
        const tono = TONO_BARRA[r.estado] ?? "verde";
        const entregado = r.girado + r.conActaPorPagar;
        const libre = Math.max(0, r.tope - r.comprometido);
        const id = `rubro-detalle-${i}`;
        return (
          <div key={r.nombre} className="rubro">
            <span>{r.nombre}</span>
            <div className="rubro-grafica" data-cerrado={cerrado === r.nombre ? "" : undefined}
              onKeyDown={(e) => { if (e.key === "Escape") setCerrado(r.nombre); }} onMouseLeave={() => setCerrado(null)} onBlur={() => setCerrado(null)}>
            <div className="rubro-pista" role="img" tabIndex={0} aria-describedby={id}
              aria-label={`${r.nombre}, ${r.estado.toLowerCase()}: tope ${m(r.tope)} millones, comprometido ${m(r.comprometido)}, entregado con constancia ${m(entregado)}, girado ${m(r.girado)}`}>
              <span className="rubro-base" style={{ width: w(r.tope) }} />
              <span className={`rubro-comp rubro-${tono}`} style={{ width: w(r.comprometido) }} />
              <span className="rubro-acta" style={{ width: w(entregado) }} />
              <span className="rubro-girado" style={{ width: w(r.girado) }} />
              <span className="rubro-tope" style={{ left: w(r.tope) }} />
            </div>
            <div className="rubro-detalle" role="tooltip" id={id}>
              <strong>{r.nombre} · {r.estado}</strong>
              <dl>
                <div><dt>Tope del rubro</dt><dd><Millones v={r.tope} /></dd></div>
                <div><dt><i className="muestra" data-tono={tono} />Comprometido</dt><dd><Millones v={r.comprometido} /> · {pct(r.comprometido, r.tope)} %</dd></div>
                <div><dt>Libre para asignar</dt><dd><Millones v={libre} /></dd></div>
                <div><dt><i className="muestra" data-tono="turquesa" />Entregado con constancia</dt><dd><Millones v={entregado} /> · {pct(entregado, r.comprometido)} % de lo comprometido</dd></div>
                <div><dt><i className="muestra" data-tono="azul" />Girado</dt><dd><Millones v={r.girado} /></dd></div>
                {r.sinEntregar > 0 && <div><dt>Comprometido sin entregar</dt><dd><Millones v={r.sinEntregar} /></dd></div>}
              </dl>
              {r.sobreTope && <p>Lo comprometido o entregado pasa del tope: revisar.</p>}
            </div>
            </div>
            <span className="mono rubro-cifra">{m(r.comprometido)} de {m(r.tope)} M · {pct(r.comprometido, r.tope)} %</span>
            <Sem palabra={r.estado} />
          </div>
        );
      })}
      <ul className="clave clave-barras" aria-label="Cómo leer la gráfica">
        <li><i className="muestra" data-tono="verde" />Comprometido, con cupo</li>
        <li><i className="muestra" data-tono="ambar" />Cerca del tope</li>
        <li><i className="muestra" data-tono="rojo" />En el tope</li>
        <li><i className="muestra muestra-linea" data-tono="turquesa" />Entregado con constancia</li>
        <li><i className="muestra muestra-linea" data-tono="azul" />Girado</li>
        <li><i className="muestra muestra-tope" />Tope del rubro</li>
        <li className="sec">Misma escala en todos los rubros. Pasa el cursor por las barras, o enfócalas, para ver el detalle.</li>
      </ul>
    </div>
  );
}

/** Botones de filtro con su conteo (lienzo: «Todos (7)», «Con alerta»…). */
export function Filtros<T extends string>({ opciones, valor, onCambio }: {
  opciones: { id: T; texto: string; n?: number }[]; valor: T; onCambio: (v: T) => void;
}) {
  return (
    <div className="filtros" role="group">
      {opciones.map((o) => (
        <button key={o.id} className="filtro" aria-pressed={valor === o.id} onClick={() => onCambio(o.id)}>
          {o.texto}{o.n !== undefined && <span className="conteo">{o.n}</span>}
        </button>
      ))}
    </div>
  );
}

/** Tabla de pendientes: Nivel, Caso, Valor, Firmas, Plazo y una acción. Llega ordenada por riesgo. */
export function TablaPendientes({ filas, vacio, accion }: {
  filas: FilaPendiente[]; vacio: ReactNode; accion?: (f: FilaPendiente) => ReactNode;
}) {
  if (filas.length === 0) return <div className="panel vacio"><strong>Nada pendiente.</strong> {vacio}</div>;
  const conPlazo = filas.some((f) => f.plazo !== "—");
  const columnas: Columna<FilaPendiente>[] = [
    { id: "nivel", titulo: "Riesgo", ancho: 130, orden: (f) => f.puntaje ?? 0, celda: (f) => <Sem palabra={f.nivel} puntaje={f.puntaje} /> },
    { id: "caso", titulo: "Caso", movil: "titulo", orden: (f) => f.titulo, celda: (f) => <><span className="caso-cabeza"><EtqTipo tipo={tipoPendiente(f.enlace)} /> <strong>{f.titulo}</strong></span><div className="sec celda-sub">{f.detalle}</div></> },
    { id: "valor", titulo: "Valor", num: true, ancho: 150, orden: (f) => f.valor, celda: (f) => <Cop v={f.valor} /> },
    { id: "firmas", titulo: "Firmas", ancho: 130, celda: (f) => f.firmas },
    ...(conPlazo ? [{ id: "plazo", titulo: "Plazo", ancho: 90, celda: (f: FilaPendiente) => <span className="mono">{f.plazo}</span> }] : []),
    { id: "accion", titulo: "", ancho: 190, movil: "accion", celda: (f) => accion?.(f) ?? <Link href={f.enlace} className="accion">{f.accion}<Icono nombre="flecha" tam={14} /></Link> },
  ];
  return <TablaDatos filas={filas} columnas={columnas} clave={(f) => f.clave} rotulo="Pendientes" />;
}

/** Buscador simple para tablas. */
export function useBusqueda() {
  const [q, setQ] = useState("");
  const coincide = (...campos: (string | number | undefined | null)[]) =>
    !q.trim() || campos.some((c) => String(c ?? "").toLowerCase().includes(q.trim().toLowerCase()));
  const campo = (placeholder: string) => (
    <label className="buscar-caja">
      <Icono nombre="buscar" tam={16} />
      <input className="buscar" type="search" aria-label={placeholder} placeholder={placeholder} value={q} onChange={(e) => setQ(e.target.value)} />
    </label>
  );
  return { coincide, campo };
}

/** Hora actual leída solo en el navegador (no en el prerender), y refrescada cada minuto. */
export function useAhora(): number | null {
  const [ahora, setAhora] = useState<number | null>(null);
  useEffect(() => {
    const t0 = setTimeout(() => setAhora(Date.now()), 0);
    const t = setInterval(() => setAhora(Date.now()), 60_000);
    return () => { clearTimeout(t0); clearInterval(t); };
  }, []);
  return ahora;
}
