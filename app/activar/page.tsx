import Link from "next/link";
import { Icono } from "@/components/iconos";

// Antes de entrar con un rol: una sola acción en el centro, activar la simulación del sismo (docs/06, «Activar la
// simulación»). Al terminar, la simulación lleva a la navegación por roles. Sin menú ni migas, a pedido del equipo.
export default function Activar() {
  return (
    <main className="activar" id="contenido">
      <h1 className="solo-lector">Activar la simulación del sismo</h1>
      <Link className="btn btn-grande activar-btn" href="/simulacion">
        <Icono nombre="simulacion" tam={22} />Activar la simulación del sismo
      </Link>
    </main>
  );
}
