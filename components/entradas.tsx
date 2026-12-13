"use client";
// Entradas por rol, como tarjetas. Las usan la portada y el final de la simulación.
import { useRouter } from "next/navigation";
import { INICIO_ROL, USUARIOS, useDemo } from "@/lib/demo/estado";
import { cuantosPendientes } from "@/lib/demo/resumen";
import { Icono } from "./iconos";

const ENTRADAS: { id: string; rol: string; que: string; icono: string }[] = [
  { id: "coord-1", rol: "Coordinadora", que: "Reparte el fondo: topes por rubro, fuentes y asignaciones a proveedores.", icono: "asignaciones" },
  { id: "contratista-P06", rol: "Contratista", que: "Carga sus facturas y ve en tiempo real su estado, sus pagos y las novedades.", icono: "facturas" },
  { id: "revisor-1", rol: "Revisor en terreno", que: "Confirma desde el celular cuánto llegó de verdad.", icono: "entregas" },
  { id: "ci-1", rol: "Control interno", que: "Decide sobre cada alerta: aprobar, pedir soporte, rechazar o vía urgente.", icono: "control" },
  { id: "pagos-1", rol: "Pagos", que: "Pone la segunda firma y registra el pago de lo que pasó.", icono: "pago" },
  { id: "publico", rol: "Ciudadanía", que: "Ve las mismas cifras del gobierno, sin registro y sin datos personales.", icono: "publico" },
];

export function useEntrar() {
  const { entrarComo } = useDemo();
  const router = useRouter();
  return (id: string, destino?: string) => {
    entrarComo(id);
    router.push(destino ?? INICIO_ROL[USUARIOS.find((u) => u.id === id)!.rol]);
  };
}

export function EntradasPorRol({ conPendientes = false }: { conPendientes?: boolean }) {
  const { datos, guardado, listo } = useDemo();
  const entrar = useEntrar();
  return (
    <div className="entradas">
      {ENTRADAS.map((e) => {
        const u = USUARIOS.find((x) => x.id === e.id);
        const n = conPendientes && listo && u ? cuantosPendientes(u.rol, datos, guardado, u.id) : null;
        return (
          <button key={e.id} className="entrada" onClick={() => entrar(e.id)}>
            <span className="entrada-icono"><Icono nombre={e.icono} tam={20} /></span>
            <span className="entrada-texto">
              <strong>{e.rol}</strong>
              <span className="sec">{e.que}</span>
              {n !== null && n > 0 && <span className="entrada-pendientes"><span className="mono">{n}</span> pendientes hoy</span>}
            </span>
            <span className="entrada-ir">{e.id === "publico" ? "Ver tablero" : "Entrar"}<Icono nombre="flecha" tam={14} /></span>
          </button>
        );
      })}
    </div>
  );
}
