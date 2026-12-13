// Options de l'atelier de création, partagées entre le navigateur et le serveur.
// Pas de "use client" ici : les server actions recalculent le résumé avec ces mêmes fonctions.
import { z } from "zod";
import { LOCALE, type Lang } from "@/lib/i18n";

export const SEX_IDS = ["homme", "femme"] as const;
export const SEXES: Record<(typeof SEX_IDS)[number], string> = { homme: "Homme", femme: "Femme" };

export const BUILDS = ["Fine", "Standard", "Athlétique"] as const;

export const SKINS = [
  { label: "Carnation claire", color: "#F0D2B6" },
  { label: "Carnation médium", color: "#D9A77C" },
  { label: "Carnation mate", color: "#B07A4E" },
  { label: "Carnation foncée", color: "#7A4A2B" },
  { label: "Carnation très foncée", color: "#4A2C1A" },
] as const;

export const CUT_IDS = ["droit", "croise", "smoking", "blazer"] as const;
export type CutId = (typeof CUT_IDS)[number];
export const CUTS: Record<CutId, { label: string; short: string; desc: string }> = {
  droit: { label: "Droit 2 boutons", short: "Droit", desc: "Le classique, pour tous les jours" },
  croise: { label: "Croisé 6 boutons", short: "Croisé", desc: "L'allure italienne" },
  smoking: { label: "Smoking", short: "Smoking", desc: "Cérémonie et soirée" },
  blazer: { label: "Blazer", short: "Blazer", desc: "Veste seule, dépareillée" },
};

export const LAPEL_IDS = ["crante", "pointe", "chale"] as const;
export type LapelId = (typeof LAPEL_IDS)[number];
export const LAPELS: Record<LapelId, { label: string; desc: string }> = {
  crante: { label: "Cranté", desc: "Sobre et polyvalent" },
  pointe: { label: "En pointe", desc: "Élancé, plus habillé" },
  chale: { label: "Châle", desc: "L'esprit smoking" },
};

export const BUTTON_IDS = ["corne", "nacre", "dore", "ton"] as const;
export type ButtonId = (typeof BUTTON_IDS)[number];
/** color null = « ton sur ton » : le bouton prend la couleur du tissu. */
export const BUTTONS: Record<ButtonId, { label: string; color: string | null }> = {
  corne: { label: "Corne noire", color: "#111318" },
  nacre: { label: "Nacre", color: "#E9E6DF" },
  dore: { label: "Métal doré", color: "#C9A24A" },
  ton: { label: "Ton sur ton", color: null },
};

export const NECK_IDS = ["cravate", "noeud", "ouvert"] as const;
export type NeckId = (typeof NECK_IDS)[number];
export const NECKS: Record<NeckId, string> = {
  cravate: "Cravate",
  noeud: "Nœud papillon",
  ouvert: "Col ouvert",
};

/** Doublures : l'état enregistre l'index dans cette liste (0 à 5). */
export const LININGS = [
  { label: "Bordeaux", color: "#7A1F2B" },
  { label: "Bleu roi", color: "#2447A8" },
  { label: "Or", color: "#C9A24A" },
  { label: "Vert sapin", color: "#1F4D3A" },
  { label: "Ivoire", color: "#E8E2D2" },
  { label: "Noir", color: "#15171C" },
] as const;

export const TROUSER_IDS = ["droit", "fusele", "large"] as const;
export type TrouserId = (typeof TROUSER_IDS)[number];
export const TROUSERS: Record<TrouserId, { label: string; desc: string }> = {
  droit: { label: "Droit", desc: "La ligne classique, du genou au soulier" },
  fusele: { label: "Fuselé", desc: "Affiné vers la cheville, plus actuel" },
  large: { label: "Ample", desc: "Jambe large, tombé souple" },
};

/** Chemises : l'état enregistre l'index dans cette liste. `stripe` : rayure fine sur le fond. */
export const SHIRTS = [
  { label: "Blanc", color: "#F7F6F2", stripe: null },
  { label: "Bleu ciel", color: "#D3E1F1", stripe: null },
  { label: "Rayure bleue", color: "#F4F6F9", stripe: "#7F9CC6" },
  { label: "Rose pâle", color: "#F2DEDD", stripe: null },
  { label: "Ivoire", color: "#EEE5D1", stripe: null },
  { label: "Noir", color: "#1E1E22", stripe: null },
] as const;

export const COLLAR_IDS = ["classique", "italien", "casse", "boutonne"] as const;
export type CollarId = (typeof COLLAR_IDS)[number];
export const COLLARS: Record<CollarId, string> = {
  classique: "Col classique",
  italien: "Col italien",
  casse: "Col cassé",
  boutonne: "Col boutonné",
};

/** Cravates et nœuds : l'état enregistre l'index dans cette liste. */
export const TIES = [
  { label: "Bordeaux", color: "#6E1E2C" },
  { label: "Bleu marine", color: "#1C2A4A" },
  { label: "Noir", color: "#121317" },
  { label: "Argent", color: "#A9ABB0" },
  { label: "Vert bouteille", color: "#1F4434" },
  { label: "Or", color: "#B8913F" },
] as const;

export const SHOE_IDS = ["noir", "cognac", "marron"] as const;
export type ShoeId = (typeof SHOE_IDS)[number];
export const SHOES: Record<ShoeId, { label: string; color: string }> = {
  noir: { label: "Richelieu noir", color: "#0E0D0C" },
  cognac: { label: "Cognac", color: "#7A4521" },
  marron: { label: "Marron foncé", color: "#3B2418" },
};

/**
 * Libellés affichés de chaque option, par langue. Les identifiants et les index enregistrés dans la
 * création ne changent pas ; les listes françaises ci-dessus restent la référence (couleurs, gestion).
 */
export type OptionLabels = {
  sexes: Record<(typeof SEX_IDS)[number], string>;
  builds: readonly string[];
  skins: readonly string[];
  cuts: Record<CutId, { label: string; short: string; desc: string }>;
  lapels: Record<LapelId, { label: string; desc: string }>;
  buttons: Record<ButtonId, string>;
  necks: Record<NeckId, string>;
  linings: readonly string[];
  trousers: Record<TrouserId, { label: string; desc: string }>;
  shirts: readonly string[];
  collars: Record<CollarId, string>;
  ties: readonly string[];
  shoes: Record<ShoeId, string>;
  /** Jauges : formalité, légèreté, audace. */
  stats: readonly [string, string, string];
};

const mapValues = <K extends string, V, W>(record: Record<K, V>, fn: (v: V) => W) =>
  Object.fromEntries(Object.entries(record).map(([k, v]) => [k, fn(v as V)])) as Record<K, W>;

const LABELS_FR: OptionLabels = {
  sexes: SEXES,
  builds: BUILDS,
  skins: SKINS.map((s) => s.label),
  cuts: CUTS,
  lapels: LAPELS,
  buttons: mapValues(BUTTONS, (b) => b.label),
  necks: NECKS,
  linings: LININGS.map((l) => l.label),
  trousers: TROUSERS,
  shirts: SHIRTS.map((s) => s.label),
  collars: COLLARS,
  ties: TIES.map((t) => t.label),
  shoes: mapValues(SHOES, (s) => s.label),
  stats: ["Formalité", "Légèreté", "Audace"],
};

const LABELS_EN: OptionLabels = {
  sexes: { homme: "Men", femme: "Women" },
  builds: ["Slim", "Regular", "Athletic"],
  skins: ["Fair skin", "Medium skin", "Olive skin", "Dark skin", "Very dark skin"],
  cuts: {
    droit: { label: "Single-breasted, 2 buttons", short: "Single-breasted", desc: "The classic, for every day" },
    croise: { label: "Double-breasted, 6 buttons", short: "Double-breasted", desc: "Italian poise" },
    smoking: { label: "Dinner suit", short: "Dinner suit", desc: "Ceremonies and evenings" },
    blazer: { label: "Blazer", short: "Blazer", desc: "A jacket on its own, worn with odd trousers" },
  },
  lapels: {
    crante: { label: "Notch", desc: "Understated and versatile" },
    pointe: { label: "Peak", desc: "Sharper, more formal" },
    chale: { label: "Shawl", desc: "In the spirit of evening wear" },
  },
  buttons: { corne: "Black horn", nacre: "Mother-of-pearl", dore: "Gilt metal", ton: "Tone on tone" },
  necks: { cravate: "Tie", noeud: "Bow tie", ouvert: "Open collar" },
  linings: ["Burgundy", "Royal blue", "Gold", "Forest green", "Ivory", "Black"],
  trousers: {
    droit: { label: "Straight", desc: "The classic line, from knee to shoe" },
    fusele: { label: "Tapered", desc: "Narrowing to the ankle, more modern" },
    large: { label: "Wide", desc: "A wide leg with a soft drape" },
  },
  shirts: ["White", "Sky blue", "Blue stripe", "Pale pink", "Ivory", "Black"],
  collars: { classique: "Classic collar", italien: "Cutaway collar", casse: "Wing collar", boutonne: "Button-down collar" },
  ties: ["Burgundy", "Navy", "Black", "Silver", "Bottle green", "Gold"],
  shoes: { noir: "Black Oxford", cognac: "Cognac", marron: "Dark brown" },
  stats: ["Formality", "Lightness", "Boldness"],
};

export function optionLabels(lang: Lang): OptionLabels {
  return lang === "en" ? LABELS_EN : LABELS_FR;
}

/** État enregistré d'une création (champ `config` de la table Creation, en JSON). */
export const configSchema = z.object({
  sex: z.enum(SEX_IDS),
  build: z.number().int().min(0).max(BUILDS.length - 1),
  skin: z.number().int().min(0).max(SKINS.length - 1),
  cut: z.enum(CUT_IDS),
  fabricId: z.string().min(1).max(64),
  lapel: z.enum(LAPEL_IDS),
  satin: z.boolean(),
  btn: z.enum(BUTTON_IDS),
  lining: z.number().int().min(0).max(LININGS.length - 1),
  neck: z.enum(NECK_IDS),
  initials: z.string().regex(/^\p{Lu}{0,3}$/u),
  // Styles de la collection, par leur identifiant public (jamais la référence fournisseur).
  // `lapel` garde la forme du revers choisi : les créations d'avant la collection restent lisibles.
  lapelStyle: z.string().max(64).optional(),
  /** Gilet du trois-pièces ; absent ou null : costume deux pièces. */
  vest: z.string().max(64).nullable().optional(),
  // Ensemble complet. Valeurs par défaut : les créations enregistrées avant restent lisibles.
  trouser: z.enum(TROUSER_IDS).default("droit"),
  pleats: z.boolean().default(false),
  cuffs: z.boolean().default(false),
  /** Pantalon dans un autre tissu (dépareillé) ; absent ou null : même tissu que la veste. */
  trouserFabricId: z.string().max(64).nullable().default(null),
  shirt: z.number().int().min(0).max(SHIRTS.length - 1).default(0),
  collar: z.enum(COLLAR_IDS).default("classique"),
  tie: z.number().int().min(0).max(TIES.length - 1).default(0),
  shoes: z.enum(SHOE_IDS).default("noir"),
  // Catalogue du fournisseur, par identifiant public (slug) : tissu de la chemise, boutons de la veste et
  // de la chemise. null : teinte de base (SHIRTS) ou bouton de base (BUTTONS).
  shirtFabric: z.string().max(80).nullable().default(null),
  button: z.string().max(80).nullable().default(null),
  shirtButton: z.string().max(80).nullable().default(null),
});
export type Config = z.infer<typeof configSchema>;

/** Paramètres d'URL d'une composition partagée : un par champ de Config, sous le même nom. */
export const SHARE_KEYS = Object.keys(configSchema.shape) as (keyof Config)[];

/**
 * Lien de partage d'une composition, à ajouter après `/atelier?`. Tissus et styles y figurent par leur
 * identifiant public, jamais par la référence fournisseur.
 */
export function shareQuery(config: Config): string {
  const query = new URLSearchParams();
  for (const key of SHARE_KEYS) {
    const value = config[key];
    if (value != null && value !== "") query.set(key, String(value));
  }
  return query.toString();
}

/** Relit une composition partagée : chaque paramètre valide remplace la valeur de `base`, les autres sont ignorés. */
export function parseShared(params: Partial<Record<string, string>>, base: Config): Config {
  const proposal: Record<string, unknown> = {};
  for (const key of SHARE_KEYS) {
    const raw = params[key];
    if (raw === undefined) continue;
    // L'URL ne connaît que du texte : nombres et booléens sont essayés après la valeur brute.
    const typed = /^\d+$/.test(raw) ? Number(raw) : raw === "true" ? true : raw === "false" ? false : undefined;
    for (const value of [raw, typed]) {
      const parsed = value === undefined ? null : configSchema.shape[key].safeParse(value);
      if (parsed?.success) {
        proposal[key] = parsed.data;
        break;
      }
    }
  }
  return configSchema.safeParse({ ...base, ...proposal }).data ?? base;
}

/** Un style de la collection tel que l'atelier de création le connaît. */
export type AtelierStyle = {
  id: string;
  name: string;
  description: string | null;
  widthCm: number | null;
  shape: string;
  /** Coupes compatibles ; vide : toutes. */
  compatible: string[];
};

export function isCompatible(style: AtelierStyle, cut: CutId): boolean {
  return style.compatible.length === 0 || style.compatible.includes(cut);
}

/** Revers retenu : celui de la création s'il va avec la coupe, sinon le premier de la même forme, sinon le premier. */
export function resolveLapel(config: Config, lapels: AtelierStyle[]): AtelierStyle | null {
  const fits = lapels.filter((s) => isCompatible(s, config.cut));
  return (
    fits.find((s) => s.id === config.lapelStyle) ?? fits.find((s) => s.shape === config.lapel) ?? fits[0] ?? null
  );
}

/** Gilet retenu, ou null pour un deux-pièces (ou si le gilet ne va pas avec la coupe). */
export function resolveVest(config: Config, vests: AtelierStyle[]): AtelierStyle | null {
  return vests.find((s) => s.id === config.vest && isCompatible(s, config.cut)) ?? null;
}

/** Largeur d'un revers, « 8,9 cm » (« 8.9 cm » en anglais). */
export function widthLabel(widthCm: number | null, lang: Lang = "fr"): string | null {
  return widthCm == null ? null : `${widthCm.toLocaleString(LOCALE[lang])} cm`;
}

/**
 * Ce que l'atelier a besoin de connaître d'un tissu (sous-ensemble du modèle Fabric).
 * `id` est l'identifiant public (slug), jamais la référence fournisseur.
 */
export type AtelierFabric = {
  id: string;
  /** Entretien facile (chemises) : CARE_OPTIONS de constants.ts. */
  care?: string[];
  name: string;
  color: string;
  pattern: string;
  image: string | null;
  colorName: string | null;
  /** Nom du livre (liasse) auquel le tissu appartient. */
  book: string | null;
  family: string;
  gamme: string;
  /** Prix de départ du costume dans ce tissu, s'il est renseigné. */
  priceCents: number | null;
  formal: number;
  light: number;
  bold: number;
};

/** Bouton de la collection : identifiant public (slug), famille, teinte et photo détourée. */
export type AtelierButton = {
  id: string;
  name: string;
  category: string;
  color: string;
  image: string | null;
  supplementCents: number | null;
};

/** Familles proposées pour les boutons de la veste ; la famille "chemise" va à la chemise. */
export const JACKET_BUTTON_CATEGORIES = ["costume-manteau", "corne"] as const;

export const TITLE_MAX = 60;

/** Garde au plus 3 lettres, en majuscules. */
export function cleanInitials(value: string): string {
  return Array.from(value.toUpperCase())
    .filter((c) => /\p{Lu}/u.test(c))
    .slice(0, 3)
    .join("");
}

/** Le smoking a toujours un revers satin. */
export function hasSatin(config: Pick<Config, "satin" | "cut">): boolean {
  return config.satin || config.cut === "smoking";
}

/** Nom d'un bouton sans le mot « bouton » en tête, pour ne pas le répéter dans la phrase. */
const bare = (name: string) => name.replace(/^bouton\s+/i, "");

type SummaryStyles = {
  lapel?: AtelierStyle | null;
  vest?: AtelierStyle | null;
  trouserFabric?: Pick<AtelierFabric, "name"> | null;
  shirtFabric?: Pick<AtelierFabric, "name"> | null;
  button?: Pick<AtelierButton, "name"> | null;
  shirtButton?: Pick<AtelierButton, "name"> | null;
};

/**
 * Phrase lisible : coupe, tissu, revers, boutons, doublure, initiales. En français par défaut : c'est
 * le résumé enregistré pour le tailleur. L'anglais ne sert qu'à l'affichage du site anglais. Les noms
 * de tissus, de styles et de boutons restent ceux de la base.
 */
export function summarize(config: Config, fabric: Pick<AtelierFabric, "name">, styles: SummaryStyles = {}, lang: Lang = "fr"): string {
  if (lang === "en") return summarizeEn(config, fabric, styles);
  const lapel = styles.lapel ? styles.lapel.name : LAPELS[config.lapel].label;
  const trouser =
    `pantalon ${TROUSERS[config.trouser].label.toLowerCase()}` +
    (styles.trouserFabric ? ` en ${styles.trouserFabric.name.toLowerCase()}` : "") +
    (config.pleats ? " à pinces" : "") +
    (config.cuffs ? " avec revers" : "");
  const neck =
    config.neck === "cravate"
      ? `, cravate ${TIES[config.tie].label.toLowerCase()}`
      : config.neck === "noeud"
        ? `, nœud ${TIES[config.tie].label.toLowerCase()}`
        : "";
  return (
    `${CUTS[config.cut].label}, ${fabric.name.toLowerCase()}, revers ${lapel.toLowerCase()}` +
    (hasSatin(config) ? " satin" : "") +
    (styles.vest ? `, ${styles.vest.name.toLowerCase()}` : "") +
    `, boutons ${(styles.button ? bare(styles.button.name) : BUTTONS[config.btn].label).toLowerCase()}, doublure ${LININGS[config.lining].label.toLowerCase()}` +
    `, ${trouser}, chemise ${(styles.shirtFabric?.name ?? SHIRTS[config.shirt].label).toLowerCase()} ${COLLARS[config.collar].toLowerCase()}` +
    (styles.shirtButton ? `, boutons de chemise ${bare(styles.shirtButton.name).toLowerCase()}` : "") +
    neck +
    `, souliers ${SHOES[config.shoes].label.toLowerCase()}` +
    (config.initials ? `, initiales ${config.initials}` : "")
  );
}

/** Même phrase en anglais, pour le site anglais. */
function summarizeEn(config: Config, fabric: Pick<AtelierFabric, "name">, styles: SummaryStyles): string {
  const L = LABELS_EN;
  const low = (text: string) => text.toLowerCase();
  const lapel = styles.lapel ? styles.lapel.name : L.lapels[config.lapel].label;
  const trouser =
    `${low(L.trousers[config.trouser].label)} trousers` +
    (styles.trouserFabric ? ` in ${low(styles.trouserFabric.name)}` : "") +
    (config.pleats ? " with pleats" : "") +
    (config.cuffs ? " with turn-ups" : "");
  const neck =
    config.neck === "cravate"
      ? `, ${low(L.ties[config.tie])} tie`
      : config.neck === "noeud"
        ? `, ${low(L.ties[config.tie])} bow tie`
        : "";
  return (
    `${L.cuts[config.cut].label}, ${low(fabric.name)}, ${low(lapel)} lapel` +
    (hasSatin(config) ? " in satin" : "") +
    (styles.vest ? `, ${low(styles.vest.name)}` : "") +
    `, ${low(styles.button ? bare(styles.button.name) : L.buttons[config.btn])} buttons, ${low(L.linings[config.lining])} lining` +
    `, ${trouser}, ${low(styles.shirtFabric?.name ?? L.shirts[config.shirt])} shirt with ${low(L.collars[config.collar])}` +
    (styles.shirtButton ? `, ${low(bare(styles.shirtButton.name))} shirt buttons` : "") +
    neck +
    `, ${low(L.shoes[config.shoes])} shoes` +
    (config.initials ? `, initials ${config.initials}` : "")
  );
}

/**
 * Titre proposé par défaut, par exemple « Croisé laine bleu marine » (« Double-breasted laine bleu
 * marine » en anglais : le nom du tissu reste celui de la base). Le titre enregistré reste en français.
 */
export function defaultTitle(config: Config, fabric: Pick<AtelierFabric, "name">, lang: Lang = "fr"): string {
  return `${optionLabels(lang).cuts[config.cut].short} ${fabric.name.toLowerCase()}`.slice(0, TITLE_MAX);
}

const clamp = (n: number) => Math.max(1, Math.min(5, n));

/** Les trois jauges affichées sous le personnage, de 1 à 5. */
export function stats(config: Config, fabric: Pick<AtelierFabric, "formal" | "light" | "bold">, lang: Lang = "fr") {
  const [formal, light, bold] = optionLabels(lang).stats;
  return [
    {
      label: formal,
      value: clamp(fabric.formal + (config.cut === "smoking" ? 1 : 0) - (config.cut === "blazer" ? 1 : 0)),
    },
    { label: light, value: clamp(fabric.light) },
    {
      label: bold,
      value: clamp(fabric.bold + (config.lapel === "pointe" ? 1 : 0) - (config.cut === "droit" ? 1 : 0)),
    },
  ];
}
