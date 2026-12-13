"use client";
// Entradas por rol, como índice numerado. La usan la portada y el final de la simulación.
import { useRouter } from "next/navigation";
import { INICIO_ROL, USUARIOS, useDemo } from "@/lib/demo/estado";
import { cuantosPendientes } from "@/lib/demo/resumen";
import { Icono } from "./iconos";

const ENTRADAS: { id: string; texto: string; que: string }[] = [
  { id: "coord-1", texto: "Entrar como coordinadora", que: "Topes por rubro, fuentes y asignaciones" },
  { id: "contratista-P06", texto: "Entrar como contratista", que: "Cargar factura y ver en qué va" },
  { id: "revisor-1", texto: "Entrar como revisor", que: "Confirmar la entrega en terreno" },
  { id: "ci-1", texto: "Entrar como control interno", que: "Bandeja de alertas y vía urgente" },
  { id: "pagos-1", texto: "Entrar como pagos", que: "Pagar lo que pasó y segunda firma" },
  { id: "publico", texto: "Ver tablero público", que: "Las mismas cifras, sin datos personales y sin entrar" },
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
    <div>
      {ENTRADAS.map((e, i) => {
        const u = USUARIOS.find((x) => x.id === e.id);
        const n = conPendientes && listo && u ? cuantosPendientes(u.rol, datos, guardado, u.id) : null;
        return (
          <button key={e.id} className="entrada" onClick={() => entrar(e.id)}>
            <span className="mono sec">{String(i + 1).padStart(2, "0")}</span>
            <strong>{e.texto}</strong>
            <span className="sec">{e.que}{n !== null && <> · <span className="mono" style={{ color: "var(--tinta)" }}>{n}</span> pendientes hoy</>}</span>
            <Icono nombre="flecha" tam={16} />
          </button>
        );
      })}
    </div>
  );
}
