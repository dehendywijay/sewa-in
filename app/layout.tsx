import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sewa-in | Sewa Barang untuk Kebutuhanmu",
  description: "Temukan barang sewaan mulai dari konsol game, gadget, kamera, hingga kendaraan di Sewa-in.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
