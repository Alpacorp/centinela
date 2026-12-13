import { Suspense } from "react";
import { semilla } from "@/lib/demo/datos";
import Detalle from "./detalle";

export function generateStaticParams() {
  return semilla.facturas.map((f) => ({ id: f.id }));
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <Detalle />
    </Suspense>
  );
}
