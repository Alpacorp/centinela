"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { INICIO_ROL, USUARIOS, useDemo } from "@/lib/demo/estado";
import { Cop, Millones, Sem } from "@/components/ui";
import { HOY_DEMO, nombreProveedor } from "@/lib/demo/datos";

const ENTRADAS: { id: string; texto: string; que: string }[] = [
  { id: "coord-1", texto: "Entrar como coordinadora", que: "Topes por rubro, fuentes y asignaciones" },
  { id: "contratista-P06", texto: "Entrar como contratista", que: "Cargar factura y ver en qué va" },
  { id: "revisor-1", texto: "Entrar como revisor", que: "Confirmar la entrega en terreno" },
  { id: "ci-1", texto: "Entrar como control interno", que: "Bandeja de alertas y vía urgente" },
  { id: "pagos-1", texto: "Entrar como pagos", que: "Pagar lo que pasó y segunda firma" },
];

export default function Portada() {
  const { entrarComo, reiniciar, datos } = useDemo();
  const router = useRouter();
  const entrar = (id: string, destino?: string) => {
    entrarComo(id);
    router.push(destino ?? INICIO_ROL[USUARIOS.find((u) => u.id === id)!.rol]);
  };
  const retenidas = datos.facturas.filter((f) => f.flujo.estado === "Retenida");
  const retenido = retenidas.reduce((s, f) => s + f.evaluacion.valor, 0);

  // El caso: la primera factura retenida por repetida, y la que ya estaba cargada.
  const caso = retenidas.find((f) => f.evaluacion.alertas.repetida);
  const previas = caso ? datos.facturas.slice(0, datos.facturas.findIndex((x) => x.id === caso.id)) : [];
  const original = caso && previas.find((p) => p.cufe === caso.cufe || (p.nit === caso.nit && (p.numero === caso.numero || (p.evaluacion.valor === caso.evaluacion.valor && p.fecha === caso.fecha))));
  const como = !caso || !original ? "" : original.cufe === caso.cufe ? "con el mismo CUFE" : original.numero === caso.numero ? "con el mismo NIT y número" : "con el mismo NIT, valor y fecha";

  return (
    <main className="contenedor pila" style={{ maxWidth: 1080, paddingTop: 28 }}>
      <header className="cabezote">
        <span className="marca" style={{ fontSize: 20 }}>CENTINELA</span>
        <span className="folio" style={{ margin: 0 }}>Libro de control del fondo · sismo del Eje Cafetero · corte {HOY_DEMO}</span>
      </header>
      <p style={{ margin: 0, fontSize: 16, maxWidth: 760 }}>
        Revisa cada peso del fondo de una emergencia antes de que se pague: valida al proveedor, controla el tope de cada rubro
        y contrasta cada factura con la DIAN, el RUES y SECOP.
      </p>

      {caso && original ? (
        <section>
          <div className="titular">
            <span className="titular-cifra"><Cop v={caso.evaluacion.valor} /></span>
            <span className="titular-frase">que no se pagaron dos veces</span>
            <p className="titular-nota">
              La factura <span className="mono">{caso.numero}</span> de {nombreProveedor(caso.proveedor)} llegó dos veces, {como}.
              Centinela retuvo la segunda antes del pago y la dejó en la bandeja de control interno.
              Es una de las <span className="mono">{retenidas.length}</span> facturas retenidas hoy, por <Cop v={retenido} />.
            </p>
          </div>
          <table className="tabla tabla-alta" style={{ marginTop: 14 }}>
            <thead><tr><th>Factura</th><th>Número</th><th>Fecha</th><th>Rubro</th><th className="num">Valor</th><th>Estado</th><th>Por qué</th></tr></thead>
            <tbody>
              {[original, caso].map((f) => (
                <tr key={f.id}>
                  <td className="mono">{f.id}</td><td className="mono">{f.numero}</td><td className="mono">{f.fecha}</td><td>{f.rubro}</td>
                  <td className="num"><Cop v={f.evaluacion.valor} /></td>
                  <td><Sem palabra={f.flujo.estado} /></td>
                  <td className="sec">{f.id === caso.id ? `Ya estaba cargada como ${original.id}: revisar antes de pagar` : "Sin alertas: pasó sola a pago"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p style={{ margin: "10px 0 0" }}>
            <button className="enlace accion" onClick={() => entrar("ci-1", `/facturas/${caso.id}`)}>Abrir el expediente {caso.id} como control interno ›</button>
          </p>
        </section>
      ) : (
        <section className="titular">
          <span className="titular-cifra"><Millones v={retenido} /></span>
          <span className="titular-frase">retenidos antes de pagarse</span>
          <p className="titular-nota">En <span className="mono">{retenidas.length}</span> facturas que una regla marcó en rojo. Ninguna se paga hasta que dos personas distintas las revisen y firmen.</p>
        </section>
      )}

      <div className="columnas">
        <section className="panel" style={{ flex: "3 1 440px" }}>
          <h2>Entra con un rol</h2>
          <div>
            {ENTRADAS.map((e, i) => (
              <button key={e.id} className="entrada" onClick={() => entrar(e.id)}>
                <span className="mono sec">{String(i + 1).padStart(2, "0")}</span>
                <strong>{e.texto}</strong>
                <span className="sec">{e.que}</span>
                <span aria-hidden="true">›</span>
              </button>
            ))}
            <button className="entrada" onClick={() => entrar("publico")}>
              <span className="mono sec">{String(ENTRADAS.length + 1).padStart(2, "0")}</span>
              <strong>Ver tablero público</strong>
              <span className="sec">Las mismas cifras, sin datos personales y sin entrar</span>
              <span aria-hidden="true">›</span>
            </button>
          </div>
          <p className="fuente">Sin contraseña: son usuarios de demostración. Un clic y estás adentro.</p>
        </section>

        <section className="panel" style={{ flex: "2 1 320px" }}>
          <h2>Cómo probarlo en dos minutos</h2>
          <ol className="pasos-num">
            <li><span>Entra como <strong>control interno</strong>: la bandeja trae primero lo rojo. Abre la factura F35 (entrega parcial).</span></li>
            <li><span>Mira el porqué: cada regla con su dato y su fuente. Pide la nota crédito o usa la vía urgente.</span></li>
            <li><span>Entra como <strong>coordinadora</strong> y crea una asignación: verás en vivo si cabe en el tope y quién la paga.</span></li>
            <li><span>Abre el <strong>tablero público</strong>: el cuadre por rubro cambia con cada decisión.</span></li>
          </ol>
        </section>
      </div>

      <div className="fila" style={{ alignItems: "center" }}>
        <button className="btn btn-sec" onClick={() => reiniciar()}>Reiniciar la demo</button>
        <span className="sec" style={{ fontSize: 13 }}>Abre una corrida nueva con los datos de <Link href="/publico">la hoja</Link>. Datos de demostración, ficticios: fondo de <Cop v={1_000_000_000} /> y <span className="mono">{datos.facturas.length}</span> facturas.</span>
      </div>
    </main>
  );
}
