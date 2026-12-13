// Données structurées (schema.org) lues par Google et par les moteurs de réponse (ChatGPT, Perplexity...).
// Tout vient de site.ts et des tarifs de la gestion : rien d'autre n'est exposé.
import { href, type Lang } from "./i18n";
import { site, type Tarif } from "./site";
import { appBaseUrl } from "./stripe";
import type { PriceGroup } from "./vitrine";

/** Position de l'atelier, 25 rue de Ponthieu (Base adresse nationale). À revoir si l'adresse change. */
const GEO = { latitude: 48.870756, longitude: 2.309055 };

const COPY = {
  fr: {
    description:
      "Tailleur et retoucheur à Paris 8e : costumes, smokings et chemises sur mesure pour hommes et femmes, retouches de tous vêtements. Rendez-vous à l'atelier ou à domicile.",
    bespoke: "Sur-mesure",
    alterations: "Retouches",
    alterationsText: "Retouches de costumes, pantalons, jupes, robes et tenues de cérémonie, à l'atelier rue de Ponthieu.",
    wedding: "Costume de mariage sur mesure",
    weddingText: "Costume, smoking et chemise de mariage sur mesure pour le marié, les témoins et les invités.",
  },
  en: {
    description:
      "Tailor and alterations in Paris 8e: bespoke suits, dinner suits and shirts for men and women, alterations to any garment. Appointments at the workshop or at home.",
    bespoke: "Bespoke",
    alterations: "Alterations",
    alterationsText: "Alterations to suits, trousers, skirts, dresses and ceremony outfits, at the workshop on rue de Ponthieu.",
    wedding: "Bespoke wedding suit",
    weddingText: "Bespoke wedding suits, dinner suits and shirts for the groom, best men and guests.",
  },
};

const businessId = () => `${appBaseUrl()}/#atelier`;

/** Premier montant d'un prix affiché (« dès 590 € », « from €590 », « 15 € ») : 590, 15. */
function amount(price: string): number | null {
  const m = price.replace(/\s/g, "").match(/\d+(?:[.,]\d+)?/);
  return m ? Number(m[0].replace(",", ".")) : null;
}

function offers(rows: Tarif[]) {
  return rows.flatMap((t) => {
    const value = amount(t.price);
    if (value == null) return [];
    const from = /dès|from/i.test(t.price);
    return [
      {
        "@type": "Offer",
        itemOffered: { "@type": "Service", name: t.label },
        priceSpecification: { "@type": "PriceSpecification", priceCurrency: "EUR", [from ? "minPrice" : "price"]: value },
      },
    ];
  });
}

/** Fiche de l'atelier et du site, pour l'accueil. */
export function businessJsonLd(lang: Lang, prices: { surMesure: Tarif[]; retouches: PriceGroup[] }) {
  const c = COPY[lang];
  const base = appBaseUrl();
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ClothingStore",
        "@id": businessId(),
        name: site.name,
        alternateName: "EG Création",
        description: c.description,
        url: base + href(lang, "/").replace(/^\/$/, ""),
        logo: `${base}/icons/icon-512.png`,
        image: [`${base}/images/univers/marie-costume-rouille.jpg`, `${base}/ambiance/02-mesure-laine-rayee.webp`],
        telephone: "+33698291858",
        email: site.email,
        priceRange: "€€",
        currenciesAccepted: "EUR",
        paymentAccepted: "Cash, Check, Bank transfer",
        knowsLanguage: ["fr", "en"],
        address: {
          "@type": "PostalAddress",
          streetAddress: site.street,
          postalCode: site.postalCode,
          addressLocality: site.city,
          addressRegion: "Île-de-France",
          addressCountry: "FR",
        },
        geo: { "@type": "GeoCoordinates", ...GEO },
        hasMap: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${site.name} ${site.street} ${site.postalCode} ${site.city}`)}`,
        // Rendez-vous à l'atelier, ou à domicile dans Paris et en Île-de-France.
        areaServed: [
          { "@type": "City", name: "Paris" },
          { "@type": "AdministrativeArea", name: "Île-de-France" },
        ],
        openingHoursSpecification: {
          "@type": "OpeningHoursSpecification",
          dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
          opens: "08:00",
          closes: "19:00",
        },
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: site.name,
          itemListElement: [
            { "@type": "OfferCatalog", name: c.bespoke, itemListElement: offers(prices.surMesure) },
            { "@type": "OfferCatalog", name: c.alterations, itemListElement: offers(prices.retouches.flatMap((g) => g.rows)) },
          ],
        },
        sameAs: [site.instagram, site.facebook],
      },
      {
        "@type": "WebSite",
        "@id": `${base}/#site`,
        url: base,
        name: site.name,
        inLanguage: ["fr-FR", "en-GB"],
        publisher: { "@id": businessId() },
      },
    ],
  };
}

/** Fiche d'une prestation (retouches, mariage), rattachée à l'atelier. */
export function serviceJsonLd(lang: Lang, kind: "retouches" | "mariage", rows: Tarif[] = []) {
  const c = COPY[lang];
  const path = kind === "retouches" ? "/retouches" : "/mariage";
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: kind === "retouches" ? c.alterations : c.wedding,
    description: kind === "retouches" ? c.alterationsText : c.weddingText,
    url: appBaseUrl() + href(lang, path),
    provider: { "@type": "ClothingStore", "@id": businessId(), name: site.name },
    areaServed: { "@type": "City", name: "Paris" },
    ...(rows.length ? { hasOfferCatalog: { "@type": "OfferCatalog", name: c.alterations, itemListElement: offers(rows) } } : {}),
  };
}

/** Balise <script> des données structurées, protégée contre la fermeture prématurée. */
export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
