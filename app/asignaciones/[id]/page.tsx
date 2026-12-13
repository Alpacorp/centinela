import { Suspense } from "react";
import { semilla } from "@/lib/demo/datos";
import Detalle from "./detalle";

export function generateStaticParams() {
  return semilla.asignaciones.map((a) => ({ id: a.id }));
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <Detalle />
    </Suspense>
  );
}
