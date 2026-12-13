"use client";
// Piezas comunes. Estructura del lienzo «Hackthon Wireframes» con los colores, letras y semáforo de docs/06-diseno.md.
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Fragment, useEffect, useState, type ReactNode } from "react";
import { pesos } from "@/lib/reglas/numeros";
import type { Rol } from "@/lib/reglas";
import { INICIO_ROL, NOMBRE_ROL, USUARIOS, useDemo } from "@/lib/demo/estado";
import { CORTE_DEMO } from "@/lib/demo/datos";
import { cuantosPendientes, type BarraRubro, type FilaPendiente } from "@/lib/demo/resumen";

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
};

export const tonoDe = (palabra: string): Tono => TONO[palabra] ?? "neutro";

/** Sello del expediente: el estado, grande y con su palabra. */
export function Sello({ palabra }: { palabra: string }) {
  return <span className={`sello sello-${tonoDe(palabra)}`}>{palabra}</span>;
}

export function Sem({ palabra, puntaje }: { palabra: string; puntaje?: number }) {
  return (
    <span className={`sem sem-${TONO[palabra] ?? "neutro"}`}>
      {palabra}{puntaje !== undefined && <span className="mono"> · {puntaje}</span>}
    </span>
  );
}

const GOBIERNO = (pendientes: string) => [
  { href: "/presupuesto", texto: "Presupuesto" },
  { href: "/asignaciones", texto: "Asignaciones" },
  { href: "/facturas", texto: "Trazabilidad" },
  { href: "/proveedores", texto: "Proveedores" },
  { href: "/control", texto: "Control" },
  { href: pendientes, texto: "Pendientes" },
];

const NAV: Record<Rol, { href: string; texto: string }[]> = {
  coordinadora: GOBIERNO("/coordinadora"),
  control_interno: GOBIERNO("/pendientes"),
  pagos: [
    { href: "/facturas", texto: "Trazabilidad" },
    { href: "/presupuesto", texto: "Presupuesto" },
    { href: "/control", texto: "Control" },
    { href: "/pagos", texto: "Pendientes" },
  ],
  operador: [{ href: "/presupuesto", texto: "Presupuesto" }],
  contratista: [{ href: "/contratista", texto: "Mis facturas" }],
  revisor: [{ href: "/revisor", texto: "Mis entregas" }],
  publico: [{ href: "/publico", texto: "Resumen" }],
};

function DondeSeGuarda() {
  const { guardadoEn, pendientes } = useDemo();
  if (guardadoEn === "cargando") return null;
  const texto = guardadoEn === "supabase"
    ? pendientes > 0 ? `Guardando en Supabase (${pendientes})` : "Guardado en Supabase"
    : "Guardado en este navegador";
  return <span className="sec" style={{ fontSize: 12 }} title="Dónde quedan las decisiones de esta corrida">{texto}</span>;
}

export function Barra() {
  const { usuario, entrarComo, aviso, datos, guardado } = useDemo();
  const ruta = usePathname();
  const router = useRouter();
  const nav = usuario ? NAV[usuario.rol] : NAV.publico;
  const mismoRol = usuario ? USUARIOS.filter((u) => u.rol === usuario.rol) : [];
  const n = cuantosPendientes(usuario?.rol, datos, guardado, usuario?.id);
  const inicio = usuario ? INICIO_ROL[usuario.rol] : "/";
  return (
    <header className="barra">
      <div className="barra-in">
        <Link href="/" className="marca">CENTINELA</Link>
        <nav className="nav" aria-label="Principal">
          {nav.map((x) => (
            <Link key={x.href} href={x.href} aria-current={ruta === x.href || ruta.startsWith(x.href + "/") ? "page" : undefined}>
              {x.texto}{x.href === inicio && n !== null ? <span className="mono"> ({n})</span> : null}
            </Link>
          ))}
        </nav>
        <div className="rol">
          {usuario ? (
            <span>
              Rol:{" "}
              {mismoRol.length > 1 ? (
                <select aria-label="Persona del rol" value={usuario.id} onChange={(e) => entrarComo(e.target.value)}>
                  {mismoRol.map((u) => <option key={u.id} value={u.id}>{u.nombre}</option>)}
                </select>
              ) : (
                <strong>{usuario.nombre}</strong>
              )}
            </span>
          ) : (
            <span>Portal ciudadano · sin registro</span>
          )}
          <span className="sec" style={{ fontSize: 12 }}>
            <button className="enlace" onClick={() => { entrarComo(null); router.push("/"); }}>Cambiar de rol</button>
            {" · "}<DondeSeGuarda />
          </span>
        </div>
      </div>
      {aviso && <div className="aviso" role="status" style={{ borderRadius: 0, textAlign: "center" }}>{aviso}</div>}
    </header>
  );
}

/** Página con barra. Si el rol no corresponde, lo dice en vez de esconder la pantalla. */
/** Recorrido guiado de la primera entrada de cada rol (docs/06-diseno.md). */
const RECORRIDOS: Partial<Record<Rol, string[]>> = {
  control_interno: [
    "Esta es tu bandeja. Lo rojo va primero.",
    "Abre una alerta para ver por qué salió.",
    "Decide: aprobar con nota, pedir soporte o rechazar. Todo queda registrado.",
  ],
  coordinadora: [
    "Aquí salen primero los rubros en alerta o bloqueados.",
    "Crea una asignación: Centinela revisa el tope, el proveedor y la fuente antes de comprometer.",
    "Las asignaciones a un proveedor en rojo las decide control interno, no tú.",
  ],
  pagos: [
    "Primero, las liberaciones que esperan tu segunda firma.",
    "Después, lo que pasó las reglas y está para pago.",
    "Registra el pago: queda en el historial y cambia el tablero público.",
  ],
  contratista: [
    "Carga tu factura con su CUFE.",
    "Mira en qué va cada una y por qué.",
    "Si queda retenida, aquí ves qué soporte falta.",
  ],
  revisor: [
    "Estas son las entregas que esperan tu confirmación.",
    "Escribe la cantidad que llegó de verdad.",
    "Si llegó menos, deja la observación: la factura pasa a revisión.",
  ],
};

function Recorrido({ rol }: { rol: Rol }) {
  const pasos = RECORRIDOS[rol];
  const clave = `centinela-recorrido-${rol}`;
  const [abierto, setAbierto] = useState<boolean | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setAbierto(localStorage.getItem(clave) !== "visto"), 0);
    return () => clearTimeout(t);
  }, [clave]);
  if (!pasos || abierto === null) return null;
  if (!abierto) return <p style={{ margin: 0, fontSize: 12 }}><button className="enlace" onClick={() => setAbierto(true)}>Ver el recorrido de este rol</button></p>;
  return (
    <aside className="recorrido" aria-label="Recorrido guiado">
      <div className="panel-cabeza">
        <h2>Recorrido · {NOMBRE_ROL[rol]}</h2>
        <button className="enlace" onClick={() => { localStorage.setItem(clave, "visto"); setAbierto(false); }}>Entendido, cerrar</button>
      </div>
      <ol>{pasos.map((p) => <li key={p}>{p}</li>)}</ol>
    </aside>
  );
}

export function Folio({ seccion }: { seccion?: string }) {
  const { corrida, listo } = useDemo();
  return (
    <div className="folio">
      Libro de control{seccion ? ` · ${seccion}` : ""} · corte {CORTE_DEMO}{listo && corrida ? ` · corrida ${corrida.slice(0, 8)}` : ""}
    </div>
  );
}

export function Pagina({ titulo, sub, roles, acciones, folio, children }: {
  titulo: ReactNode; sub?: ReactNode; roles?: Rol[]; acciones?: ReactNode; folio?: string; children: ReactNode;
}) {
  const { usuario, listo } = useDemo();
  const ruta = usePathname();
  const permitido = !roles || (usuario && roles.includes(usuario.rol));
  return (
    <>
      <Barra />
      <main className="contenedor pila">
        <div className="cabeza">
          <div>
            <Folio seccion={folio} />
            <h1>{titulo}</h1>
            {sub && <div className="sec cabeza-sub">{sub}</div>}
          </div>
          {acciones && <div className="cabeza-acciones">{acciones}</div>}
        </div>
        {!listo ? (
          <p className="sec">Cargando…</p>
        ) : permitido ? (
          <>
            {usuario && ruta === INICIO_ROL[usuario.rol] && <Recorrido key={usuario.rol} rol={usuario.rol} />}
            {children}
            <p className="sec" style={{ fontSize: 12, margin: 0 }}>Cifras en pesos colombianos (COP). Datos de demostración, ficticios.</p>
          </>
        ) : (
          <div className="aviso">
            Esta pantalla es de {roles!.map((r) => NOMBRE_ROL[r]).join(" o ")}.{" "}
            {usuario ? <Link href={INICIO_ROL[usuario.rol]}>Ir a tu inicio</Link> : <Link href="/">Elige un rol en la portada</Link>}
          </div>
        )}
      </main>
    </>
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
          {o.texto}{o.n !== undefined && <span className="mono"> ({o.n})</span>}
        </button>
      ))}
    </div>
  );
}

/** Tabla de pendientes del lienzo: Nivel, Caso, Valor, Firmas, Plazo y una acción. */
export function TablaPendientes({ filas, vacio, accion }: {
  filas: FilaPendiente[]; vacio: ReactNode; accion?: (f: FilaPendiente) => ReactNode;
}) {
  if (filas.length === 0) return <div className="panel"><strong>Nada pendiente.</strong> {vacio}</div>;
  const conPlazo = filas.some((f) => f.plazo !== "—");
  return (
    <table className="tabla tabla-alta">
      <thead>
        <tr>
          <th style={{ width: 150 }}>Nivel</th><th>Caso</th><th className="num" style={{ width: 150 }}>Valor</th>
          <th style={{ width: 150 }}>Firmas</th>{conPlazo && <th style={{ width: 90 }}>Plazo</th>}<th style={{ width: 200 }}></th>
        </tr>
      </thead>
      <tbody>
        {filas.map((f) => (
          <tr key={f.clave}>
            <td><Sem palabra={f.nivel} puntaje={f.puntaje} /></td>
            <td><strong>{f.titulo}</strong><div className="sec" style={{ fontSize: 13 }}>{f.detalle}</div></td>
            <td className="num"><Cop v={f.valor} /></td>
            <td>{f.firmas}</td>
            {conPlazo && <td className="mono">{f.plazo}</td>}
            <td>{accion?.(f) ?? <Link href={f.enlace} className="accion">{f.accion} ›</Link>}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Buscador simple para tablas. */
export function useBusqueda() {
  const [q, setQ] = useState("");
  const coincide = (...campos: (string | number | undefined | null)[]) =>
    !q.trim() || campos.some((c) => String(c ?? "").toLowerCase().includes(q.trim().toLowerCase()));
  const campo = (placeholder: string) => (
    <input className="buscar" aria-label={placeholder} placeholder={placeholder} value={q} onChange={(e) => setQ(e.target.value)} />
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
