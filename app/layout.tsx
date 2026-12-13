import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import { ProveedorDemo } from "@/lib/demo/estado";
import "./globals.css";

const plexSans = IBM_Plex_Sans({ variable: "--font-plex-sans", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const plexMono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: ["400", "600"] });

export const metadata: Metadata = {
  title: "Centinela · revisa cada peso antes de pagarlo",
  description: "Revisa el gasto del fondo de una emergencia antes de pagarlo: proveedor, tope del rubro y factura.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-CO" className={`${plexSans.variable} ${plexMono.variable}`}>
      <body>
        <ProveedorDemo>{children}</ProveedorDemo>
      </body>
    </html>
  );
}
