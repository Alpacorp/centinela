"use client";
import Image from "next/image";
import Link from "next/link";
import { useDemo } from "@/lib/demo/estado";
import { useEntrar } from "@/components/entradas";
import { Cop, Millones, Sem } from "@/components/ui";
import { Icono, Logo } from "@/components/iconos";
import { DistintivoEmergencia, PiePlataforma } from "@/components/armazon";
import { GuiaVista } from "@/components/guia";
import { nombreProveedor, parametros } from "@/lib/demo/datos";
import { cifras, esPagada } from "@/lib/demo/resumen";

// Quién convoca el reto y qué registros contrasta Centinela. Los logos son de sus dueños y solo van los del evento;
// las fuentes del Estado van con su nombre, porque se consultan y no avalan la herramienta.
const EVENTO: { papel: string; nombre: string; url: string; logo?: { src: string; ancho: number; alto: number } }[] = [
  { papel: "Evento", nombre: "GovTech Summit, por Colombiatech", url: "https://hack.usecroma.com/", logo: { src: "/aliados/govtech-summit.png", ancho: 960, alto: 142 } },
  { papel: "Entidad del reto", nombre: "PNUD · SIGOB", url: "https://www.undp.org/es/colombia" },
  { papel: "Sponsor del reto", nombre: "ClickHouse", url: "https://clickhouse.com/", logo: { src: "/aliados/clickhouse.png", ancho: 474, alto: 89 } },
  { papel: "Datos del Estado", nombre: "Croma", url: "https://usecroma.com/", logo: { src: "/aliados/croma.svg", ancho: 1786, alto: 318 } },
  { papel: "Lugar", nombre: "Universidad del Rosario", url: "https://urosario.edu.co/", logo: { src: "/aliados/universidad-del-rosario.svg", ancho: 169, alto: 55 } },
];
const FUENTES: { sigla: string; que: string; quien: string; url: string }[] = [
  { sigla: "DIAN", que: "Factura electrónica y sus eventos", quien: "Dirección de Impuestos y Aduanas Nacionales", url: "https://www.dian.gov.co/" },
  { sigla: "RUES", que: "Matrícula, renovación e ingresos", quien: "Cámaras de comercio", url: "https://www.rues.org.co/" },
  { sigla: "SECOP", que: "Contratos y sanciones", quien: "Colombia Compra Eficiente", url: "https://www.colombiacompra.gov.co/secop" },
  { sigla: "Procuraduría", que: "Antecedentes disciplinarios", quien: "Procuraduría General de la Nación", url: "https://www.procuraduria.gov.co/" },
  { sigla: "SIGEP", que: "Servidores públicos", quien: "Función Pública", url: "https://www.funcionpublica.gov.co/sigep2" },
];

const fechaLarga = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export default function Portada() {
  const { datos } = useDemo();
  const entrar = useEntrar();
  const retenidas = datos.facturas.filter((f) => f.flujo.estado === "Retenida");
  const retenido = retenidas.reduce((s, f) => s + f.evaluacion.valor, 0);

  // El caso: la primera factura retenida por repetida, y la que ya estaba cargada.
  const caso = retenidas.find((f) => f.evaluacion.alertas.repetida);
  const previas = caso ? datos.facturas.slice(0, datos.facturas.findIndex((x) => x.id === caso.id)) : [];
  const original = caso && previas.find((p) => p.cufe === caso.cufe || (p.nit === caso.nit && (p.numero === caso.numero || (p.evaluacion.valor === caso.evaluacion.valor && p.fecha === caso.fecha))));
  // Cifras vivas para explicar el recorrido de un peso.
  const c = cifras(datos);
  const cuenta = (sem: string) => datos.facturas.filter((f) => f.evaluacion.semaforo === sem).length;
  const enRevision = datos.facturas.filter((f) => f.flujo.estado === "En revisión").length;
  const etapas: { icono: string; titulo: string; que: string; fuentes: string[]; cifra: string; detalle: string }[] = [
    { icono: "proveedores", titulo: "Proveedor", que: "Antes de comprometer un peso se valida a quién se le va a comprar.", fuentes: ["RUES", "SECOP", "Procuraduría", "SIGEP"],
      cifra: String(datos.proveedores.length), detalle: `validados · ${datos.proveedores.filter((p) => p.semaforo === "Rojo").length} con riesgo alto` },
    { icono: "asignaciones", titulo: "Asignación", que: "Cada compromiso debe caber en el tope del rubro, en el límite del proveedor y en una fuente con saldo.", fuentes: ["Tope del rubro", "Reporte 054"],
      cifra: String(datos.asignaciones.length), detalle: `revisadas · ${datos.asignaciones.filter((a) => a.decisionActual === "Bloqueada").length} bloqueadas` },
    { icono: "dian", titulo: "Factura", que: "Se contrasta con la DIAN, con el precio de referencia y con lo ya cargado, para detectar repetidas y compras partidas.", fuentes: ["DIAN", "Precios de referencia"],
      cifra: String(datos.facturas.length), detalle: `contrastadas · ${retenidas.length} retenidas` },
    { icono: "entregas", titulo: "Entrega", que: "Un revisor confirma en terreno cuánto llegó. Si llegó menos, la factura no pasa sola.", fuentes: ["Acta en terreno"],
      cifra: String(datos.facturas.filter((f) => f.recibido).length), detalle: "con constancia de entrega" },
    { icono: "firma", titulo: "Decisión", que: "Lo verde pasa solo. Lo ámbar lo revisa control interno. Lo rojo se retiene hasta tener dos firmas distintas.", fuentes: ["Control interno", "Pagos"],
      cifra: String(retenidas.length + enRevision), detalle: "esperan una decisión" },
    { icono: "publico", titulo: "Pago y tablero", que: "Solo se paga lo que pasó. Cada decisión cambia el tablero que ve la ciudadanía.", fuentes: ["Tablero público"],
      cifra: String(datos.facturas.filter((f) => f.flujo.estado === "Para pago" && !esPagada(f)).length), detalle: `listas para pago · ${datos.facturas.filter(esPagada).length} pagadas` },
  ];
  const niveles: { tono: "verde" | "ambar" | "rojo"; palabra: string; rango: string; pasa: string; n: number }[] = [
    { tono: "verde", palabra: "Sin alertas", rango: "puntaje 0", pasa: "Ninguna regla se disparó. Pasa sola a pago.", n: cuenta("Verde") },
    { tono: "ambar", palabra: "Por revisar", rango: `puntaje de 1 a ${parametros.puntaje_rojo - 1}`, pasa: "Queda En revisión: control interno la aprueba con nota, pide soporte o la rechaza.", n: cuenta("Ámbar") },
    { tono: "rojo", palabra: "Riesgo alto", rango: `puntaje de ${parametros.puntaje_rojo} o más`, pasa: "Queda Retenida: solo se libera con dos firmas de personas distintas, y nunca de quien la cargó.", n: cuenta("Rojo") },
  ];

  const como = !caso || !original ? "" : original.cufe === caso.cufe ? "con el mismo CUFE" : original.numero === caso.numero ? "con el mismo NIT y número" : "con el mismo NIT, valor y fecha";

  return (
    <div className="landing">
      <a className="saltar" href="#contenido">Saltar al contenido</a>
      <GuiaVista />
      <header className="heroe">
        <Image className="heroe-foto" src="/portada/paisaje-cafetero.webp" alt="" fill priority sizes="100vw" />
        <span className="heroe-velo" aria-hidden="true" />
        <div className="heroe-reja" aria-hidden="true">
          <span className="reja-v reja-v1" /><span className="reja-v reja-v2" /><span className="reja-h" />
          <span className="reja-cruz reja-c1" /><span className="reja-cruz reja-c2" />
        </div>
        <nav className="heroe-nav" aria-label="Portada">
          <Link href="/" className="heroe-marca" aria-label="Centinela, inicio"><Logo tam={28} /><span className="marca">CENTINELA</span></Link>
          <span className="heroe-enlaces">
            <DistintivoEmergencia />
            <Link href="/simulacion">Simulación</Link>
            <Link href="/publico">Tablero público</Link>
            <Link href="/activar" className="heroe-entrar">Entrar con un rol</Link>
          </span>
        </nav>
        <p className="heroe-dato heroe-dato-1">Fondo de la emergencia<br />Sismo del {fechaLarga(parametros.fecha_emergencia)}</p>
        <p className="heroe-dato heroe-dato-2">Proveedor, tope y factura<br />revisados antes del pago</p>
        <span className="heroe-anio mono">2026</span>
        <p className="heroe-bajada">Cada factura se contrasta con la DIAN, el RUES y SECOP. Lo que no cuadra se retiene hasta que dos personas lo firmen.</p>
        <h1 className="heroe-titulo">Cada peso<br />tiene un<br />propósito</h1>
        <div className="heroe-acciones">
          <Link className="btn btn-grande heroe-btn" href="/simulacion"><Icono nombre="simulacion" />Ver la emergencia en 20 segundos</Link>
          <Link className="btn btn-grande heroe-btn-sec" href="/activar">Entrar con un rol</Link>
        </div>
      </header>

      <main className="portada" id="contenido">
        <section className="editorial" aria-labelledby="archivo">
          <p className="editorial-rotulo" id="archivo">Archivo del fondo</p>
          <div className="editorial-cuerpo">
            <p className="editorial-texto">
              Centinela valida al proveedor, controla el tope de cada rubro y contrasta cada factura con la DIAN, el RUES y SECOP.
              Lo que no cuadra se retiene hasta que dos personas distintas lo revisen y firmen. El motor propone; siempre decide una persona.
            </p>
            <dl className="editorial-cifras">
              <div><dt>Fondo disponible</dt><dd><Millones v={c.disponible} /></dd></div>
              <div><dt>Retenido antes de pagarse</dt><dd><Millones v={retenido} /></dd></div>
              <div><dt>Facturas revisadas</dt><dd><span className="mono">{datos.facturas.length}</span></dd></div>
            </dl>
          </div>
        </section>

        <section className="editorial" aria-labelledby="caso-titulo">
          <h2 className="editorial-titulo" id="caso-titulo">Control<br />eficiente<br />sobre los<br />recursos</h2>
          <div className="pila portada-muestra" aria-label="Un caso real de la demo">
            <p className="antetitulo">Un caso · la misma factura llegó dos veces</p>
            {caso && original ? (
              <>
                <div className="titular">
                  <span className="titular-cifra"><Cop v={caso.evaluacion.valor} /></span>
                  <span className="titular-frase">que no se pagaron dos veces</span>
                  <p className="titular-nota">
                    La factura <span className="mono">{caso.numero}</span> de {nombreProveedor(caso.proveedor)} llegó dos veces, {como}.
                    Centinela retuvo la segunda antes del pago.
                  </p>
                </div>
                <div className="panel panel-lista">
                  {[original, caso].map((f) => (
                    <div key={f.id} className={`caso ${f.id === caso.id ? "caso-retenida" : ""}`}>
                      <span className="ficha">{f.id}</span>
                      <span>
                        <strong>{f.numero} · {f.rubro}</strong>
                        <div className="sec celda-sub">{f.fecha} · {f.id === caso.id ? `ya estaba cargada como ${original.id}: revisar antes de pagar` : "sin alertas: pasó sola a pago"}</div>
                      </span>
                      <span className="caso-valor"><Cop v={f.evaluacion.valor} /></span>
                      <Sem palabra={f.flujo.estado} />
                    </div>
                  ))}
                  <button className="caso caso-enlace" onClick={() => entrar("ci-1", `/facturas/${caso.id}`)}>
                    <span>Abrir este expediente como control interno</span>
                    <Icono nombre="flecha" tam={16} />
                  </button>
                </div>
              </>
            ) : (
              <div className="titular">
                <span className="titular-cifra"><Millones v={retenido} /></span>
                <span className="titular-frase">retenidos antes de pagarse</span>
                <p className="titular-nota">En <span className="mono">{retenidas.length}</span> facturas que una regla marcó con riesgo alto. Ninguna se paga hasta que dos personas distintas las revisen y firmen.</p>
              </div>
            )}
          </div>
        </section>

        <section className="bloque" aria-labelledby="como-funciona">
          <div className="bloque-cabeza">
            <h2 id="como-funciona">El recorrido de un peso</h2>
            <p className="sec">Seis controles, en orden. Las cifras son las de esta demo y cambian con cada decisión.</p>
          </div>
          <div className="recorrido">
            <aside className="recorrido-semaforo" aria-labelledby="recorrido-semaforo">
              <h3 id="recorrido-semaforo">El semáforo de las facturas</h3>
              <p>Cada factura sale con un nivel de riesgo según las reglas que se disparan. Así quedaron las de esta demo:</p>
              {/* Un semáforo de verdad: la caja marina con sus tres luces, de arriba abajo rojo, ámbar y verde. Cada luz lleva su cifra y, al lado, su palabra: nada se entiende solo por el color. */}
              <ul className="semaforo-luces" aria-label="Cómo quedaron las facturas">
                {[...niveles].reverse().map((n) => (
                  <li key={n.palabra} className={`luz luz-${n.tono}`}>
                    <span className="luz-foco mono" aria-hidden="true">{n.n}</span>
                    <span className="luz-texto">
                      <span className="luz-cabeza"><span className={`sem sem-${n.tono}`}>{n.palabra}</span><strong><span className="mono">{n.n}</span> {n.tono === "verde" ? "pasaron solas" : n.tono === "ambar" ? "a revisión" : "retenidas"}</strong></span>
                      <span className="luz-que">{n.tono === "verde" ? "Ninguna regla se disparó: pasan solas a pago." : n.tono === "ambar" ? "Control interno las revisa antes de pagar: aprueba con nota, pide soporte o rechaza." : "Se retienen hasta tener dos firmas de personas distintas, nunca de quien las cargó."}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <div className="recorrido-total"><span className="mono">{datos.facturas.length}</span><span>facturas contrastadas · {retenidas.length} retenidas antes de pagarse</span></div>
            </aside>
            <ol className="recorrido-peso">
              {etapas.map((e, i) => (
                <li key={e.titulo} className="etapa">
                  <div className="etapa-cuerpo">
                    <div className="etapa-cabeza">
                      <span className="etapa-num mono">{i + 1}</span>
                      <h3>{e.titulo}</h3>
                    </div>
                    <p>{e.que}</p>
                    <div className="etapa-fuentes">{e.fuentes.map((x) => <span key={x} className="soporte">{x}</span>)}</div>
                    {i === etapas.length - 1 && <Link className="etapa-enlace" href="/publico">Ver el tablero público <Icono nombre="flecha" tam={14} /></Link>}
                  </div>
                  <div className="etapa-cifra"><span className="mono">{e.cifra}</span> <span>{e.detalle}</span></div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="bloque" aria-labelledby="semaforo">
          <div className="bloque-cabeza">
            <h2 id="semaforo">Qué pasa según el semáforo</h2>
            <p className="sec">Cada regla que se dispara suma puntos, con su dato y su fuente a la vista. El motor propone; siempre decide una persona.</p>
          </div>
          <div className="niveles">
            {niveles.map((n) => (
              <div key={n.palabra} className={`nivel nivel-${n.tono}`}>
                <div className="nivel-cabeza"><span className={`sem sem-${n.tono}`}>{n.palabra}</span><span className="sec mono">{n.rango}</span></div>
                <p>{n.pasa}</p>
                <div className="nivel-cifra"><span className="mono">{n.n}</span> de <span className="mono">{datos.facturas.length}</span> facturas</div>
                <div className="uso" aria-hidden="true"><span style={{ width: `${datos.facturas.length ? (n.n * 100) / datos.facturas.length : 0}%` }} /></div>
              </div>
            ))}
          </div>
        </section>

        <section className="aliados" aria-labelledby="aliados">
          <div className="aliados-fila">
            <div className="aliados-rotulo">
              <p className="antetitulo">GovTech Hackathon 2026</p>
              <h2 id="aliados">Hecho para el reto 03, Reconstrucción</h2>
              <p className="sec">Bogotá, 12 y 13 de diciembre de 2026. El reto pide revisar el gasto del fondo de una emergencia antes de pagarlo.</p>
            </div>
            <ul className="aliados-lista">
              {EVENTO.map((e) => (
                <li key={e.nombre}>
                  <a className="aliado" href={e.url} target="_blank" rel="noopener noreferrer" title={`Abrir el sitio de ${e.nombre} en otra pestaña`}>
                    <span className="aliado-marca">
                      {e.logo
                        ? <Image src={e.logo.src} alt={e.nombre} width={e.logo.ancho} height={e.logo.alto} unoptimized />
                        : <span className="aliado-nombre">{e.nombre}</span>}
                    </span>
                    <span className="aliado-papel">{e.papel}</span>
                    <span className="solo-lector"> (abre en otra pestaña)</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div className="aliados-fila">
            <div className="aliados-rotulo">
              <p className="antetitulo">Fuentes oficiales</p>
              <h2>Contra qué se contrasta cada peso</h2>
              <p className="sec">Registros públicos, consultados por medio de Croma. En la demo van simulados, salvo la verificación de un NIT real. Estas entidades no avalan la herramienta.</p>
            </div>
            <ul className="aliados-lista">
              {FUENTES.map((f) => (
                <li key={f.sigla}>
                  <a className="aliado aliado-fuente" href={f.url} target="_blank" rel="noopener noreferrer" title={`Abrir el sitio de ${f.quien} en otra pestaña`}>
                    <span className="aliado-nombre">{f.sigla}</span>
                    <span className="aliado-que">{f.que}</span>
                    <span className="aliado-papel">{f.quien}</span>
                    <span className="solo-lector"> (abre en otra pestaña)</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
      <PiePlataforma />
    </div>
  );
}
