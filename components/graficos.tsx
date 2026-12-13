"use client";
// Gráficos del tablero: barra del fondo, rubros, estado de cada factura, proveedores y facturas en el tiempo.
// Cada marca muestra sus datos al pasar el cursor o al enfocarla con el teclado; la leyenda y las tablas
// de la página dejan las mismas cifras a la vista sin depender del cursor.
import { useRef, useState, type CSSProperties, type FocusEvent, type PointerEvent, type ReactNode } from "react";
import { pesos, redondeoMitadArriba } from "@/lib/reglas/numeros";
import type { BarraRubro } from "@/lib/demo/resumen";
import { Sem } from "./ui";

/* ---- Formato ---- */
const millones = (v: number) => `${(v / 1_000_000).toLocaleString("es-CO", { maximumFractionDigits: 1 })} M`;
const cop = (v: number) => `COP ${pesos(v)}`;
/** Parte sobre total en porcentaje entero, la mitad hacia arriba. */
export const porciento = (parte: number, total: number) => (total > 0 ? redondeoMitadArriba(parte * 100, total) : 0);
/** Ancho de una marca: solo para dibujar, no es una cifra que se lea. */
const ancho = (v: number, max: number) => `${max > 0 ? Math.max(0, (v * 100) / max) : 0}%`;

/** Marcas sucesivas «limpias» (1, 2 o 5 por potencia de diez) para el eje. */
function marcas(max: number, cuantas = 4): number[] {
  if (max <= 0) return [0];
  const bruto = max / cuantas;
  const pot = 10 ** Math.floor(Math.log10(bruto));
  const paso = [1, 2, 5, 10].map((m) => m * pot).find((p) => p >= bruto) ?? 10 * pot;
  const fin = Math.ceil(max / paso) * paso;
  return Array.from({ length: Math.round(fin / paso) + 1 }, (_, i) => i * paso);
}

/* ---- Colores ---- */
// Avance del dinero: una sola escala de marino a azul claro (más oscuro = más avanzado).
export const AVANCE = { girado: "#0A2240", entregado: "#2B5BA8", comprometido: "#8DAEDF", libre: "#E3EBF8" } as const;
// Estado de una factura: los colores del semáforo y marino para lo ya pagado. Siempre con su palabra en la leyenda.
export const ESTADOS = [
  { id: "pagada", palabra: "Pagada", color: "#0A2240", de: ["Pagada", "Pagada con observación"] },
  { id: "pago", palabra: "Para pago", color: "#1F8A4C", de: ["Para pago"] },
  { id: "revision", palabra: "En revisión", color: "#E2A400", de: ["En revisión"] },
  { id: "retenida", palabra: "Retenida", color: "#C8102E", de: ["Retenida"] },
  { id: "otra", palabra: "Rechazada o sin evaluar", color: "#B4BCC9", de: ["Rechazada", "Cargada"] },
] as const;
type Estado = (typeof ESTADOS)[number];
const estadoDe = (e: string): Estado => ESTADOS.find((x) => (x.de as readonly string[]).includes(e)) ?? ESTADOS[4];

/* ---- Globo con los datos de una marca ---- */
interface FilaGlobo { rotulo: string; valor: string; color?: string }
interface Globo { titulo: string; filas: FilaGlobo[] }

function useGlobo() {
  const caja = useRef<HTMLDivElement>(null);
  const [g, setG] = useState<(Globo & { x: number; y: number; izquierda: boolean }) | null>(null);
  // Posición relativa a la caja del gráfico; el globo se abre a la izquierda cerca del borde derecho.
  const relativo = (x: number, y: number) => {
    const r = caja.current?.getBoundingClientRect();
    return r ? { x: x - r.left, y: y - r.top, izquierda: x - r.left > r.width - 240 } : { x: 0, y: 0, izquierda: false };
  };
  /** Props para una marca: cursor, foco y nombre accesible. */
  const marca = (d: Globo, enfocable = true) => ({
    role: "img",
    "aria-label": `${d.titulo}. ${d.filas.map((f) => `${f.rotulo}: ${f.valor}`).join(". ")}`,
    tabIndex: enfocable ? 0 : -1,
    onPointerMove: (e: PointerEvent) => setG({ ...d, ...relativo(e.clientX, e.clientY) }),
    // Con el dedo no hay cursor: el toque abre el globo y queda abierto hasta tocar otra parte (blur).
    onPointerDown: (e: PointerEvent) => { if (e.pointerType !== "mouse") setG({ ...d, ...relativo(e.clientX, e.clientY) }); },
    onPointerLeave: (e: PointerEvent) => { if (e.pointerType === "mouse") setG(null); },
    onFocus: (e: FocusEvent<Element>) => {
      const b = e.currentTarget.getBoundingClientRect();
      setG({ ...d, ...relativo(b.left + b.width / 2, b.top) });
    },
    onBlur: () => setG(null),
  });
  const globo = g && (
    <div className="globo" role="presentation" style={{ left: g.x, top: g.y, transform: `translate(${g.izquierda ? "calc(-100% - 14px)" : "14px"}, -50%)` }}>
      <strong className="globo-titulo">{g.titulo}</strong>
      {g.filas.map((f) => (
        <div key={f.rotulo} className="globo-fila">
          {f.color && <span className="globo-clave" style={{ background: f.color }} />}
          <span className="mono globo-valor">{f.valor}</span>
          <span className="globo-rotulo">{f.rotulo}</span>
        </div>
      ))}
    </div>
  );
  return { caja, marca, globo };
}

function Leyenda({ items }: { items: { color: string; texto: ReactNode; linea?: boolean }[] }) {
  return (
    <ul className="leyenda">
      {items.map((x, i) => (
        <li key={i}><span className={x.linea ? "leyenda-linea" : "leyenda-clave"} style={{ background: x.color }} />{x.texto}</li>
      ))}
    </ul>
  );
}

/* ---- 1. El fondo como una barra: girado, entregado, comprometido y libre ---- */
export function FondoBarra({ filas, disponible }: { filas: BarraRubro[]; disponible: number }) {
  const { caja, marca, globo } = useGlobo();
  const suma = (k: "girado" | "conActaPorPagar" | "sinEntregar") => filas.reduce((s, r) => s + r[k], 0);
  const girado = suma("girado");
  const entregado = suma("conActaPorPagar");
  const sinEntregar = suma("sinEntregar");
  const libre = Math.max(0, disponible - girado - entregado - sinEntregar);
  const total = Math.max(disponible, girado + entregado + sinEntregar);
  const partes = [
    { nombre: "Girado a proveedores", valor: girado, color: AVANCE.girado, tinta: "#fff" },
    { nombre: "Entregado, por pagar", valor: entregado, color: AVANCE.entregado, tinta: "#fff" },
    { nombre: "Comprometido, sin entregar", valor: sinEntregar, color: AVANCE.comprometido, tinta: "#0B0D10" },
    { nombre: "Saldo por asignar", valor: libre, color: AVANCE.libre, tinta: "#0B0D10" },
  ];
  return (
    <div className="grafico" ref={caja}>
      <div className="fondo-cabeza">
        <div>
          <span className="fondo-rotulo">Fondo disponible</span>
          <span className="fondo-cifra">COP {millones(disponible)}</span>
        </div>
        <div className="fondo-resumen">
          <span><span className="mono">{porciento(disponible - libre, disponible)} %</span> comprometido</span>
          <span><span className="mono">{porciento(girado + entregado, disponible)} %</span> entregado</span>
          <span><span className="mono">{porciento(girado, disponible)} %</span> girado</span>
        </div>
      </div>
      <div className="fondo-barra" aria-label={`Fondo de COP ${millones(disponible)}`}>
        {partes.filter((p) => p.valor > 0).map((p) => {
          const pc = porciento(p.valor, total);
          return (
            <div key={p.nombre} className="fondo-parte" style={{ flexGrow: p.valor, background: p.color, color: p.tinta }}
              {...marca({ titulo: p.nombre, filas: [{ rotulo: "del fondo", valor: `${pc} %` }, { rotulo: "en pesos", valor: cop(p.valor) }] })}>
              {pc >= 7 && <span className="mono">{pc} %</span>}
            </div>
          );
        })}
      </div>
      <Leyenda items={partes.map((p) => ({ color: p.color, texto: <>{p.nombre} <span className="mono sec">{millones(p.valor)}</span></> }))} />
      {globo}
    </div>
  );
}

/* ---- 2. Rubros: cuánto del tope va comprometido, entregado y girado ---- */
// Regla de CLAUDE.md: lo comprometido toma el color del estado del rubro, lo entregado con constancia va en turquesa
// y lo girado en azul. Tonos con 3:1 o más contra el blanco y la pista; el estado siempre lleva su palabra al lado.
const RUBRO = { girado: "#0B55B8", entregado: "#0E7C86", verde: "#12804A", ambar: "#B86E00", rojo: "#C8102E" } as const;
const tonoRubro = (e: string) => (e === "Bloqueado" || e === "Sobrecomprometido" ? RUBRO.rojo : e === "En alerta" ? RUBRO.ambar : RUBRO.verde);
export function RubrosGrafico({ filas }: { filas: BarraRubro[] }) {
  const { caja, marca, globo } = useGlobo();
  const max = Math.max(1, ...filas.map((r) => Math.max(r.tope, r.comprometido, r.girado + r.conActaPorPagar + r.sinEntregar)));
  const eje = marcas(max / 1_000_000).map((m) => m * 1_000_000);
  const escala = eje[eje.length - 1] || max;
  return (
    <div className="grafico" ref={caja}>
      <Leyenda items={[
        { color: RUBRO.girado, texto: "Girado" },
        { color: RUBRO.entregado, texto: "Entregado con constancia, por pagar" },
        { color: RUBRO.verde, texto: "Comprometido, con cupo" },
        { color: RUBRO.ambar, texto: "Cerca del tope" },
        { color: RUBRO.rojo, texto: "En el tope" },
        { color: AVANCE.libre, texto: "Tope del rubro" },
      ]} />
      <div className="rubros">
        {filas.map((r) => {
          const uso = porciento(r.comprometido, r.tope);
          const tono = tonoRubro(r.estado);
          return (
            <div key={r.nombre} className="rubro-fila">
              <span className="rubro-nombre">{r.nombre}</span>
              <div className="rubro-pista">
                <span aria-hidden="true">
                  {eje.map((m) => <span key={m} className="rubro-reja" style={{ left: ancho(m, escala) }} />)}
                  <span className="rubro-tope-fondo" style={{ width: ancho(r.tope, escala) }} />
                  <span className="rubro-avance">
                    {r.girado > 0 && <span style={{ width: ancho(r.girado, escala), background: RUBRO.girado }} />}
                    {r.conActaPorPagar > 0 && <span style={{ width: ancho(r.conActaPorPagar, escala), background: RUBRO.entregado }} />}
                    {r.sinEntregar > 0 && <span style={{ width: ancho(r.sinEntregar, escala), background: tono }} />}
                  </span>
                  <span className="rubro-tope-marca" style={{ left: ancho(r.tope, escala) }} />
                </span>
                {/* El globo sale solo sobre la barra (hasta el tope o lo comprometido, lo que sea mayor), no en toda la fila. */}
                <span className="rubro-zona" style={{ width: ancho(Math.max(r.tope, r.comprometido), escala) }} {...marca({
              titulo: r.nombre,
              filas: [
                { rotulo: "tope", valor: cop(r.tope), color: AVANCE.libre },
                { rotulo: "comprometido", valor: cop(r.comprometido), color: tono },
                { rotulo: "entregado con constancia", valor: cop(r.girado + r.conActaPorPagar), color: RUBRO.entregado },
                { rotulo: "girado", valor: cop(r.girado), color: RUBRO.girado },
                { rotulo: "uso del tope", valor: `${uso} %` },
              ],
            })} />
              </div>
              <span className="rubro-dato"><span className="mono">{uso} %</span><span className="sec"> del tope</span></span>
              <span className="rubro-estado">{r.estado !== "Abierto" && <Sem palabra={r.estado} />}</span>
            </div>
          );
        })}
        <div className="rubro-fila rubro-eje" aria-hidden="true">
          <span />
          <div className="rubro-pista">
            {eje.map((m) => <span key={m} className="rubro-eje-marca mono" style={{ left: ancho(m, escala) }}>{m / 1_000_000}</span>)}
          </div>
          <span className="rubro-dato sec">millones</span>
          <span />
        </div>
      </div>
      {globo}
    </div>
  );
}

/* ---- 3. Cuántas facturas hay en cada estado ---- */
export interface PuntoFactura { id: string; rubro: string; valor: number; estado: string }

// La tira de un punto por factura se quitó el 13 de diciembre de 2026: confundía. Queda el conteo por estado.
export function PuntosFacturas({ facturas }: { facturas: PuntoFactura[] }) {
  return (
    <div className="grafico">
      <ul className="puntos-leyenda">
        {ESTADOS.map((e) => {
          const n = facturas.filter((f) => estadoDe(f.estado) === e).length;
          if (!n && e.id === "otra") return null;
          return (
            <li key={e.id}>
              <span className="leyenda-clave leyenda-punto" style={{ background: e.color }} />
              <span>{e.palabra}</span>
              <span className="mono puntos-n">{n}</span>
              <span className="mono sec">{porciento(n, facturas.length)} %</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ---- 4. A quién se le asigna: proveedores en orden ---- */
export interface BarraProveedor { clave: string; nombre: string; valor: number; semaforo: string }

export function ProveedoresBarras({ items, cuantos = 7 }: { items: BarraProveedor[]; cuantos?: number }) {
  const { caja, marca, globo } = useGlobo();
  const total = items.reduce((s, x) => s + x.valor, 0);
  const orden = [...items].sort((a, b) => b.valor - a.valor);
  const resto = orden.slice(cuantos);
  const filas: BarraProveedor[] = [...orden.slice(0, cuantos), ...(resto.length ? [{ clave: "otros", nombre: `Otros ${resto.length} proveedores`, valor: resto.reduce((s, x) => s + x.valor, 0), semaforo: "" }] : [])];
  const max = Math.max(1, ...filas.map((x) => x.valor));
  return (
    <div className="grafico" ref={caja}>
      <ol className="proveedores-barras">
        {filas.map((x) => (
          <li key={x.clave}><div className="prov-fila" {...marca({ titulo: x.nombre, filas: [{ rotulo: "asignado", valor: cop(x.valor) }, { rotulo: "de todo lo asignado", valor: `${porciento(x.valor, total)} %` }, ...(x.semaforo ? [{ rotulo: "semáforo del proveedor", valor: x.semaforo }] : [])] })}>
            <span className="prov-nombre">{x.nombre}{x.semaforo && x.semaforo !== "Verde" && <> <Sem palabra={x.semaforo} /></>}</span>
            <span className="prov-pista"><span style={{ width: ancho(x.valor, max), background: x.clave === "otros" ? "#B4BCC9" : AVANCE.girado }} /></span>
            <span className="prov-dato"><span className="mono">{millones(x.valor)}</span> <span className="mono sec">{porciento(x.valor, total)} %</span></span>
          </div></li>
        ))}
      </ol>
      {globo}
    </div>
  );
}

/* ---- 5. Facturas en el tiempo: valor por día, por estado ---- */
export interface FacturaFechada extends PuntoFactura { fecha: string }

const diaCorto = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("es-CO", { day: "numeric", month: "short" }).replace(".", "");

export function FacturasEnElTiempo({ facturas }: { facturas: FacturaFechada[] }) {
  const { caja, marca, globo } = useGlobo();
  const dias = [...new Set(facturas.map((f) => f.fecha))].sort();
  const porDia = dias.map((d) => {
    const fs = facturas.filter((f) => f.fecha === d);
    return { dia: d, total: fs.reduce((s, f) => s + f.valor, 0), n: fs.length, partes: ESTADOS.map((e) => ({ e, v: fs.filter((f) => estadoDe(f.estado) === e).reduce((s, f) => s + f.valor, 0) })) };
  });
  const eje = marcas(Math.max(1, ...porDia.map((d) => d.total)) / 1_000_000, 3).map((m) => m * 1_000_000);
  const escala = eje[eje.length - 1] || 1;
  const estilo = (v: number): CSSProperties => ({ height: ancho(v, escala) });
  const etiquetas = new Set([dias[0], dias[Math.floor(dias.length / 2)], dias[dias.length - 1]]);
  return (
    <div className="grafico" ref={caja}>
      <Leyenda items={ESTADOS.filter((e) => facturas.some((f) => estadoDe(f.estado) === e)).map((e) => ({ color: e.color, texto: e.palabra }))} />
      <div className="tiempo">
        <div className="tiempo-eje" aria-hidden="true">
          {eje.map((m) => <span key={m} className="mono" style={{ bottom: ancho(m, escala) }}>{m / 1_000_000}</span>)}
        </div>
        <div className="tiempo-plano">
          {eje.map((m) => <span key={m} className="tiempo-reja" style={{ bottom: ancho(m, escala) }} />)}
          {porDia.map((d) => (
            <div key={d.dia} className="tiempo-dia" {...marca({
              titulo: `${diaCorto(d.dia)} · ${d.n} ${d.n === 1 ? "factura" : "facturas"}`,
              filas: [{ rotulo: "en total", valor: cop(d.total) }, ...d.partes.filter((p) => p.v > 0).map((p) => ({ rotulo: p.e.palabra, valor: cop(p.v), color: p.e.color }))],
            })}>
              <div className="tiempo-columna">
                {d.partes.filter((p) => p.v > 0).map((p) => <span key={p.e.id} style={{ ...estilo(p.v), background: p.e.color }} />)}
              </div>
              <span className="tiempo-fecha mono">{etiquetas.has(d.dia) ? diaCorto(d.dia) : ""}</span>
            </div>
          ))}
        </div>
      </div>
      <p className="grafico-nota sec">Millones de pesos facturados por día de emisión.</p>
      {globo}
    </div>
  );
}

/* ---- 6. El libro en el tiempo (simulación): presupuesto, asignado, facturado y retenido, y el resultado de cada renglón ---- */
export interface RenglonLibro {
  clave: string; fecha: string; que: string; resultado: string | null;
  acumulado: { vigente: number; comprometido: number; facturado: number; retenido: number };
}

export const SERIES_LIBRO = [
  { id: "vigente", rotulo: "Presupuesto", color: "#0A2240" },
  { id: "comprometido", rotulo: "Asignado", color: "#5A86C9" },
  { id: "facturado", rotulo: "Facturado", color: "#0E7C86" },
  { id: "retenido", rotulo: "Retenido antes de pagarse", color: "#C8102E" },
] as const;

// Resultado de un renglón: verde si pasó, ámbar si espera revisión, rojo si se frenó. Siempre con su palabra.
const RESULTADOS = [
  { palabra: "Pasó", color: "#1F8A4C", de: ["Para pago", "Aprobada", "Pagada"] },
  { palabra: "En revisión", color: "#E2A400", de: ["En revisión"] },
  { palabra: "Retenida o bloqueada", color: "#C8102E", de: ["Retenida", "Bloqueada", "Rechazada"] },
  { palabra: "Otro registro", color: "#B4BCC9", de: [] as string[] },
] as const;
const resultadoDe = (r: string) => RESULTADOS.find((x) => (x.de as readonly string[]).includes(r)) ?? RESULTADOS[3];

export function LibroEnElTiempo({ linea, hasta }: { linea: RenglonLibro[]; hasta: number }) {
  const { caja, marca, globo } = useGlobo();
  const dias = [...new Set(linea.map((s) => s.fecha))].sort();
  const vistos = linea.slice(0, hasta);
  const porDia = dias.map((d) => {
    const del = vistos.filter((s) => s.fecha === d);
    return { dia: d, ultimo: del[del.length - 1] ?? null, renglones: del };
  });
  const conDato = porDia.filter((d) => d.ultimo);
  const tope = Math.max(1, ...linea.map((s) => Math.max(s.acumulado.vigente, s.acumulado.comprometido, s.acumulado.facturado)));
  const eje = marcas(tope / 1_000_000, 4).map((m) => m * 1_000_000);
  const escala = eje[eje.length - 1] || 1;
  const x = (i: number) => ((i + 0.5) * 100) / dias.length;
  const y = (v: number) => 100 - (v * 100) / escala;
  const camino = (k: (typeof SERIES_LIBRO)[number]["id"]) =>
    porDia.map((d, i) => (d.ultimo ? `${x(i)},${y(d.ultimo.acumulado[k])}` : null)).filter(Boolean).join(" ");
  const etiquetas = new Set([dias[0], dias[Math.floor(dias.length / 2)], dias[dias.length - 1]]);
  const masDots = Math.max(1, ...porDia.map((d) => d.renglones.filter((s) => s.resultado).length));
  return (
    <div className="grafico" ref={caja}>
      <Leyenda items={SERIES_LIBRO.map((s) => ({ color: s.color, texto: s.rotulo, linea: true }))} />
      <div className="libro-linea">
        <div className="tiempo-eje" aria-hidden="true">
          {eje.map((m) => <span key={m} className="mono" style={{ bottom: ancho(m, escala) }}>{m / 1_000_000}</span>)}
        </div>
        <div className="libro-plano">
          {eje.map((m) => <span key={m} className="tiempo-reja" style={{ bottom: ancho(m, escala) }} />)}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {SERIES_LIBRO.map((s) => conDato.length > 0 && (
              <polyline key={s.id} points={camino(s.id)} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            ))}
          </svg>
          <div className="libro-dias">
            {porDia.map((d) => (
              <div key={d.dia} className="libro-dia" {...(d.ultimo ? marca({
                titulo: `${diaCorto(d.dia)} · ${d.renglones.length} ${d.renglones.length === 1 ? "registro" : "registros"}`,
                filas: SERIES_LIBRO.map((s) => ({ rotulo: s.rotulo, valor: cop(d.ultimo!.acumulado[s.id]), color: s.color })),
              }) : { "aria-hidden": true })}>
                <span className="tiempo-fecha mono">{etiquetas.has(d.dia) ? diaCorto(d.dia) : ""}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <p className="grafico-nota sec">Millones de pesos acumulados al cierre de cada día.</p>

      <div className="libro-resultados">
        <span className="libro-rotulo sec">Resultado de cada registro</span>
        <div className="libro-puntos" style={{ height: Math.min(90, masDots * 10 + 4) }}>
          {porDia.map((d) => (
            <div key={d.dia} className="libro-puntos-dia">
              {d.renglones.filter((s) => s.resultado).map((s) => {
                const r = resultadoDe(s.resultado!);
                return <span key={s.clave} className="libro-punto" style={{ background: r.color }} {...marca({ titulo: s.que, filas: [{ rotulo: diaCorto(s.fecha), valor: s.resultado!, color: r.color }] }, false)} />;
              })}
            </div>
          ))}
        </div>
        <Leyenda items={RESULTADOS.slice(0, 3).map((r) => ({ color: r.color, texto: `${r.palabra} (${vistos.filter((s) => s.resultado && resultadoDe(s.resultado) === r).length})` }))} />
      </div>
      {globo}
    </div>
  );
}
