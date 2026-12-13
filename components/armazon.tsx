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
import { GuiaVista, abrirGuiaCompleta, reiniciarGuias } from "./guia";
import { Desplegable } from "./desplegable";
import { guiaDeRuta } from "@/lib/demo/guias";

interface Enlace { href: string; texto: string; icono: string; hijos?: Enlace[]; tablero?: boolean }

const TABLERO_PUBLICO: Enlace = { href: "/publico", texto: "Tablero público", icono: "publico", tablero: true };

/** «Presupuesto» con su subsección «Reasignar entre rubros» (el deslizador y el historial de repartos). */
const PRESUPUESTO: Enlace = { href: "/presupuesto", texto: "Presupuesto", icono: "presupuesto", tablero: true,
  hijos: [{ href: "/presupuesto/repartos", texto: "Reasignar entre rubros", icono: "repartir" }] };

/** «Proveedores» con sus subsecciones: lo que se le asigna a cada uno y su inscripción (13 dic 2026). */
const PROVEEDORES: Enlace = { href: "/proveedores", texto: "Proveedores", icono: "proveedores",
  hijos: [{ href: "/asignaciones", texto: "Asignaciones", icono: "asignaciones" }, { href: "/inscripcion", texto: "Inscripciones", icono: "inscripcion" }] };

const GOBIERNO = (pendientes: string): Enlace[] => [
  { href: pendientes, texto: "Pendientes", icono: "bandeja" },
  { href: "/control", texto: "Control del gasto", icono: "control", tablero: true },
  PRESUPUESTO,
  { href: "/movimientos", texto: "Movimientos", icono: "movimientos" },
  { href: "/facturas", texto: "Facturas", icono: "facturas" },
  PROVEEDORES,
];

/** La emergencia que se está atendiendo. Va de primeras en el menú, con su simulación y su mapa. */
export const EMERGENCIA = { nombre: "Sismo del Eje Cafetero", fecha: parametros.fecha_emergencia, dia: diasEntre(HOY_DEMO, parametros.fecha_emergencia) };
const DE_LA_EMERGENCIA: Enlace[] = [
  { href: "/simulacion", texto: "Simulación del sismo", icono: "simulacion" },
  { href: "/mapa", texto: "Mapa de la emergencia", icono: "mapa" },
];

/** Distintivo de la emergencia activa: un punto que late y el nombre, con enlace al mapa. */
// Otras emergencias del selector: ejemplos sin datos, para mostrar que la plataforma separa la información por emergencia.
const OTRAS_EMERGENCIAS = [
  { nombre: "Inundaciones de la temporada de lluvias", fecha: "ejemplo" },
  { nombre: "Deslizamiento en la vía al mar", fecha: "ejemplo" },
];

/** En qué emergencia se está: un selector con la activa (simulación y mapa) y otras de ejemplo, sin datos. */
export function DistintivoEmergencia({ claro }: { claro?: boolean }) {
  return (
    <Desplegable clase={`emergencia${claro ? " emergencia-clara" : ""}`} titulo="Cambiar de emergencia o ver su simulación y su mapa" boton={<>
      <span className="pulso" aria-hidden="true" />
      <span className="emergencia-rotulo">Emergencia activa</span>
      <span className="emergencia-nombre">{EMERGENCIA.nombre}</span>
      <span className="emergencia-dia mono">día {EMERGENCIA.dia}</span>
      <Icono nombre="abajo" tam={14} />
    </>}>
      <p className="desplegable-rotulo">Emergencias</p>
      <div className="desplegable-item desplegable-activa">
        <span><strong>{EMERGENCIA.nombre}</strong><span className="sec">desde el {EMERGENCIA.fecha} · día {EMERGENCIA.dia} · activa</span></span>
        <span className="desplegable-acciones">
          <Link href="/simulacion">Simulación</Link>
          <Link href="/mapa">Mapa</Link>
        </span>
      </div>
      {OTRAS_EMERGENCIAS.map((e) => (
        <div key={e.nombre} className="desplegable-item" aria-disabled="true">
          <span><strong>{e.nombre}</strong><span className="sec">ejemplo · sin datos en la demo</span></span>
        </div>
      ))}
    </Desplegable>
  );
}

/** Menú «Demo» del encabezado: portada, guías y cambio de rol (antes al pie del menú lateral). */
function MenuDemo({ dato, conUsuario, conTableros, alSalir }: { dato: ReactNode; conUsuario: boolean; conTableros: boolean; alSalir: () => void }) {
  const ruta = usePathname();
  return (
    <Desplegable clase="btn btn-sec btn-chico" etiqueta="Opciones de la demo" alDerecha boton={<><Icono nombre="guia" tam={16} />Demo<Icono nombre="abajo" tam={14} /></>}>
      <p className="desplegable-rotulo">Demo</p>
      <div className="desplegable-dato">{dato}</div>
      {!conUsuario && <Link className="desplegable-item" href="/">Portada</Link>}
      {!conUsuario && <Link className="desplegable-item" href="/entrar">Entrar con un rol</Link>}
      {!conTableros && <Link className="desplegable-item" href="/publico">Tablero público</Link>}
      {guiaDeRuta(ruta) && <button type="button" className="desplegable-item" onClick={abrirGuiaCompleta}>Guía de esta vista</button>}
      <button type="button" className="desplegable-item" onClick={reiniciarGuias}>Ver de nuevo las guías</button>
      {conUsuario && <button type="button" className="desplegable-item" onClick={alSalir}>Cambiar de rol</button>}
    </Desplegable>
  );
}

const NAV: Record<Rol, Enlace[]> = {
  coordinadora: GOBIERNO("/coordinadora"),
  control_interno: GOBIERNO("/pendientes"),
  pagos: [
    { href: "/pagos", texto: "Pendientes", icono: "bandeja" },
    { href: "/control", texto: "Control del gasto", icono: "control", tablero: true },
    PRESUPUESTO,
    { href: "/movimientos", texto: "Movimientos", icono: "movimientos" },
    { href: "/facturas", texto: "Facturas", icono: "facturas" },
  ],
  operador: [PRESUPUESTO, { href: "/movimientos", texto: "Movimientos", icono: "movimientos" }],
  contratista: [{ href: "/inscripcion", texto: "Inscripción", icono: "inscripcion" }, { href: "/contratista", texto: "Mis facturas", icono: "facturas" }],
  revisor: [{ href: "/revisor", texto: "Mis entregas", icono: "entregas", hijos: [{ href: "/revisor/historial", texto: "Historial", icono: "reloj" }] }],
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

const ICONO_ROL: Record<Rol, string> = {
  coordinadora: "asignaciones", control_interno: "control", pagos: "pago", contratista: "facturas", revisor: "entregas", operador: "presupuesto", publico: "publico",
};

/**
 * Selector de roles del encabezado: dice quién está usando la plataforma y deja entrar con cualquier usuario de
 * demostración. Es un menú propio (botón con menú: flechas, Inicio, Fin y Escape; se cierra al pulsar fuera).
 * Al cambiar de rol lleva al inicio de ese rol; entre personas del mismo rol, se queda en la página.
 */
function SelectorRol() {
  const { usuario, entrarComo, datos, guardado, listo } = useDemo();
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!abierto) return;
    (caja.current?.querySelector<HTMLElement>('[aria-checked="true"]') ?? caja.current?.querySelector<HTMLElement>('[role="menuitemradio"]'))?.focus();
    const fuera = (e: PointerEvent) => { if (!caja.current?.contains(e.target as Node)) setAbierto(false); };
    document.addEventListener("pointerdown", fuera);
    return () => document.removeEventListener("pointerdown", fuera);
  }, [abierto]);
  const actual = usuario && usuario.rol !== "publico" ? usuario : null;
  const cerrar = () => { setAbierto(false); boton.current?.focus(); };
  const elegir = (u: (typeof USUARIOS)[number]) => {
    entrarComo(u.id);
    cerrar();
    if (u.rol !== actual?.rol) router.push(INICIO_ROL[u.rol]);
  };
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
      <button type="button" ref={boton} className={`usuario${actual ? "" : " usuario-entrar"}`} aria-haspopup="menu" aria-expanded={abierto} title={actual ? "Cambiar de rol o de persona" : undefined} onClick={() => setAbierto((v) => !v)}>
        {actual ? (
          <>
            <span className="avatar" aria-hidden="true">{iniciales(actual.nombre)}</span>
            <span className="usuario-datos"><strong>{actual.nombre}</strong><span className="usuario-rol">{NOMBRE_ROL[actual.rol]}</span></span>
          </>
        ) : (
          <>
            <span className="avatar" aria-hidden="true"><Icono nombre="salir" tam={16} /></span>
            <span className="usuario-datos"><strong>Entrar con un rol</strong><span className="usuario-rol">Demostración · sin contraseña</span></span>
          </>
        )}
        <Icono nombre="abajo" tam={16} />
      </button>
      {abierto && (
        <div className="usuario-lista" role="menu" aria-label="Entrar con un rol">
          <p className="usuario-lista-titulo">Entrar como · cada rol ve solo lo suyo</p>
          {USUARIOS.map((u) => {
            const n = listo ? cuantosPendientes(u.rol, datos, guardado, u.id) : null;
            return (
              <button key={u.id} type="button" role="menuitemradio" aria-checked={u.id === actual?.id} className="usuario-opcion" onClick={() => elegir(u)}>
                <span className="avatar avatar-chico" aria-hidden="true"><Icono nombre={ICONO_ROL[u.rol]} tam={15} /></span>
                <span className="usuario-opcion-texto">
                  <span>{u.nombre}</span>
                  <span className="usuario-rol">{u.rol === "publico" ? "Tablero público, sin registro" : NOMBRE_ROL[u.rol]}</span>
                </span>
                {n !== null && n > 0 && <span className="conteo" title={`${n} pendientes hoy`}>{n}<span className="solo-lector"> pendientes hoy</span></span>}
                {u.id === actual?.id && <Icono nombre="listo" tam={16} />}
              </button>
            );
          })}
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
  const [menuAbierto, setMenuAbierto] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setPlegado(localStorage.getItem("centinela-menu") === "plegado"), 0);
    return () => clearTimeout(t);
  }, []);
  const plegar = () => setPlegado((v) => { localStorage.setItem("centinela-menu", v ? "abierto" : "plegado"); return !v; });
  const hamburguesa = useRef<HTMLButtonElement>(null);
  // Con el menú del celular abierto, la página de atrás no se desliza y Escape lo cierra desde cualquier parte.
  useEffect(() => {
    if (!menuAbierto) return;
    document.documentElement.classList.add("menu-abierto");
    const tecla = (e: globalThis.KeyboardEvent) => { if (e.key === "Escape") { setMenuAbierto(false); hamburguesa.current?.focus(); } };
    document.addEventListener("keydown", tecla);
    return () => { document.documentElement.classList.remove("menu-abierto"); document.removeEventListener("keydown", tecla); };
  }, [menuAbierto]);
  // Al cambiar de vista (también con el botón «atrás»), el menú se cierra.
  useEffect(() => { const t = setTimeout(() => setMenuAbierto(false), 0); return () => clearTimeout(t); }, [ruta]);
  const nav = usuario ? NAV[usuario.rol] : [];
  const conUsuario = !!usuario && usuario.rol !== "publico";
  const conMenu = conUsuario && !sinMenu;
  const n = cuantosPendientes(usuario?.rol, datos, guardado, usuario?.id);
  const inicio = usuario ? INICIO_ROL[usuario.rol] : "/";
  const activa = (href: string) => ruta === href || ruta.startsWith(href + "/");
  // Los tableros (cifras e indicadores para consultar) van juntos; el trabajo del día, aparte.
  const tableros = nav.some((x) => x.tablero) ? [...nav.filter((x) => x.tablero), TABLERO_PUBLICO] : [];
  const trabajo = nav.filter((x) => !x.tablero);
  const enlaces = (lista: Enlace[]) => (
    lista.map((x) => (
              <Fragment key={x.href}>
                <Link href={x.href} className="lateral-item" title={x.texto}
                  aria-current={activa(x.href) && !x.hijos?.some((h) => activa(h.href)) ? "page" : undefined}>
                  <Icono nombre={x.icono} />
                  <span className="lateral-texto">{x.texto}</span>
                  {x.href === inicio && n !== null && n > 0 && <span className="conteo conteo-fuerte">{n}</span>}
                </Link>
                {x.hijos?.map((h) => (
                  <Link key={h.href} href={h.href} className="lateral-item lateral-sub" title={h.texto} aria-current={activa(h.href) ? "page" : undefined}>
                    <Icono nombre={h.icono} tam={16} />
                    <span className="lateral-texto">{h.texto}</span>
                  </Link>
                ))}
              </Fragment>
            ))
  );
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
        <span className="filo" aria-hidden="true" />
        <div className="lateral-cabeza">
          <Link href="/" className="lateral-marca" aria-label="CENTINELA Control del gasto de emergencia, ir a la portada">
            <Logo tam={30} />
            <span className="lateral-texto"><span className="marca">CENTINELA</span>{" "}<span className="lateral-lema">Control del gasto de emergencia</span></span>
          </Link>
          <button type="button" className="lateral-plegar" aria-label={plegado ? "Desplegar menú" : "Plegar menú"} aria-expanded={!plegado} onClick={plegar}>
            <Icono nombre="plegar" tam={16} />
          </button>
        </div>
        {/* En celular y tableta el menú se esconde tras un botón de hamburguesa y se despliega hacia abajo. */}
        <button type="button" ref={hamburguesa} className="lateral-hamburguesa" aria-expanded={menuAbierto} aria-controls="menu-movil"
          aria-label={menuAbierto ? "Cerrar el menú" : "Abrir el menú"} onClick={() => setMenuAbierto((v) => !v)}>
          <Icono nombre={menuAbierto ? "cerrar" : "menu"} tam={22} />
        </button>
        <div id="menu-movil" className="lateral-menu" data-abierto={menuAbierto ? "" : undefined}
          onClick={(e) => { if ((e.target as HTMLElement).closest("a, button")) setMenuAbierto(false); }}>
        <nav className="lateral-nav lateral-emergencia" aria-label="La emergencia">
          <p className="lateral-grupo lateral-texto"><span className="pulso" aria-hidden="true" />Emergencia activa</p>
          {DE_LA_EMERGENCIA.map((x) => (
            <Link key={x.href} href={x.href} className="lateral-item" title={x.texto} aria-current={activa(x.href) ? "page" : undefined}>
              <Icono nombre={x.icono} /><span className="lateral-texto">{x.texto}</span>
            </Link>
          ))}
        </nav>
        {conMenu && tableros.length > 0 && (
          <nav className="lateral-nav" aria-label="Tableros">
            <p className="lateral-grupo lateral-texto">Tableros</p>
            {enlaces(tableros)}
          </nav>
        )}
        {conMenu && trabajo.length > 0 && (
          <nav className="lateral-nav" aria-label="Principal">
            <p className="lateral-grupo lateral-texto">Trabajo</p>
            {enlaces(trabajo)}
          </nav>
        )}
        </div>
      </aside>}
      <div className="cuerpo">
        <div className="barra">
          <div className="barra-izq">
            {!completa && <DistintivoEmergencia claro />}
            <span className="tope-dato">Corte <span className="mono">{CORTE_DEMO}</span></span>
            {completa && <DondeSeGuarda corrida={listo ? corrida : null} />}
          </div>
          {completa
            ? <span className="usuario-rol">{ruta === "/publico" ? "Portal ciudadano · sin registro" : "Demostración · datos ficticios"}</span>
            : <div className="barra-der"><MenuDemo dato={<DondeSeGuarda corrida={listo ? corrida : null} />} conUsuario={conUsuario} conTableros={conMenu && tableros.length > 0} alSalir={() => { entrarComo(null); router.push("/entrar"); }} /><SelectorRol /></div>}
        </div>
        {aviso && <div className="aviso aviso-tope" role="status">{aviso}</div>}
        {children}
        <PiePlataforma />
      </div>
    </div>
  );
}

/** Pie de toda la plataforma: la marca, los accesos que sirven a cualquiera y la nota sobre los datos. */
export function PiePlataforma() {
  return (
    <footer className="pie">
      <div className="pie-fila">
        <div className="pie-marca">
          <Logo tam={22} />
          <span><strong>CENTINELA</strong> · revisa cada peso del fondo de la emergencia antes de pagarlo.</span>
        </div>
        <nav className="pie-nav" aria-label="Pie de página">
          <Link href="/">Portada</Link>
          <Link href="/simulacion">Simulación del sismo</Link>
          <Link href="/mapa">Mapa</Link>
          <Link href="/publico">Tablero público</Link>
          <Link href="/entrar">Entrar con un rol</Link>
          <a href="https://github.com/Alpacorp/centinela" rel="noopener noreferrer">Código abierto</a>
        </nav>
      </div>
      <p className="pie-nota">
        Hackathon GovTech 2026 · Reto 03 Reconstrucción. Cifras en pesos colombianos (COP). Datos de demostración, ficticios:
        las empresas y sus NIT no existen. Una alerta pide revisar, no es una acusación.
      </p>
    </footer>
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
  // La sección de la ruta, y su sección padre si es una subsección del menú («Proveedores › Asignaciones»).
  const todas = [...nav, ...OTRAS];
  const seccion = todas.find((e) => e.href === base);
  const padre = seccion ? undefined : todas.find((e) => e.hijos?.some((h) => h.href === base));
  const cadena = seccion ? [seccion] : padre ? [padre, padre.hijos!.find((h) => h.href === base)!] : [];
  for (const e of cadena) if (e.href !== inicio) migas.push({ href: e.href, texto: e.texto });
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
            <GuiaVista />
            {children}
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
