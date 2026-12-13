// Valeurs autorisées pour les champs à choix de la base (stockés en texte).

export const NEEDS = {
  costume: "Costume sur mesure",
  mariage: "Tenue de mariage",
  chemise: "Chemise",
  chaussures: "Chaussures",
  retouche: "Retouche",
  essayage: "Essayage",
  retrait: "Retrait",
} as const;
export type Need = keyof typeof NEEDS;
/** Besoins proposés au public dans le formulaire de rendez-vous. */
export const PUBLIC_NEEDS: Need[] = ["costume", "mariage", "chemise", "chaussures", "retouche"];

export const PLACES = {
  atelier: "À l'atelier, Paris 8e",
  domicile: "À mon domicile",
} as const;
export type Place = keyof typeof PLACES;

export const APPOINTMENT_STATUS = {
  demande: "À confirmer",
  confirme: "Confirmé",
  termine: "Terminé",
  annule: "Annulé",
} as const;
export type AppointmentStatus = keyof typeof APPOINTMENT_STATUS;

export const ORDER_STEPS = {
  mesures: "Mesures",
  fabrication: "Fabrication",
  essayage: "Essayage",
  pret: "Prêt à livrer",
  livre: "Livré",
} as const;
export type OrderStep = keyof typeof ORDER_STEPS;

export const ALTERATION_STATUS = {
  a_faire: "À faire",
  en_cours: "En cours",
  pret: "Prêt",
  rendu: "Rendu",
} as const;
export type AlterationStatus = keyof typeof ALTERATION_STATUS;

export const FABRIC_PATTERNS = {
  uni: "Uni",
  uni_texture: "Uni texturé",
  rayure_fine: "Rayure fine",
  rayure_tennis: "Rayure tennis",
  carreaux: "Carreaux",
  prince_de_galles: "Prince-de-galles",
  pied_de_poule: "Pied-de-poule",
  chevron: "Chevron",
  brocart: "Brocart",
  autre: "Autre",
} as const;
export type FabricPattern = keyof typeof FABRIC_PATTERNS;

/** Les quatre grandes familles de motif : pour dessiner un échantillon sans photo et pour le questionnaire conseil. */
export type PatternKind = "uni" | "raye" | "carreaux" | "brocart";
export function patternKind(pattern: string): PatternKind {
  if (pattern.startsWith("ray") || pattern === "chevron") return "raye";
  if (pattern === "carreaux" || pattern === "prince_de_galles" || pattern === "pied_de_poule") return "carreaux";
  return pattern === "brocart" ? "brocart" : "uni";
}

export const FABRIC_COLORS = [
  "Noir", "Anthracite", "Gris", "Gris clair", "Blanc", "Écru", "Beige", "Marron", "Bordeaux", "Rouge", "Orange",
  "Rose", "Lilas", "Violet", "Vert", "Gris vert", "Bleu", "Bleu ciel", "Bleu marine",
] as const;

/** Usage d'un tissu ou d'une liasse : costume (veste, pantalon, gilet) ou chemise. */
export const FABRIC_USAGES = {
  costume: "Costume",
  chemise: "Chemise",
} as const;
export type FabricUsage = keyof typeof FABRIC_USAGES;

/** Propriétés d'entretien d'un tissu, stockées séparées par des virgules. */
export const CARE_OPTIONS = {
  "anti-froissage": "Anti-froissage",
  "non-repassage": "Non repassage",
  "sechage-rapide": "Séchage rapide",
} as const;
export type CareOption = keyof typeof CARE_OPTIONS;

/** Entretien lisible : "anti-froissage,non-repassage" devient « Anti-froissage, non repassage ». */
export function careLabel(care: string): string {
  const labels = care
    .split(",")
    .filter((c): c is CareOption => c in CARE_OPTIONS)
    .map((c) => CARE_OPTIONS[c]);
  return labels.map((l, i) => (i === 0 ? l : l.toLowerCase())).join(", ");
}

/** Familles de boutons de la collection du fournisseur. */
export const BUTTON_CATEGORIES = {
  "costume-manteau": "Costume & manteau",
  chemise: "Chemise",
  corne: "Corne véritable",
} as const;
export type ButtonCategory = keyof typeof BUTTON_CATEGORIES;

/**
 * Image publique d'un bouton : la photo envoyée depuis la gestion (servie par /api/boutons, l'adresse
 * change avec la photo), sinon l'image de l'import. Jamais la référence fournisseur.
 */
export function buttonImage(b: { slug: string; image: string | null; hasPhoto: boolean; updatedAt: Date }): string | null {
  return b.hasPhoto ? `/api/boutons/${b.slug}/${b.updatedAt.getTime().toString(36)}` : b.image;
}

export const STYLE_CATEGORIES = {
  revers: "Revers",
  gilet: "Gilet",
  poches: "Poches",
  boutons: "Boutons",
  fente: "Fente",
  autre: "Autre",
} as const;
export type StyleCategory = keyof typeof STYLE_CATEGORIES;

/** Dessins de revers connus de l'aperçu du costume. */
export const LAPEL_SHAPES = { crante: "Cranté", pointe: "En pointe", chale: "Châle" } as const;
/** Dessins de gilet : fermeture, encolure, nombre de boutons, puis variante (fermeture décalée, revers). */
export const VEST_SHAPES = {
  "droit-v-4": "Droit, encolure en V, 4 boutons",
  "droit-v-5": "Droit, encolure en V, 5 boutons",
  "droit-u-3": "Droit, encolure en U, 3 boutons",
  "croise-v-6": "Croisé, encolure en V, 6 boutons",
  "croise-v-8": "Croisé, encolure en V, 8 boutons",
  "croise-u-6": "Croisé, encolure en U, 6 boutons",
  "croise-v-6-asym": "Croisé, fermeture décalée, 6 boutons",
  "croise-v-6-crante": "Croisé, revers cranté, 6 boutons",
  "croise-v-6-pointe": "Croisé, revers en pointe, 6 boutons",
} as const;

export const FABRIC_FAMILIES = {
  laine: "Laines unies",
  motif: "Rayures et carreaux",
  lin: "Lins",
  ceremonie: "Cérémonie",
} as const;
export type FabricFamily = keyof typeof FABRIC_FAMILIES;

/** Les 17 points de mesure de la fiche client (valeurs en cm). */
export const MEASUREMENTS = {
  encolure: "Encolure",
  poitrine: "Poitrine",
  taille: "Taille",
  bassin: "Bassin",
  epaules: "Épaules",
  carrure_dos: "Carrure dos",
  longueur_dos: "Longueur dos",
  longueur_veste: "Longueur veste",
  manche: "Longueur manche",
  biceps: "Tour de bras",
  poignet: "Poignet",
  ceinture: "Ceinture pantalon",
  cuisse: "Cuisse",
  genou: "Genou",
  bas: "Bas de pantalon",
  entrejambe: "Entrejambe",
  longueur_pantalon: "Longueur pantalon",
} as const;
export type MeasurementKey = keyof typeof MEASUREMENTS;

/** Motif CSS d'un tissu, posé par-dessus sa couleur (background-image). */
export const PATTERN_CSS: Record<PatternKind, string> = {
  uni: "none",
  raye: "repeating-linear-gradient(90deg, rgba(255,255,255,.3) 0 1px, transparent 1px 8px)",
  carreaux:
    "repeating-linear-gradient(0deg, rgba(0,0,0,.28) 0 1px, transparent 1px 12px), repeating-linear-gradient(90deg, rgba(255,255,255,.26) 0 1px, transparent 1px 12px)",
  brocart: "radial-gradient(circle at 50% 50%, #C9A24A 0 3px, transparent 3.5px)",
};

/** Vignette 144 px d'une photo de tissu du catalogue (public/images/tissus/mini/). */
export function fabricThumb(image: string): string {
  return image.replace("/images/tissus/", "/images/tissus/mini/");
}

/** Échantillon d'un tissu : sa photo quand il en a une, sinon sa couleur et son motif dessinés. */
export function fabricSwatchStyle(color: string, pattern: string, image?: string | null): React.CSSProperties {
  if (image) {
    return { backgroundColor: color, backgroundImage: `url("${fabricThumb(image)}")`, backgroundSize: "cover" };
  }
  const p = patternKind(pattern);
  return {
    backgroundColor: color,
    backgroundImage: PATTERN_CSS[p],
    backgroundSize: p === "brocart" ? "12px 12px" : "auto",
  };
}

/** Collections de l'accueil dans lesquelles un modèle peut apparaître (ModelCategory de site.ts). */
export const MODEL_CATEGORIES = {
  hommes: "Costumes homme",
  ceremonie: "Mariage et cérémonie",
  femmes: "Créations féminines",
} as const;

/** Grilles de tarifs modifiables depuis /gestion/tarifs. */
export const PRICE_GRIDS = { "sur-mesure": "Sur-mesure", retouches: "Retouches" } as const;
export type PriceGrid = keyof typeof PRICE_GRIDS;

// Libellés anglais du site public (/en). Les valeurs stockées en base ne changent pas : seule
// l'étiquette affichée suit la langue. La gestion garde les libellés français ci-dessus.

export const NEEDS_EN: Record<Need, string> = {
  costume: "Bespoke suit",
  mariage: "Wedding outfit",
  chemise: "Shirt",
  chaussures: "Shoes",
  retouche: "Alteration",
  essayage: "Fitting",
  retrait: "Collection",
};

export const PLACES_EN: Record<Place, string> = {
  atelier: "At the workshop, Paris 8e",
  domicile: "At my home",
};

export const FABRIC_PATTERNS_EN: Record<FabricPattern, string> = {
  uni: "Plain",
  uni_texture: "Textured plain",
  rayure_fine: "Pinstripe",
  rayure_tennis: "Chalk stripe",
  carreaux: "Check",
  prince_de_galles: "Prince of Wales check",
  pied_de_poule: "Houndstooth",
  chevron: "Herringbone",
  brocart: "Brocade",
  autre: "Other",
};

/** Noms de couleur des tissus (colorName, en français en base) et leur traduction. */
export const FABRIC_COLORS_EN: Record<(typeof FABRIC_COLORS)[number], string> = {
  Noir: "Black",
  Anthracite: "Charcoal",
  Gris: "Grey",
  "Gris clair": "Light grey",
  Blanc: "White",
  Écru: "Ecru",
  Beige: "Beige",
  Marron: "Brown",
  Bordeaux: "Burgundy",
  Rouge: "Red",
  Orange: "Orange",
  Rose: "Pink",
  Lilas: "Lilac",
  Violet: "Purple",
  Vert: "Green",
  "Gris vert": "Grey green",
  Bleu: "Blue",
  "Bleu ciel": "Sky blue",
  "Bleu marine": "Navy",
};

/** Couleur de tissu affichée : la traduction anglaise quand elle est connue, sinon le nom enregistré. */
export function colorLabel(colorName: string, lang: "fr" | "en"): string {
  return lang === "en" ? ((FABRIC_COLORS_EN as Record<string, string>)[colorName] ?? colorName) : colorName;
}

export const FABRIC_USAGES_EN: Record<FabricUsage, string> = { costume: "Suit", chemise: "Shirt" };

export const CARE_OPTIONS_EN: Record<CareOption, string> = {
  "anti-froissage": "Crease resistant",
  "non-repassage": "Non-iron",
  "sechage-rapide": "Quick drying",
};

export const BUTTON_CATEGORIES_EN: Record<ButtonCategory, string> = {
  "costume-manteau": "Suit & coat",
  chemise: "Shirt",
  corne: "Genuine horn",
};

export const LAPEL_SHAPES_EN: Record<keyof typeof LAPEL_SHAPES, string> = { crante: "Notch", pointe: "Peak", chale: "Shawl" };

export const VEST_SHAPES_EN: Record<keyof typeof VEST_SHAPES, string> = {
  "droit-v-4": "Single-breasted, V neck, 4 buttons",
  "droit-v-5": "Single-breasted, V neck, 5 buttons",
  "droit-u-3": "Single-breasted, U neck, 3 buttons",
  "croise-v-6": "Double-breasted, V neck, 6 buttons",
  "croise-v-8": "Double-breasted, V neck, 8 buttons",
  "croise-u-6": "Double-breasted, U neck, 6 buttons",
  "croise-v-6-asym": "Double-breasted, offset fastening, 6 buttons",
  "croise-v-6-crante": "Double-breasted, notch lapels, 6 buttons",
  "croise-v-6-pointe": "Double-breasted, peak lapels, 6 buttons",
};

export const FABRIC_FAMILIES_EN: Record<FabricFamily, string> = {
  laine: "Plain wools",
  motif: "Stripes and checks",
  lin: "Linens",
  ceremonie: "Ceremony",
};

export const ORDER_STEPS_EN: Record<OrderStep, string> = {
  mesures: "Measurements",
  fabrication: "In the making",
  essayage: "Fitting",
  pret: "Ready",
  livre: "Delivered",
};
