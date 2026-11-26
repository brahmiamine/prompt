import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";

const sans = Geist({ subsets: ["latin"], variable: "--font-sans" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: { default: "Prompts", template: "%s · Prompts" },
  description: "Bibliothèque de prompts pour agents IA",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Le choix est lu côté serveur : pas de flash. Sans choix, le thème suit l'appareil.
  const theme = (await cookies()).get("theme")?.value;
  return (
    <html lang="fr" data-theme={theme === "light" || theme === "dark" ? theme : undefined} className={`${sans.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
