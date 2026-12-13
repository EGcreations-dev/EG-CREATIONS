import type { Metadata } from "next";
import { Cormorant_Garamond, Hanken_Grotesk } from "next/font/google";
import { appBaseUrl } from "@/lib/stripe";
import type { Lang } from "@/lib/i18n";
import "@/app/globals.css";

const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});
const text = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-text", display: "swap" });

const COPY = {
  fr: {
    title: "E-G Création, tailleur sur mesure et retouches à Paris 8e",
    description:
      "Costumes, smokings et chemises sur mesure pour hommes et femmes, atelier de retouches. 40 ans de métier, à l'atelier rue de Ponthieu ou à votre domicile.",
    locale: "fr_FR",
    alternateLocale: "en_GB",
  },
  en: {
    title: "E-G Création, bespoke tailor and alterations in Paris 8e",
    description:
      "Bespoke suits, dinner suits and shirts for men and women, with an alterations workshop. Forty years of tailoring, at the workshop on rue de Ponthieu or in your own home.",
    locale: "en_GB",
    alternateLocale: "fr_FR",
  },
} as const;

/** Métadonnées communes à chaque langue : titre par défaut, gabarit, partage. */
export function rootMetadata(lang: Lang): Metadata {
  const c = COPY[lang];
  return {
    metadataBase: new URL(appBaseUrl()),
    title: { default: c.title, template: "%s | E-G Création" },
    description: c.description,
    openGraph: {
      type: "website",
      locale: c.locale,
      alternateLocale: c.alternateLocale,
      siteName: "E-G Création",
      images: ["/images/univers/marie-costume-rouille.jpg"],
    },
  };
}

/**
 * Document HTML de chaque disposition racine : le site français, le site anglais (/en) et la gestion
 * ont chacun la leur, pour que la balise <html lang> soit juste dès le rendu serveur.
 */
export function RootDocument({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return (
    <html lang={lang} className={`${display.variable} ${text.variable}`}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
