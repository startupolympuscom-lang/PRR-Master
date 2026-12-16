import type { Metadata, Viewport } from "next";
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource-variable/inter-tight";
import "@fontsource-variable/noto-kufi-arabic";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Prestige Rent Road — Location de voitures à Meknès",
    template: "%s · Prestige Rent Road",
  },
  description:
    "Location de voitures à Meknès et Fès : courte durée, longue durée (LLD) et location avec chauffeur. Réservation et signature du contrat en ligne.",
  icons: { icon: "/icon.png" },
};

export const viewport: Viewport = { themeColor: "#0b0b0c" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
