"use client";
// Piezas comunes. Estructura del lienzo «Hackthon Wireframes» con los colores, letras y semáforo de docs/06-diseno.md.
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { pesos } from "@/lib/reglas/numeros";
import type { Rol } from "@/lib/reglas";
import { INICIO_ROL, NOMBRE_ROL, USUARIOS, useDemo } from "@/lib/demo/estado";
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
  "Vía urgente": "rojo",
  // Asignación
  Aprobada: "verde", Bloqueada: "rojo",
  // Proveedor y factura
  Verde: "verde", Amarillo: "ambar", Rojo: "rojo", Ámbar: "ambar",
  // Rubro
  Abierto: "verde", "En alerta": "ambar", Bloqueado: "rojo", Sobrecomprometido: "rojo",
};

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
        <span className="sinteticos">Datos sintéticos</span>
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
export function Pagina({ titulo, sub, roles, acciones, children }: {
  titulo: ReactNode; sub?: ReactNode; roles?: Rol[]; acciones?: ReactNode; children: ReactNode;
}) {
  const { usuario, listo } = useDemo();
  const permitido = !roles || (usuario && roles.includes(usuario.rol));
  return (
    <>
      <Barra />
      <main className="contenedor pila">
        <div className="cabeza">
          <div>
            <h1>{titulo}</h1>
            {sub && <div className="sec cabeza-sub">{sub}</div>}
          </div>
          {acciones && <div className="cabeza-acciones">{acciones}</div>}
        </div>
        {!listo ? (
          <p className="sec">Cargando…</p>
        ) : permitido ? (
          <>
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
export function Panel({ titulo, nota, children, className = "", style }: {
  titulo: ReactNode; nota?: ReactNode; children: ReactNode; className?: string; style?: React.CSSProperties;
}) {
  return (
    <section className={`panel ${className}`} style={style}>
      <div className="panel-cabeza">
        <h2>{titulo}</h2>
        {nota && <span className="sec" style={{ fontSize: 12 }}>{nota}</span>}
      </div>
      {children}
    </section>
  );
}

/** Fila de cifras grandes (lienzo: Disponible, Comprometido, Entregado, Girado). */
export function Cifras({ items }: { items: { rotulo: string; valor: number; nota: ReactNode }[] }) {
  return (
    <div className="cifras">
      {items.map((c) => (
        <div key={c.rotulo} className="cifra">
          <div className="rotulo">{c.rotulo}</div>
          <div className="valor"><Millones v={c.valor} /></div>
          <div className="sec" style={{ fontSize: 12 }}>{c.nota}</div>
        </div>
      ))}
    </div>
  );
}

export const pct = (parte: number, total: number) => (total ? `${Math.round((parte * 100) / total)} % del total` : "—");

/** Barras apiladas por rubro: girado, con acta por pagar, comprometido sin entregar y saldo. */
export function BarrasRubro({ filas }: { filas: BarraRubro[] }) {
  const m = (v: number) => (v / 1_000_000).toLocaleString("es-CO", { maximumFractionDigits: 1 });
  return (
    <div className="pila" style={{ gap: 6 }}>
      {filas.map((r) => {
        const base = Math.max(r.tope, r.girado + r.conActaPorPagar + r.sinEntregar, 1);
        const w = (v: number) => `${(v * 100) / base}%`;
        return (
          <div key={r.nombre} className="barra-rubro">
            <span className="barra-rubro-nombre">{r.nombre}</span>
            <div className={`apilada ${r.sobreTope ? "sobre" : ""}`} role="img"
              aria-label={`${r.nombre}: tope ${m(r.tope)} M, comprometido ${m(r.comprometido)} M, girado ${m(r.girado)} M, con acta por pagar ${m(r.conActaPorPagar)} M`}>
              <span className="seg-girado" style={{ width: w(r.girado) }} />
              <span className="seg-acta" style={{ width: w(r.conActaPorPagar) }} />
              <span className="seg-sin" style={{ width: w(r.sinEntregar) }} />
            </div>
            <span className="mono barra-rubro-cifra">{m(r.comprometido)} / {m(r.tope)}</span>
            {r.estado !== "Abierto" ? <Sem palabra={r.estado} /> : <span />}
          </div>
        );
      })}
      <div className="leyenda">
        <span><i className="seg-girado" />Girado</span>
        <span><i className="seg-acta" />Con acta, por pagar</span>
        <span><i className="seg-sin" />Comprometido sin entregar</span>
        <span><i />Saldo</span>
      </div>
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
