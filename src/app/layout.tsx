import type { Metadata, Viewport } from "next";
import { Spline_Sans, Inter, Public_Sans, Manrope, Nunito } from "next/font/google";
import "./globals.css";

const splineSans = Spline_Sans({
  variable: "--font-spline-sans",
  subsets: ["latin"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const publicSans = Public_Sans({
  variable: "--font-public-sans",
  subsets: ["latin"],
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
});

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Lince - Não é ciúme. É instinto.",
  description: "App detector de traição, gaslighting e validação de álibis.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#7c3aed",
};

import { SafeModeProvider } from "@/context/SafeModeContext";
import CalculatorOverlay from "@/components/SafeMode/CalculatorOverlay";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap" />
        <link href="https://fonts.googleapis.com/icon?family=Material+Icons+Round" rel="stylesheet" />
      </head>
      <body
        className={`${splineSans.variable} ${inter.variable} ${publicSans.variable} ${manrope.variable} ${nunito.variable} antialiased`}
      >
        <SafeModeProvider>
          <ServiceWorkerRegister />
          <CalculatorOverlay />
          {children}
        </SafeModeProvider>
      </body>
    </html>
  );
}
