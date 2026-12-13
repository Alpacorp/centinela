"use client";
import Link from "next/link";
import { useDemo } from "@/lib/demo/estado";
import { EntradasPorRol, useEntrar } from "@/components/entradas";
import { Armazon, Cop, Millones, Sem } from "@/components/ui";
import { Icono } from "@/components/iconos";
import { nombreProveedor } from "@/lib/demo/datos";

export default function Portada() {
  const { reiniciar, datos } = useDemo();
  const entrar = useEntrar();
  const retenidas = datos.facturas.filter((f) => f.flujo.estado === "Retenida");
  const retenido = retenidas.reduce((s, f) => s + f.evaluacion.valor, 0);

  // El caso: la primera factura retenida por repetida, y la que ya estaba cargada.
  const caso = retenidas.find((f) => f.evaluacion.alertas.repetida);
  const previas = caso ? datos.facturas.slice(0, datos.facturas.findIndex((x) => x.id === caso.id)) : [];
  const original = caso && previas.find((p) => p.cufe === caso.cufe || (p.nit === caso.nit && (p.numero === caso.numero || (p.evaluacion.valor === caso.evaluacion.valor && p.fecha === caso.fecha))));
  const como = !caso || !original ? "" : original.cufe === caso.cufe ? "con el mismo CUFE" : original.numero === caso.numero ? "con el mismo NIT y número" : "con el mismo NIT, valor y fecha";

  return (
    <Armazon sinMenu>
      <main className="contenido portada" id="contenido">
        <div className="portada-rejilla">
          <section className="pila portada-entrada">
            <div>
              <p className="antetitulo">Hackathon GovTech · reto 03 Reconstrucción</p>
              <h1>Cada peso del fondo de la emergencia, revisado antes de pagarse</h1>
              <p className="portada-bajada">
                Centinela valida al proveedor, controla el tope de cada rubro y contrasta cada factura con la DIAN, el RUES y SECOP.
                Lo que no cuadra se retiene hasta que dos personas distintas lo revisen y firmen.
              </p>
            </div>
            <div className="fila" style={{ alignItems: "center", flexWrap: "wrap", gap: "8px 14px" }}>
              <Link className="btn btn-grande" href="/simulacion"><Icono nombre="simulacion" />Simular la emergencia</Link>
              <span className="sec">Once semanas del fondo en veinte segundos.</span>
            </div>
            <section className="panel">
              <div className="panel-cabeza">
                <h2>Entra con un rol</h2>
                <span className="sec panel-nota">sin contraseña: usuarios de demostración</span>
              </div>
              <EntradasPorRol />
            </section>
            <div className="fila" style={{ alignItems: "center", flexWrap: "wrap" }}>
              <button className="btn btn-sec" onClick={() => reiniciar()}>Reiniciar la demo</button>
              <span className="sec" style={{ fontSize: 13, flex: "1 1 260px" }}>Abre una corrida nueva con los datos de <Link href="/publico">la hoja</Link>: fondo de <Cop v={1_000_000_000} /> y <span className="mono">{datos.facturas.length}</span> facturas, todos ficticios.</span>
            </div>
          </section>

          <section className="pila portada-muestra" aria-label="Un caso de la demo">
            <p className="antetitulo">Un caso de la demo <span className="sec">/</span> carga → reglas → dos firmas</p>
            {caso && original ? (
              <>
                <div className="titular">
                  <span className="titular-cifra"><Cop v={caso.evaluacion.valor} /></span>
                  <span className="titular-frase">que no se pagaron dos veces</span>
                  <p className="titular-nota">
                    La factura <span className="mono">{caso.numero}</span> de {nombreProveedor(caso.proveedor)} llegó dos veces, {como}.
                    Centinela retuvo la segunda antes del pago. Es una de las <span className="mono">{retenidas.length}</span> retenidas hoy, por <Cop v={retenido} />.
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
                    <span>Abrir el expediente <span className="mono">{caso.id}</span> como control interno</span>
                    <Icono nombre="flecha" tam={16} />
                  </button>
                </div>
              </>
            ) : (
              <div className="titular">
                <span className="titular-cifra"><Millones v={retenido} /></span>
                <span className="titular-frase">retenidos antes de pagarse</span>
                <p className="titular-nota">En <span className="mono">{retenidas.length}</span> facturas que una regla marcó en rojo. Ninguna se paga hasta que dos personas distintas las revisen y firmen.</p>
              </div>
            )}
            <section className="panel">
              <div className="panel-cabeza"><h2>Cómo probarlo en dos minutos</h2></div>
              <ol className="pasos-num">
                <li><span>Entra como <strong>control interno</strong>: la bandeja trae primero lo rojo. Abre la factura F35 (entrega parcial).</span></li>
                <li><span>Mira el porqué: cada regla con su dato y su fuente. Pide la nota crédito o usa la vía urgente.</span></li>
                <li><span>Entra como <strong>coordinadora</strong> y crea una asignación: verás en vivo si cabe en el tope y quién la paga.</span></li>
                <li><span>Abre el <strong>tablero público</strong>: el cuadre por rubro cambia con cada decisión.</span></li>
              </ol>
            </section>
          </section>
        </div>
      </main>
    </Armazon>
  );
}
