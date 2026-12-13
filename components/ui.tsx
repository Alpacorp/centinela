"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { pesos } from "@/lib/reglas/numeros";
import type { Rol } from "@/lib/reglas";
import { INICIO_ROL, NOMBRE_ROL, USUARIOS, useDemo } from "@/lib/demo/estado";

export function Cop({ v }: { v: number }) {
  return <span className="mono"><span className="cop">COP </span>{pesos(v)}</span>;
}

export function Millones({ v }: { v: number }) {
  const m = v / 1_000_000;
  return <span className="mono">{m.toLocaleString("es-CO", { maximumFractionDigits: 2 })} M</span>;
}

export function Porcentaje({ bp }: { bp: number }) {
  return <span className="mono">{(bp / 100).toLocaleString("es-CO", { maximumFractionDigits: 2 })} %</span>;
}

type Tono = "rojo" | "ambar" | "verde" | "neutro";
const TONO: Record<string, Tono> = {
  // Factura
  "Para pago": "verde", "En revisión": "ambar", Retenida: "rojo", Pagada: "neutro", "Pagada con observación": "rojo", Rechazada: "neutro", Cargada: "neutro",
  // Asignación
  Aprobada: "verde", Bloqueada: "rojo",
  // Proveedor
  Verde: "verde", Amarillo: "ambar", Rojo: "rojo", Ámbar: "ambar",
  // Rubro
  Abierto: "verde", "En alerta": "ambar", Bloqueado: "rojo", Sobrecomprometido: "rojo",
};

export function Sem({ palabra }: { palabra: string }) {
  return <span className={`sem sem-${TONO[palabra] ?? "neutro"}`}>{palabra}</span>;
}

const NAV: Record<Rol, { href: string; texto: string }[]> = {
  coordinadora: [
    { href: "/coordinadora", texto: "Pendiente hoy" },
    { href: "/presupuesto", texto: "Presupuesto" },
    { href: "/asignaciones", texto: "Asignaciones" },
    { href: "/proveedores", texto: "Proveedores" },
    { href: "/facturas", texto: "Facturas" },
  ],
  control_interno: [
    { href: "/control", texto: "Pendiente hoy" },
    { href: "/facturas", texto: "Facturas" },
    { href: "/asignaciones", texto: "Asignaciones" },
    { href: "/proveedores", texto: "Proveedores" },
    { href: "/presupuesto", texto: "Presupuesto" },
  ],
  pagos: [
    { href: "/pagos", texto: "Pendiente hoy" },
    { href: "/facturas", texto: "Facturas" },
    { href: "/presupuesto", texto: "Presupuesto" },
  ],
  operador: [{ href: "/presupuesto", texto: "Presupuesto" }],
  contratista: [{ href: "/contratista", texto: "Mis facturas" }],
  revisor: [{ href: "/revisor", texto: "Mis entregas" }],
  publico: [{ href: "/publico", texto: "Tablero público" }],
};

function DondeSeGuarda() {
  const { guardadoEn, pendientes } = useDemo();
  if (guardadoEn === "cargando") return null;
  const texto = guardadoEn === "supabase"
    ? pendientes > 0 ? `Guardando en Supabase (${pendientes})` : "Guardado en Supabase"
    : "Guardado en este navegador";
  return <span className="sec" style={{ fontSize: 12, whiteSpace: "nowrap" }} title="Dónde quedan las decisiones de esta corrida">{texto}</span>;
}

export function Barra() {
  const { usuario, entrarComo, aviso } = useDemo();
  const ruta = usePathname();
  const router = useRouter();
  const nav = usuario ? NAV[usuario.rol] : NAV.publico;
  const mismoRol = usuario ? USUARIOS.filter((u) => u.rol === usuario.rol) : [];
  return (
    <header className="barra">
      <div className="barra-in">
        <Link href="/" className="marca">CENTINELA</Link>
        <nav className="nav" aria-label="Principal">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} aria-current={ruta === n.href || ruta.startsWith(n.href + "/") ? "page" : undefined}>
              {n.texto}
            </Link>
          ))}
        </nav>
        <span className="sec" style={{ fontSize: 13 }}>
          {usuario ? (
            mismoRol.length > 1 ? (
              <label>
                Entraste como{" "}
                <select
                  value={usuario.id}
                  onChange={(e) => entrarComo(e.target.value)}
                  style={{ font: "inherit", border: "1px solid var(--linea)", borderRadius: 2, padding: "2px 4px" }}
                >
                  {mismoRol.map((u) => <option key={u.id} value={u.id}>{u.nombre}</option>)}
                </select>
              </label>
            ) : (
              <>Entraste como {usuario.nombre}</>
            )
          ) : (
            "Sin rol"
          )}{" "}
          · <button className="sec" style={{ textDecoration: "underline", background: "none", border: 0, cursor: "pointer", font: "inherit" }}
            onClick={() => { entrarComo(null); router.push("/"); }}>Cambiar de rol</button>
        </span>
        <DondeSeGuarda />
      </div>
      {aviso && <div className="aviso" role="status" style={{ borderRadius: 0, textAlign: "center" }}>{aviso}</div>}
    </header>
  );
}

/** Página con barra. Si el rol no corresponde, lo dice en vez de esconder la pantalla. */
export function Pagina({ titulo, sub, roles, acciones, children }: {
  titulo: string; sub?: ReactNode; roles?: Rol[]; acciones?: ReactNode; children: ReactNode;
}) {
  const { usuario, listo } = useDemo();
  const permitido = !roles || (usuario && roles.includes(usuario.rol));
  return (
    <>
      <Barra />
      <main className="contenedor pila">
        <div className="fila" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
          <div>
            <h1>{titulo}</h1>
            {sub && <div className="sec" style={{ marginTop: 2 }}>{sub}</div>}
          </div>
          {acciones}
        </div>
        {!listo ? (
          <p className="sec">Cargando…</p>
        ) : permitido ? (
          <>
            {children}
            <p className="sec" style={{ fontSize: 12, margin: 0 }}>Cifras de las tablas en pesos colombianos (COP). Datos de demostración, ficticios.</p>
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
