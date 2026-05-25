import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "KantinNow — Pesan Makanan Kampus Tanpa Antri",
  description:
    "KantinNow adalah aplikasi pemesanan makanan kampus. Pesan dari kantin favoritmu, bayar online, dan ambil tanpa antri.",
  keywords: ["kantin", "kampus", "pesan makanan", "mahasiswa", "KantinNow"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${inter.variable} h-full`}>
      <body className="min-h-full flex flex-col font-[var(--font-inter),sans-serif] text-black-87 tracking-[-0.01em] bg-sb-canvas">
        {children}
      </body>
    </html>
  );
}
