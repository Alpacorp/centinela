import type { Metadata } from "next";

// Título de la pestaña: cada pantalla dice cuál es (WCAG 2.4.2).
export const metadata: Metadata = { title: "Pendientes de control interno" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
