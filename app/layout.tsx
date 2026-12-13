import type { Metadata } from "next";
import { Archivo, Spline_Sans_Mono } from "next/font/google";
import { ProveedorDemo } from "@/lib/demo/estado";
import "./globals.css";

// Archivo para todo el texto: condensada y pesada en titulares, de ancho normal en el cuerpo.
// Spline Sans Mono para cifras, NIT, CUFE y códigos: cero limpio, sin barra, para que los montos no se ensucien.
const texto = Archivo({ variable: "--font-texto", subsets: ["latin"], axes: ["wdth"] });
const cifras = Spline_Sans_Mono({ variable: "--font-cifras", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Centinela · revisa cada peso antes de pagarlo",
  description: "Revisa el gasto del fondo de una emergencia antes de pagarlo: proveedor, tope del rubro y factura.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-CO" className={`${texto.variable} ${cifras.variable}`}>
      <body>
        <ProveedorDemo>{children}</ProveedorDemo>
      </body>
    </html>
  );
}
