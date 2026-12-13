import type { Metadata } from "next";
import { Montserrat, Spline_Sans_Mono } from "next/font/google";
import { ProveedorDemo } from "@/lib/demo/estado";
import "./globals.css";

// Montserrat para todo el texto: seminegra en titulares, normal en el cuerpo. No tiene eje de ancho: los titulares se ajustan por tamaño y espaciado.
// Spline Sans Mono para cifras, NIT, CUFE y códigos: cero limpio, sin barra, para que los montos no se ensucien.
const texto = Montserrat({ variable: "--font-texto", subsets: ["latin"] });
const cifras = Spline_Sans_Mono({ variable: "--font-cifras", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Centinela · revisa cada peso antes de pagarlo", template: "%s · Centinela" },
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
