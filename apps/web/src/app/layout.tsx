import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pulso. | Estrategia, Contenido y Crecimiento Real",
  description:
    "Estudio de marketing digital y portal de clientes para aprobar contenido y hacer crecer tu marca.",
  manifest: "/manifest.webmanifest",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className="h-full antialiased scroll-smooth"
      style={
        {
          "--font-sans":
            'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
          "--font-hand": '"Segoe Print", "Bradley Hand", "Caveat", cursive',
        } as React.CSSProperties
      }
    >
      <body className="min-h-full flex flex-col bg-[#F5F3EE] text-[#111111] font-sans">
        {children}
      </body>
    </html>
  );
}
