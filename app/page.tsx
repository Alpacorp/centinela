"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { INICIO_ROL, USUARIOS, useDemo } from "@/lib/demo/estado";
import { Cop } from "@/components/ui";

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
  const entrar = (id: string) => {
    entrarComo(id);
    router.push(INICIO_ROL[USUARIOS.find((u) => u.id === id)!.rol]);
  };
  const retenidas = datos.facturas.filter((f) => f.flujo.estado === "Retenida");
  return (
    <main className="contenedor pila" style={{ maxWidth: 980, paddingTop: 48 }}>
      <div>
        <div className="marca" style={{ fontSize: 13 }}>CENTINELA</div>
        <h1 style={{ fontSize: 30, marginTop: 6, maxWidth: 760 }}>
          Revisa cada peso del fondo de una emergencia antes de que se pague.
        </h1>
        <p className="sec" style={{ maxWidth: 720, marginTop: 8 }}>
          Valida al proveedor, controla el tope de cada rubro y revisa cada factura contra la DIAN, el RUES y SECOP.
          Demo con el sismo del Eje Cafetero (datos ficticios): fondo de <Cop v={1_000_000_000} />, 35 facturas,
          hoy hay <span className="mono">{retenidas.length}</span> retenidas por <Cop v={retenidas.reduce((s, f) => s + f.evaluacion.valor, 0)} />.
        </p>
      </div>

      <section className="panel">
        <h2>Entra con un rol</h2>
        <table className="tabla" style={{ border: 0 }}>
          <tbody>
            {ENTRADAS.map((e) => (
              <tr key={e.id}>
                <td style={{ width: 300 }}>
                  <button className="btn" onClick={() => entrar(e.id)} style={{ width: "100%", justifyContent: "center" }}>{e.texto}</button>
                </td>
                <td className="sec" style={{ verticalAlign: "middle" }}>{e.que}</td>
              </tr>
            ))}
            <tr>
              <td><button className="btn btn-sec" onClick={() => entrar("publico")} style={{ width: "100%", justifyContent: "center" }}>Ver tablero público</button></td>
              <td className="sec" style={{ verticalAlign: "middle" }}>Las mismas cifras, sin datos personales y sin entrar</td>
            </tr>
          </tbody>
        </table>
        <p className="sec" style={{ fontSize: 12, marginTop: 8 }}>Sin contraseña: son usuarios de demostración.</p>
      </section>

      <section className="panel">
        <h2>Cómo probarlo en dos minutos</h2>
        <ol style={{ margin: 0, paddingLeft: 20 }}>
          <li>Entra como <strong>control interno</strong>: la bandeja trae primero lo rojo. Abre la factura F35 (entrega parcial).</li>
          <li>Mira el porqué: cada regla con su dato y su fuente. Pide la nota crédito o usa la vía urgente.</li>
          <li>Entra como <strong>coordinadora</strong> y crea una asignación: verás en vivo si cabe en el tope y quién la paga.</li>
          <li>Abre el <strong>tablero público</strong>: el cuadre por rubro cambia con cada decisión.</li>
        </ol>
      </section>

      <div className="fila" style={{ alignItems: "center" }}>
        <button className="btn btn-sec" onClick={() => reiniciar()}>Reiniciar la demo</button>
        <span className="sec" style={{ fontSize: 13 }}>Borra las decisiones tomadas y vuelve a la semilla de <Link href="/publico">la hoja</Link>.</span>
      </div>
    </main>
  );
}
