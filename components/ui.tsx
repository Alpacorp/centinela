"use client";
// Piezas comunes: cifras, semáforo, tarjetas, filtros y tablas. El armazón vive en ./armazon y se reexporta aquí.
import Link from "next/link";
import { Fragment, useEffect, useState, type ReactNode } from "react";
import { pesos } from "@/lib/reglas/numeros";
import type { BarraRubro, FilaPendiente } from "@/lib/demo/resumen";
import { Icono } from "./iconos";
import { TablaDatos, type Columna } from "./tabla";

export { Armazon, Pagina } from "./armazon";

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
  "Para pago": "verde", "En revisión": "ambar", Retenida: "rojo", Pagada: "neutro", "Pagada con observación": "rojo", Rechazada: "neutro", Cargada: "neutro",
  "Vía urgente": "rojo", "Sin respaldo": "ambar",
  // Asignación
  Aprobada: "verde", Bloqueada: "rojo",
  // Proveedor y factura
  Verde: "verde", Amarillo: "ambar", Rojo: "rojo", Ámbar: "ambar",
  // Rubro
  Abierto: "verde", "En alerta": "ambar", Bloqueado: "rojo", Sobrecomprometido: "rojo",
  // Verificación de un NIT
  Revisar: "ambar", "Sin alerta": "verde",
};

export const tonoDe = (palabra: string): Tono => TONO[palabra] ?? "neutro";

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
    <dl className="linea-contable">
      {terminos.map((t) => (
        <Fragment key={t.rotulo}>
          {t.op && <span className="op" aria-hidden="true">{t.op}</span>}
          <div className={`termino ${t.aparte ? "aparte" : ""}`}>
            <dt>{t.rotulo}</dt>
            <dd>{t.conteo ? t.valor.toLocaleString("es-CO") : <Millones v={t.valor} />}</dd>
            {t.nota && <div className="nota">{t.nota}</div>}
          </div>
        </Fragment>
      ))}
    </dl>
  );
}

export const pct = (parte: number, total: number) => (total ? `${Math.round((parte * 100) / total)} % del disponible` : "—");

/** Una barra por rubro, todas en la misma escala: comprometido, girado, entregado y la marca del tope. */
export function BarrasRubro({ filas }: { filas: BarraRubro[] }) {
  const m = (v: number) => (v / 1_000_000).toLocaleString("es-CO", { maximumFractionDigits: 1 });
  const max = Math.max(1, ...filas.map((r) => Math.max(r.tope, r.comprometido, r.girado + r.conActaPorPagar)));
  const w = (v: number) => `${(v * 100) / max}%`;
  return (
    <div>
      {filas.map((r) => (
        <div key={r.nombre} className="rubro">
          <span>{r.nombre}</span>
          <div className="rubro-pista" role="img"
            aria-label={`${r.nombre}: tope ${m(r.tope)} millones, comprometido ${m(r.comprometido)}, girado ${m(r.girado)}, entregado con constancia ${m(r.girado + r.conActaPorPagar)}`}>
            <span className="rubro-base" style={{ width: w(r.tope) }} />
            <span className="rubro-comp" style={{ width: w(r.comprometido) }} />
            <span className="rubro-girado" style={{ width: w(r.girado) }} />
            <span className="rubro-acta" style={{ width: w(r.girado + r.conActaPorPagar) }} />
            <span className="rubro-tope" style={{ left: w(r.tope) }} />
          </div>
          <span className="mono rubro-cifra">{m(r.comprometido)} de {m(r.tope)} M · {r.tope ? Math.round((r.comprometido * 100) / r.tope) : 0} %</span>
          {r.estado !== "Abierto" ? <Sem palabra={r.estado} /> : <span />}
        </div>
      ))}
      <p className="clave">
        <b>Barra oscura</b>: comprometido. <b>Azul</b>: girado. <b>Línea fina</b>: entregado con constancia. <b>Marca vertical</b>: tope del rubro. Todos los rubros en la misma escala.
      </p>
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
    { id: "caso", titulo: "Caso", movil: "titulo", orden: (f) => f.titulo, celda: (f) => <><strong>{f.titulo}</strong><div className="sec celda-sub">{f.detalle}</div></> },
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
