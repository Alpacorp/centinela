"use client";
// Ingreso por rol: usuarios de demostración, sin contraseña. Cada uno abre en lo que tiene pendiente hoy.
import { Armazon, Cop } from "@/components/ui";
import { EntradasPorRol } from "@/components/entradas";
import { useDemo } from "@/lib/demo/estado";
import { presupuestoVigente } from "@/lib/reglas";
import { GuiaVista } from "@/components/guia";

export default function Entrar() {
  const { reiniciar, datos } = useDemo();
  return (
    <Armazon>
      <main className="contenido pila" id="contenido" style={{ maxWidth: 1120 }}>
        <div className="cabeza">
          <div>
            <h1>Entra con un rol</h1>
            <div className="sec cabeza-sub">Sin contraseña: son usuarios de demostración. Cada uno abre en lo que tiene pendiente hoy.</div>
          </div>
        </div>
        <GuiaVista />
        <EntradasPorRol conPendientes />
        <section className="panel pila" style={{ gap: 10 }}>
          <div className="panel-cabeza">
            <h2 style={{ margin: 0 }}>Datos de la demo</h2>
            <p className="sec" style={{ margin: 0 }}>Proveedores, NIT, facturas y cifras son ficticios: un fondo de <Cop v={presupuestoVigente(datos.movimientos)} /> y <span className="mono">{datos.facturas.length}</span> facturas. Tus decisiones se guardan en una corrida propia.</p>
          </div>
          <div><button className="btn btn-sec" onClick={() => reiniciar()}>Reiniciar la demo</button></div>
        </section>
      </main>
    </Armazon>
  );
}
