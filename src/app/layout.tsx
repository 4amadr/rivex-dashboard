import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Rivex Dashboard — Operadoras, Discadores & Pipelines",
  description:
    "Painel analítico conectado ao Supabase para monitoramento de operadoras (Venditore), discadores e execução diária das pipelines Rivex.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen bg-slate-950 text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}
