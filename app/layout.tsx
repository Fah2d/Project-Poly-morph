import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import Header from "@/components/Header";
import LevelUpToaster from "@/components/LevelUpToaster";
import "./globals.css";

const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "LevelRead",
  description: "Read, quiz, explain, level up. A daily learning game.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${nunito.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Header />
        <LevelUpToaster />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
