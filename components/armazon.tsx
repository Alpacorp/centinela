"use client";
// Armazón de la plataforma: encabezado, menú del rol y la página con su título.
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Fragment, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import type { Rol } from "@/lib/reglas";
import { INICIO_ROL, NOMBRE_ROL, USUARIOS, useDemo } from "@/lib/demo/estado";
import { CORTE_DEMO, HOY_DEMO, parametros } from "@/lib/demo/datos";
import { diasEntre } from "@/lib/reglas/numeros";
import { cuantosPendientes } from "@/lib/demo/resumen";
import { Icono, Logo } from "./iconos";

interface Enlace { href: string; texto: string; icono: string }

const GOBIERNO = (pendientes: string): Enlace[] => [
  { href: pendientes, texto: "Pendientes", icono: "bandeja" },
  { href: "/control", texto: "Control del gasto", icono: "control" },
  { href: "/presupuesto", texto: "Presupuesto", icono: "presupuesto" },
  { href: "/movimientos", texto: "Movimientos", icono: "movimientos" },
  { href: "/asignaciones", texto: "Asignaciones", icono: "asignaciones" },
  { href: "/facturas", texto: "Facturas", icono: "facturas" },
  { href: "/proveedores", texto: "Proveedores", icono: "proveedores" },
  { href: "/inscripcion", texto: "Inscripciones", icono: "inscripcion" },
];

/** La emergencia que se está atendiendo. Va de primeras en el menú, con su simulación y su mapa. */
export const EMERGENCIA = { nombre: "Sismo del Eje Cafetero", fecha: parametros.fecha_emergencia, dia: diasEntre(HOY_DEMO, parametros.fecha_emergencia) };
const DE_LA_EMERGENCIA: Enlace[] = [
  { href: "/simulacion", texto: "Simulación del sismo", icono: "simulacion" },
  { href: "/mapa", texto: "Mapa de la emergencia", icono: "mapa" },
];

/** Distintivo de la emergencia activa: un punto que late y el nombre, con enlace al mapa. */
export function DistintivoEmergencia({ claro }: { claro?: boolean }) {
  return (
    <Link href="/mapa" className={`emergencia${claro ? " emergencia-clara" : ""}`} title={`Emergencia activa desde el ${EMERGENCIA.fecha}: ver el mapa`}>
      <span className="pulso" aria-hidden="true" />
      <span className="emergencia-rotulo">Emergencia activa</span>
      <span className="emergencia-nombre">{EMERGENCIA.nombre}</span>
      <span className="emergencia-dia mono">día {EMERGENCIA.dia}</span>
    </Link>
  );
}

const NAV: Record<Rol, Enlace[]> = {
  coordinadora: GOBIERNO("/coordinadora"),
  control_interno: GOBIERNO("/pendientes"),
  pagos: [
    { href: "/pagos", texto: "Pendientes", icono: "bandeja" },
    { href: "/control", texto: "Control del gasto", icono: "control" },
    { href: "/presupuesto", texto: "Presupuesto", icono: "presupuesto" },
    { href: "/movimientos", texto: "Movimientos", icono: "movimientos" },
    { href: "/facturas", texto: "Facturas", icono: "facturas" },
  ],
  operador: [{ href: "/presupuesto", texto: "Presupuesto", icono: "presupuesto" }, { href: "/movimientos", texto: "Movimientos", icono: "movimientos" }],
  contratista: [{ href: "/contratista", texto: "Mis facturas", icono: "facturas" }, { href: "/inscripcion", texto: "Inscripción", icono: "inscripcion" }],
  revisor: [{ href: "/revisor", texto: "Mis entregas", icono: "entregas" }],
  publico: [],
};

function DondeSeGuarda({ corrida }: { corrida: string | null }) {
  const { guardadoEn, pendientes } = useDemo();
  if (guardadoEn === "cargando" || !corrida) return null;
  const donde = guardadoEn === "supabase" ? (pendientes > 0 ? `guardando en la base de datos (${pendientes})` : "guardada en la base de datos") : "guardada en este navegador";
  return (
    <span className="tope-dato" title={`Corrida ${corrida}: tus decisiones quedan ${donde}. «Reiniciar la demo», en la página de entrada, abre una corrida nueva.`}>
      Demo <span className="mono">{corrida.slice(0, 8)}</span> · {donde}
    </span>
  );
}

const iniciales = (nombre: string) => nombre.split(/[^A-Za-zÁÉÍÓÚÑáéíóúñ0-9]+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join("").toUpperCase();

/**
 * Quién está usando la plataforma. Si el rol tiene varias personas de demostración, es un menú propio para
 * cambiar de una a otra (botón con menú: flechas, Inicio, Fin y Escape; se cierra al pulsar fuera).
 */
function SelectorPersona({ nombre, rol, id, personas, alElegir }: {
  nombre: string; rol: string; id: string; personas: { id: string; nombre: string }[]; alElegir: (id: string) => void;
}) {
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!abierto) return;
    caja.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
    const fuera = (e: PointerEvent) => { if (!caja.current?.contains(e.target as Node)) setAbierto(false); };
    document.addEventListener("pointerdown", fuera);
    return () => document.removeEventListener("pointerdown", fuera);
  }, [abierto]);
  const datos = (
    <>
      <span className="avatar" aria-hidden="true">{iniciales(nombre)}</span>
      <span className="usuario-datos"><strong>{nombre}</strong><span className="usuario-rol">{rol}</span></span>
    </>
  );
  if (personas.length < 2) return <div className="usuario">{datos}</div>;
  const cerrar = () => { setAbierto(false); boton.current?.focus(); };
  const teclas = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!abierto) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setAbierto(true); }
      return;
    }
    if (e.key === "Escape") { e.preventDefault(); cerrar(); return; }
    if (e.key === "Tab") { setAbierto(false); return; }
    const ops = [...(caja.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"]') ?? [])];
    const k = ops.indexOf(document.activeElement as HTMLElement);
    const ir = (j: number) => { e.preventDefault(); ops[(j + ops.length) % ops.length]?.focus(); };
    if (e.key === "ArrowDown") ir(k + 1);
    else if (e.key === "ArrowUp") ir(k - 1);
    else if (e.key === "Home") ir(0);
    else if (e.key === "End") ir(ops.length - 1);
  };
  return (
    <div className="usuario-menu" ref={caja} onKeyDown={teclas}>
      <button type="button" ref={boton} className="usuario" aria-haspopup="menu" aria-expanded={abierto} title="Cambiar de persona" onClick={() => setAbierto((v) => !v)}>
        {datos}
        <Icono nombre="abajo" tam={16} />
      </button>
      {abierto && (
        <div className="usuario-lista" role="menu" aria-label={`Personas con el rol ${rol}`}>
          <p className="usuario-lista-titulo">Entrar como</p>
          {personas.map((u) => (
            <button key={u.id} type="button" role="menuitemradio" aria-checked={u.id === id} className="usuario-opcion" onClick={() => { alElegir(u.id); cerrar(); }}>
              <span className="avatar avatar-chico" aria-hidden="true">{iniciales(u.nombre)}</span>
              <span>{u.nombre}</span>
              {u.id === id && <Icono nombre="listo" tam={16} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Armazón de la plataforma: encabezado fijo, menú lateral del rol y el contenido. */
export function Armazon({ children, sinMenu, completa }: { children: ReactNode; sinMenu?: boolean; completa?: boolean }) {
  const { usuario, entrarComo, aviso, datos, guardado, corrida, listo } = useDemo();
  const ruta = usePathname();
  const router = useRouter();
  const [plegado, setPlegado] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setPlegado(localStorage.getItem("centinela-menu") === "plegado"), 0);
    return () => clearTimeout(t);
  }, []);
  const plegar = () => setPlegado((v) => { localStorage.setItem("centinela-menu", v ? "abierto" : "plegado"); return !v; });
  const nav = usuario ? NAV[usuario.rol] : [];
  const conUsuario = !!usuario && usuario.rol !== "publico";
  const conMenu = conUsuario && !sinMenu;
  const mismoRol = usuario ? USUARIOS.filter((u) => u.rol === usuario.rol) : [];
  const n = cuantosPendientes(usuario?.rol, datos, guardado, usuario?.id);
  const inicio = usuario ? INICIO_ROL[usuario.rol] : "/";
  const activa = (href: string) => ruta === href || ruta.startsWith(href + "/");
  return (
    <div className="app" data-plegado={plegado && !completa ? "" : undefined} data-completa={completa ? "" : undefined}>
      <a className="saltar" href="#contenido">Saltar al contenido</a>
      {completa && (
        <header className="franja">
          <Link href="/" className="franja-marca" aria-label="Centinela, inicio">
            <Logo tam={28} />
            <span className="marca">CENTINELA</span>
          </Link>
          <nav className="franja-nav" aria-label="Principal">
            <DistintivoEmergencia />
            <Link href="/">Portada</Link>
            <Link href="/simulacion">Simulación</Link>
            <Link href="/mapa">Mapa</Link>
            {conUsuario ? <Link href={inicio} className="franja-btn">Volver a mi trabajo</Link> : <Link href="/entrar" className="franja-btn">Entrar con un rol</Link>}
          </nav>
        </header>
      )}
      {!completa && <aside className="lateral" aria-label="Menú lateral">
        <div className="lateral-cabeza">
          <Link href="/" className="lateral-marca" aria-label="CENTINELA Control del gasto de emergencia, ir a la portada">
            <Logo tam={30} />
            <span className="lateral-texto"><span className="marca">CENTINELA</span><span className="lateral-lema">Control del gasto de emergencia</span></span>
          </Link>
          <button type="button" className="lateral-plegar" aria-label={plegado ? "Desplegar menú" : "Plegar menú"} aria-expanded={!plegado} onClick={plegar}>
            <Icono nombre="plegar" tam={16} />
          </button>
        </div>
        <span className="filo" aria-hidden="true" />
        <nav className="lateral-nav lateral-emergencia" aria-label="La emergencia">
          <p className="lateral-grupo lateral-texto"><span className="pulso" aria-hidden="true" />Emergencia activa</p>
          {DE_LA_EMERGENCIA.map((x) => (
            <Link key={x.href} href={x.href} className="lateral-item" title={x.texto} aria-current={activa(x.href) ? "page" : undefined}>
              <Icono nombre={x.icono} /><span className="lateral-texto">{x.texto}</span>
            </Link>
          ))}
        </nav>
        {conMenu && (
          <nav className="lateral-nav" aria-label="Principal">
            <p className="lateral-grupo lateral-texto">Trabajo</p>
            {nav.map((x) => (
              <Link key={x.href} href={x.href} className="lateral-item" title={x.texto} aria-current={activa(x.href) ? "page" : undefined}>
                <Icono nombre={x.icono} />
                <span className="lateral-texto">{x.texto}</span>
                {x.href === inicio && n !== null && n > 0 && <span className="conteo conteo-fuerte">{n}</span>}
              </Link>
            ))}
          </nav>
        )}
        <div className="lateral-pie">
          <p className="lateral-grupo lateral-texto">Demo</p>
          {!conUsuario && (
            <Link href="/" className="lateral-item" title="Portada" aria-current={ruta === "/" ? "page" : undefined}>
              <Icono nombre="bandeja" /><span className="lateral-texto">Portada</span>
            </Link>
          )}
          {!conUsuario && (
            <Link href="/entrar" className="lateral-item" title="Entrar con un rol" aria-current={activa("/entrar") ? "page" : undefined}>
              <Icono nombre="salir" /><span className="lateral-texto">Entrar con un rol</span>
            </Link>
          )}
          <Link href="/publico" className="lateral-item" title="Tablero público" aria-current={activa("/publico") ? "page" : undefined}>
            <Icono nombre="publico" /><span className="lateral-texto">Tablero público</span>
          </Link>
          {conUsuario && (
            <button type="button" className="lateral-item" title="Cambiar de rol" onClick={() => { entrarComo(null); router.push("/entrar"); }}>
              <Icono nombre="salir" /><span className="lateral-texto">Cambiar de rol</span>
            </button>
          )}
        </div>
      </aside>}
      <div className="cuerpo">
        <div className="barra">
          <div className="barra-izq">
            {!completa && <DistintivoEmergencia claro />}
            <span className="tope-dato">Corte <span className="mono">{CORTE_DEMO}</span></span>
            <DondeSeGuarda corrida={listo ? corrida : null} />
          </div>
          {conUsuario && !completa ? (
            <SelectorPersona nombre={usuario!.nombre} rol={NOMBRE_ROL[usuario!.rol]} id={usuario!.id} personas={mismoRol} alElegir={entrarComo} />
          ) : (
            <span className="usuario-rol">{ruta === "/publico" ? "Portal ciudadano · sin registro" : "Demostración · datos ficticios"}</span>
          )}
        </div>
        {aviso && <div className="aviso aviso-tope" role="status">{aviso}</div>}
        {children}
      </div>
    </div>
  );
}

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

/**
 * Toda la fila abre su detalle: un clic en cualquier parte del renglón equivale a pulsar su enlace de detalle.
 * El enlace sigue ahí para el teclado y el lector de pantalla; esto solo agranda el blanco para el cursor y el dedo.
 * No actúa si se pulsó un control, si se está seleccionando texto o si se quiere abrir en otra pestaña.
 */
function abrirFila(e: React.MouseEvent<HTMLElement>) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const t = e.target as HTMLElement;
  if (t.closest("a, button, input, select, textarea, label, summary")) return;
  const fila = t.closest("tbody tr");
  if (!fila || window.getSelection()?.toString()) return;
  fila.querySelector<HTMLElement>("a.accion, button.accion, a.ficha")?.click();
}

const OTRAS: Enlace[] = [
  { href: "/publico", texto: "Tablero público", icono: "publico" },
  { href: "/simulacion", texto: "Simulación", icono: "simulacion" },
  { href: "/mapa", texto: "Mapa de la emergencia", icono: "mapa" },
];

/** Migas de pan: Inicio del rol › módulo › página. Salen solas de la ruta y del menú del rol (WCAG 2.4.8). */
export function Migas({ actual }: { actual?: string }) {
  const { usuario } = useDemo();
  const ruta = usePathname();
  const nav = usuario ? NAV[usuario.rol] : [];
  const inicio = usuario && usuario.rol !== "publico" ? INICIO_ROL[usuario.rol] : "/";
  const enInicio = nav.find((e) => e.href === inicio);
  // Cuando el inicio del rol es un módulo con nombre propio («Mis entregas»), la miga lleva ese nombre.
  const migas = [{ href: inicio, texto: !enInicio || enInicio.texto === "Pendientes" ? "Inicio" : enInicio.texto }];
  const base = `/${ruta.split("/")[1] ?? ""}`;
  const seccion = [...nav, ...OTRAS].find((e) => e.href === base);
  if (seccion && seccion.href !== inicio) migas.push({ href: seccion.href, texto: seccion.texto });
  if (ruta !== migas[migas.length - 1].href) migas.push({ href: ruta, texto: actual ?? decodeURIComponent(ruta.split("/").pop() ?? "") });
  return (
    <nav className="migas" aria-label="Ruta de navegación">
      <ol>
        {migas.map((m, i) => (
          <li key={m.href}>
            {i === migas.length - 1 ? <span aria-current="page">{m.texto}</span> : <Link href={m.href}>{m.texto}</Link>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function Pagina({ titulo, sub, roles, acciones, miga, children }: {
  titulo: ReactNode; sub?: ReactNode; roles?: Rol[]; acciones?: ReactNode; folio?: string; miga?: string; children: ReactNode;
}) {
  const { usuario, listo } = useDemo();
  const ruta = usePathname();
  const permitido = !roles || (usuario && roles.includes(usuario.rol));
  return (
    <Armazon>
      <main className="contenido pila" id="contenido" onClick={abrirFila}>
        <Migas actual={miga ?? (typeof titulo === "string" ? titulo : undefined)} />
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
            {usuario && ruta === INICIO_ROL[usuario.rol] && <Recorrido key={usuario.rol} rol={usuario.rol} />}
            {children}
            <p className="pie-pagina">Cifras en pesos colombianos (COP). Datos de demostración, ficticios.</p>
          </>
        ) : (
          <div className="aviso">
            Esta pantalla es de {roles!.map((r) => NOMBRE_ROL[r]).join(" o ")}.{" "}
            {usuario ? <Link href={INICIO_ROL[usuario.rol]}>Ir a tu inicio</Link> : <Link href="/entrar">Elige un rol</Link>}
          </div>
        )}
      </main>
    </Armazon>
  );
}
