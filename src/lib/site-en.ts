// Contenu du site en anglais (/en) : traduction des modèles, tarifs et étiquettes d'avis de site.ts.
// Les modèles et tarifs se modifient en français depuis la gestion : un texte ne passe en anglais que
// s'il est encore identique au texte d'origine de site.ts. Sinon, il s'affiche tel qu'enregistré.
import type { Lang } from "./i18n";
import { models as originalModels, type Model, type Tarif } from "./site";
import type { PriceGroup } from "./vitrine";

export const hoursEn = "Monday to Friday, 8am to 7pm";

/** Horaires de l'atelier dans la langue de la page. */
export function hours(lang: Lang, fr: string): string {
  return lang === "en" ? hoursEn : fr;
}

const MODELS_EN: Record<string, Pick<Model, "name" | "detail" | "alt">> = {
  "herring-noir": { name: "Classic black herringbone", detail: "Two-piece suit", alt: "Black two-piece suit on a tailor's dummy" },
  "cardiff-raye-marine": {
    name: "Cardiff navy stripe",
    detail: "Double-breasted, six buttons, half-canvassed",
    alt: "Navy double-breasted suit with a fine stripe",
  },
  "croise-lin-violet": {
    name: "Linen and wool double-breasted",
    detail: "Purple, sky blue, pink or a colour of your choice. Lightweight cloth",
    alt: "Purple double-breasted suit in linen and wool",
  },
  "carreaux-bleu": { name: "Blue check", detail: "Two-piece, fitted cut", alt: "Blue check two-piece suit" },
  "carreaux-marron": { name: "Brown check", detail: "Two-piece, fitted cut", alt: "Brown check double-breasted suit" },
  "smoking-noir": { name: "Black dinner suit, satin lapels", detail: "Two-piece, ceremony", alt: "Black dinner suit with satin lapels" },
  "blazer-brode-ivoire-or": {
    name: "Ivory and gold embroidered jacket",
    detail: "Ceremony jacket, shawl collar",
    alt: "Ivory ceremony jacket with gold embroidery and a shawl collar",
  },
  "blazer-brode-bleu-blanc": {
    name: "Blue and white embroidered jacket",
    detail: "Ceremony jacket, navy shawl collar",
    alt: "White jacket with blue embroidered pattern and a navy shawl collar",
  },
  "smoking-brode-noir-or": {
    name: "Black dinner jacket, gold embroidery",
    detail: "Evening jacket, satin lapels",
    alt: "Black dinner jacket with gold embroidery",
  },
  "smoking-brocart-rouge": {
    name: "Red brocade dinner jacket",
    detail: "Evening jacket, navy shawl collar",
    alt: "Red brocade dinner jacket with a navy shawl collar",
  },
  "veste-ceremonie-argent": {
    name: "Silver ceremony jacket",
    detail: "Geometric pattern, shawl collar",
    alt: "Silver ceremony jacket with a geometric pattern and a shawl collar",
  },
  "blazer-femme-rouge-rayures": {
    name: "Women's red pinstripe blazer",
    detail: "Pure wool, fitted cut, colour of your choice",
    alt: "Women's double-breasted blazer in deep red with a fine stripe",
  },
  "costume-femme-rouge": {
    name: "Women's red trouser suit",
    detail: "Pure wool, jacket and trousers",
    alt: "Woman in a red trouser suit, seated by a piano",
  },
  "blazer-femme-emeraude": {
    name: "Women's emerald green trouser suit",
    detail: "Pure wool, one button, fitted cut",
    alt: "Women's emerald green blazer, fitted cut",
  },
};

/** Modèles de la vitrine dans la langue de la page. */
export function localizeModels(models: Model[], lang: Lang): Model[] {
  if (lang === "fr") return models;
  return models.map((m) => {
    const original = originalModels.find((o) => o.slug === m.slug);
    const en = MODELS_EN[m.slug];
    if (!original || !en) return m;
    return {
      ...m,
      name: m.name === original.name ? en.name : m.name,
      detail: m.detail === original.detail ? en.detail : m.detail,
      alt: m.alt === original.alt ? en.alt : m.alt,
    };
  });
}

/** Libellés d'origine des grilles de tarifs (rubriques et lignes). */
const PRICE_LABELS_EN: Record<string, string> = {
  "Costume sur mesure": "Bespoke suit",
  "Costume semi-entoilé": "Half-canvassed suit",
  Smoking: "Dinner suit",
  "Pantalon de ville": "Tailored trousers",
  Chino: "Chinos",
  Chemise: "Shirt",
  Pantalons: "Trousers",
  "Ourlet, bas simple": "Hem, plain finish",
  "Ourlet, bas piqué": "Hem, stitched finish",
  "Reprise de ceinture": "Waistband adjustment",
  "Entrejambe et cuisses": "Crotch and thighs",
  "Largeur du bas": "Leg width",
  Fermeture: "Zip",
  "Création d'une poche": "New pocket",
  Doublure: "Lining",
  Jupes: "Skirts",
  "Ceinture de jupe": "Skirt waistband",
  "Ceinture et côtés": "Waistband and sides",
  "Doublure, jupe droite": "Lining, straight skirt",
  "Doublure, jupe large": "Lining, full skirt",
};

/** "dès 590 €" → "from €590", "15 €" → "€15" ; un prix rédigé autrement reste tel quel. */
function priceEn(price: string): string {
  const m = /^(dès\s+)?(\d[\d\s.,]*)\s*€$/i.exec(price.trim());
  if (!m) return price;
  const amount = `€${m[2].replace(/\s/g, "")}`;
  return m[1] ? `from ${amount}` : amount;
}

const tarifEn = (t: Tarif): Tarif => ({ label: PRICE_LABELS_EN[t.label] ?? t.label, price: priceEn(t.price) });

/** Grilles de tarifs dans la langue de la page. */
export function localizePrices<P extends { surMesure: Tarif[]; retouches: PriceGroup[] }>(prices: P, lang: Lang): P {
  if (lang === "fr") return prices;
  return {
    ...prices,
    surMesure: prices.surMesure.map(tarifEn),
    retouches: prices.retouches.map((g) => ({ title: PRICE_LABELS_EN[g.title] ?? g.title, rows: g.rows.map(tarifEn) })),
  };
}

/** Étiquettes des avis de la sélection de site.ts ; le texte des avis reste celui écrit par les clients. */
export const REVIEW_TAGS_EN: Record<string, string> = {
  "Costume sur mesure": "Bespoke suit",
  Mariage: "Wedding",
  Retouches: "Alterations",
  Ajustements: "Adjustments",
  Conseil: "Advice",
};
