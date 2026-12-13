import { Suspense } from "react";
import { semilla } from "@/lib/demo/datos";
import Ficha from "./ficha";

export function generateStaticParams() {
  return semilla.proveedores.map((p) => ({ id: p.id }));
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <Ficha />
    </Suspense>
  );
}
