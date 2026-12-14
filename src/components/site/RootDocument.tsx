import type { Metadata } from "next";
import localFont from "next/font/local";
import { appBaseUrl } from "@/lib/stripe";
import type { Lang } from "@/lib/i18n";
import "@/app/globals.css";

// Polices servies par le site lui-même (sous-ensemble latin, fichiers variables) : le build ne dépend
// plus de Google Fonts et les visiteurs ne contactent pas Google.
const display = localFont({
  src: [
    { path: "../../fonts/cormorant-garamond-normal.woff2", weight: "400 600", style: "normal" },
    { path: "../../fonts/cormorant-garamond-italic.woff2", weight: "400 600", style: "italic" },
  ],
  variable: "--font-display",
  display: "swap",
  fallback: ["Georgia", "serif"],
});
const text = localFont({
  src: [{ path: "../../fonts/hanken-grotesk-normal.woff2", weight: "100 900", style: "normal" }],
  variable: "--font-text",
  display: "swap",
  fallback: ["system-ui", "sans-serif"],
});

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
