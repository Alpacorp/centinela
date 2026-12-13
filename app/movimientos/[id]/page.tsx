import { Suspense } from "react";
import { semilla } from "@/lib/demo/datos";
import Detalle from "./detalle";

export function generateStaticParams() {
  return semilla.movimientos.map((x) => ({ id: x.id }));
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <Detalle />
    </Suspense>
  );
}
