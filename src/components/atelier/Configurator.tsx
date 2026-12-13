"use client";

import Image from "next/image";
import dynamic from "next/dynamic";
import { useEffect, useState, useTransition } from "react";
import { unstable_rethrow } from "next/navigation";
import {
  BUTTON_CATEGORIES,
  BUTTON_CATEGORIES_EN,
  CARE_OPTIONS,
  CARE_OPTIONS_EN,
  FABRIC_PATTERNS,
  FABRIC_PATTERNS_EN,
  colorLabel,
  fabricSwatchStyle,
} from "@/lib/constants";
import { euros } from "@/lib/format";
import { LOCALE, href, type Lang } from "@/lib/i18n";
import { saveCreation } from "@/app/(fr)/atelier/actions";
import { Figure } from "./Figure";
import { Croquis } from "./Croquis";
import { JacketPreview } from "./JacketPreview";
import { model3dFor } from "./models3d";
import {
  BUILDS,
  BUTTON_IDS,
  COLLAR_IDS,
  CUT_IDS,
  LAPEL_IDS,
  LININGS,
  NECK_IDS,
  SEX_IDS,
  SHIRTS,
  SHOES,
  SHOE_IDS,
  SKINS,
  TIES,
  TROUSER_IDS,
  TITLE_MAX,
  cleanInitials,
  shareQuery,
  defaultTitle,
  isCompatible,
  optionLabels,
  resolveLapel,
  resolveVest,
  stats,
  summarize,
  widthLabel,
  JACKET_BUTTON_CATEGORIES,
  type AtelierButton,
  type AtelierFabric,
  type AtelierStyle,
  type Config,
} from "./options";

const TABS = ["tissu", "coupe", "revers", "gilet", "pantalon", "chemise", "details", "perso"] as const;
type Tab = (typeof TABS)[number];

// Textes de l'atelier, par langue. Les libellés des options viennent d'optionLabels (options.ts).
const fr = {
  tabs: {
    tissu: "Tissu",
    coupe: "Coupe",
    revers: "Revers",
    gilet: "Gilet",
    pantalon: "Pantalon",
    chemise: "Chemise",
    details: "Détails",
    perso: "Silhouette",
  } as Record<Tab, string>,
  withJacket: "Avec la veste",
  withoutJacket: "Sans la veste",
  buttonAria: (name: string) => `Bouton ${name}`,
  noVest: "Sans gilet",
  copyFailed: "Le lien n'a pas pu être copié.",
  saveFailed: "L'enregistrement n'a pas abouti. Vérifiez votre connexion puis réessayez.",
  sending: "Envoi au tailleur en cours…",
  saving: "Enregistrement en cours…",
  saved: "Création enregistrée",
  unsaved: "Modifications non enregistrées",
  suitFrom: (price: string) => `Costume dès ${price}`,
  priceByFabric: "Prix selon le tissu",
  preview: "Aperçu",
  composition: "Composition",
  lapelOf: (name: string) => `revers ${name.toLowerCase()}`,
  threePiece: "trois-pièces",
  tools: "Outils",
  suit3d: (cut: string, fabric: string, trousers: string, shirt: string) =>
    `Costume en 3D : veste ${cut.toLowerCase()} en ${fabric}, pantalon en ${trousers}, chemise ${shirt.toLowerCase()}`,
  figureGroup: "Silhouette du costume",
  detail: "Le détail",
  undo: "Annuler",
  redo: "Rétablir",
  reset: "Recommencer",
  zoomIn: "Agrandir",
  zoomOut: "Réduire",
  zoomGroup: "Loupe",
  shuffle: "Surprenez-moi",
  copyLink: "Copier le lien de cette composition",
  copied: "Lien copié",
  steps: "Étapes de la création",
  yourFigure: "Votre silhouette",
  figure: "Silhouette",
  build: "Carrure",
  skin: "Carnation",
  figureNote: (is3d: boolean) =>
    `${is3d ? "Cet aperçu" : "Ce personnage"} sert à visualiser. Vos vraies mesures sont prises par le tailleur, en 17 points.`,
  theCut: "La coupe",
  library: "La tissuthèque",
  yourFabric: "Votre tissu",
  filter: "Filtrer",
  fabricCount: (shown: number, total: number) => `${shown} / ${total} ${total > 1 ? "tissus" : "tissu"}`,
  seeAll: "Tout voir",
  chooseBook: "Choisir un livre de tissus",
  allBooks: "Tous les livres",
  color: "Couleur",
  allColors: "Toutes les couleurs",
  pattern: "Motif",
  allPatterns: "Tous les motifs",
  range: "Gamme",
  allRanges: "Toutes les gammes",
  from: (price: string) => `Dès ${price}`,
  rangeOf: (gamme: string) => `Gamme ${gamme}`,
  noMatch: "Aucun tissu ne correspond à ces critères.",
  seeAllFabrics: "Voir tous les tissus",
  theLapel: "Le revers",
  forCut: (short: string) => `Pour la coupe ${short.toLowerCase()}`,
  lapelFinish: "Finition du revers",
  blackSatin: "Satin noir",
  sameCloth: "Même tissu",
  smokingSatin: "Le smoking se porte toujours avec un revers satin.",
  theVest: "Le gilet",
  vestNote: "Avec un gilet, le costume devient un trois-pièces. Il est taillé dans le même tissu que la veste.",
  vestPreview: "Aperçu du gilet",
  twoPiece: "Costume deux pièces",
  noVestFor: (short: string) => `Le ${short.toLowerCase()} se porte sans gilet.`,
  theTrousers: "Le pantalon",
  trousersPreview: "Aperçu du pantalon",
  waist: "Taille",
  withPleats: "Avec pinces",
  noPleats: "Sans pinces",
  hem: "Bas du pantalon",
  withCuffs: "Avec revers",
  plainHem: "Ourlet simple",
  trouserFabric: "Tissu du pantalon",
  sameAsJacket: "le même que la veste",
  odd: "Dépareillé",
  shoes: "Souliers",
  theShirt: "La chemise",
  shirtCloth: "Tissu",
  plainBelow: "couleur unie ci-dessous",
  easyCare: "Facile d'entretien",
  shirtCount: (shown: number, total: number) => `${shown} / ${total} tissus`,
  shirtFabric: "Tissu de la chemise",
  orPlain: "Ou une couleur unie",
  colour: "Couleur",
  none: "aucune",
  shirtAria: (colour: string) => `Chemise ${colour.toLowerCase()}`,
  collar: "Col",
  wingNote: "Le col cassé se porte d'ordinaire avec un nœud papillon.",
  shirtButtons: "Boutons de chemise",
  shirtButtonsDefault: "nacre blanche, au choix du tailleur",
  classic: "Classiques",
  atCollar: "Au col",
  neckwear: (neck: Config["neck"]): string => (neck === "noeud" ? "Nœud" : "Cravate"),
  tieAria: (neck: Config["neck"], colour: string) => `${neck === "noeud" ? "Nœud" : "Cravate"} ${colour.toLowerCase()}`,
  theDetails: "Les détails",
  buttons: "Boutons",
  orCollection: "Ou un bouton de la collection",
  buttonFamilies: "Familles de boutons",
  collectionButtons: "Boutons de la collection",
  lining: "Doublure et pochette",
  liningAria: (colour: string) => `Doublure ${colour.toLowerCase()}`,
  name: "Nom de cette création",
  initials: "Initiales brodées à l'intérieur",
  yourSuit: "Votre costume",
  save: "Enregistrer",
  send: "Envoyer au tailleur",
  sendHelp: "L'envoi au tailleur enregistre votre création, puis vous réservez l'essayage.",
  /** Séparateur avant une valeur : « Boutons : corne noire ». */
  colon: " : ",
};

const en: typeof fr = {
  tabs: {
    tissu: "Cloth",
    coupe: "Cut",
    revers: "Lapels",
    gilet: "Waistcoat",
    pantalon: "Trousers",
    chemise: "Shirt",
    details: "Details",
    perso: "Figure",
  },
  withJacket: "With the jacket",
  withoutJacket: "Without the jacket",
  buttonAria: (name: string) => `Button ${name}`,
  noVest: "No waistcoat",
  copyFailed: "The link could not be copied.",
  saveFailed: "Your design could not be saved. Please check your connection and try again.",
  sending: "Sending to the tailor…",
  saving: "Saving…",
  saved: "Design saved",
  unsaved: "Unsaved changes",
  suitFrom: (price: string) => `Suit from ${price}`,
  priceByFabric: "Price depends on the cloth",
  preview: "Preview",
  composition: "Your design",
  lapelOf: (name: string) => `${name.toLowerCase()} lapel`,
  threePiece: "three-piece",
  tools: "Tools",
  suit3d: (cut: string, fabric: string, trousers: string, shirt: string) =>
    `3D suit: ${cut.toLowerCase()} jacket in ${fabric}, trousers in ${trousers}, ${shirt.toLowerCase()} shirt`,
  figureGroup: "Suit figure",
  detail: "The detail",
  undo: "Undo",
  redo: "Redo",
  reset: "Start again",
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  zoomGroup: "Zoom",
  shuffle: "Surprise me",
  copyLink: "Copy the link to this design",
  copied: "Link copied",
  steps: "Design steps",
  yourFigure: "Your figure",
  figure: "Figure",
  build: "Build",
  skin: "Skin tone",
  figureNote: (is3d: boolean) =>
    `${is3d ? "This preview" : "This figure"} is only a guide. Your real measurements are taken by the tailor, at 17 points.`,
  theCut: "The cut",
  library: "The cloth library",
  yourFabric: "Your cloth",
  filter: "Filter",
  fabricCount: (shown: number, total: number) => `${shown} / ${total} ${total > 1 ? "cloths" : "cloth"}`,
  seeAll: "Show all",
  chooseBook: "Choose a cloth book",
  allBooks: "All books",
  color: "Colour",
  allColors: "All colours",
  pattern: "Pattern",
  allPatterns: "All patterns",
  range: "Range",
  allRanges: "All ranges",
  from: (price: string) => `From ${price}`,
  rangeOf: (gamme: string) => `Range ${gamme}`,
  noMatch: "No cloth matches these filters.",
  seeAllFabrics: "Show all cloths",
  theLapel: "The lapels",
  forCut: (short: string) => `For the ${short.toLowerCase()} cut`,
  lapelFinish: "Lapel facing",
  blackSatin: "Black satin",
  sameCloth: "Same cloth",
  smokingSatin: "A dinner suit is always worn with satin lapels.",
  theVest: "The waistcoat",
  vestNote: "A waistcoat makes the suit a three-piece. It is cut from the same cloth as the jacket.",
  vestPreview: "Waistcoat preview",
  twoPiece: "Two-piece suit",
  noVestFor: (short: string) => `The ${short.toLowerCase()} is worn without a waistcoat.`,
  theTrousers: "The trousers",
  trousersPreview: "Trousers preview",
  waist: "Front",
  withPleats: "Pleated",
  noPleats: "Flat front",
  hem: "Trouser bottoms",
  withCuffs: "Turn-ups",
  plainHem: "Plain hem",
  trouserFabric: "Trouser cloth",
  sameAsJacket: "the same as the jacket",
  odd: "Odd trousers",
  shoes: "Shoes",
  theShirt: "The shirt",
  shirtCloth: "Cloth",
  plainBelow: "plain colour below",
  easyCare: "Easy care",
  shirtCount: (shown: number, total: number) => `${shown} / ${total} cloths`,
  shirtFabric: "Shirt cloth",
  orPlain: "Or a plain colour",
  colour: "Colour",
  none: "none",
  shirtAria: (colour: string) => `${colour} shirt`,
  collar: "Collar",
  wingNote: "A wing collar is usually worn with a bow tie.",
  shirtButtons: "Shirt buttons",
  shirtButtonsDefault: "white mother-of-pearl, chosen by the tailor",
  classic: "Classic",
  atCollar: "At the collar",
  neckwear: (neck: Config["neck"]) => (neck === "noeud" ? "Bow tie" : "Tie"),
  tieAria: (neck: Config["neck"], colour: string) => `${colour} ${neck === "noeud" ? "bow tie" : "tie"}`,
  theDetails: "The details",
  buttons: "Buttons",
  orCollection: "Or a button from the collection",
  buttonFamilies: "Button families",
  collectionButtons: "Buttons from the collection",
  lining: "Lining and pocket square",
  liningAria: (colour: string) => `${colour} lining`,
  name: "Name of this design",
  initials: "Initials embroidered inside",
  yourSuit: "Your suit",
  save: "Save",
  send: "Send to the tailor",
  sendHelp: "Sending to the tailor saves your design, then you book your fitting.",
  colon: ": ",
};

const COPY = { fr, en };

// three.js n'est chargé que si un modèle 3D est installé pour la coupe choisie.
const Suit3D = dynamic(() => import("./Suit3D").then((m) => m.Suit3D), { ssr: false });

const ZOOMS = [1, 1.6, 2.3];
const HISTORY_MAX = 50;

const ICONS = {
  undo: "M9 7 4 12l5 5M4 12h11a5 5 0 0 1 0 10h-3",
  redo: "m15 7 5 5-5 5M20 12H9a5 5 0 0 0 0 10h3",
  reset: "M4 4v6h6M20 20v-6h-6M5.5 15a7 7 0 0 0 12 2.5L20 14M4 10l2.5-3.5a7 7 0 0 1 12 2.5",
  zoomIn: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM21 21l-5-5M11 8v6M8 11h6",
  zoomOut: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM21 21l-5-5M8 11h6",
  link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  dice: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01",
  check: "m5 12 5 5 9-10",
} as const;

function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 fill-none stroke-current" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d={ICONS[name]} />
    </svg>
  );
}

/** Bouton d'outil de l'aperçu : filet fin, angles droits. */
function Tool({
  icon,
  label,
  onClick,
  disabled,
}: {
  icon: keyof typeof ICONS;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="flex size-10 cursor-pointer items-center justify-center border border-transparent text-slate transition-colors hover:border-rule hover:text-ink disabled:cursor-default disabled:opacity-25 disabled:hover:border-transparent disabled:hover:text-slate"
    >
      <Icon name={icon} />
    </button>
  );
}

const patternLabel = (pattern: string, lang: Lang) =>
  ((lang === "en" ? FABRIC_PATTERNS_EN : FABRIC_PATTERNS) as Record<string, string>)[pattern] ?? pattern;
/** Valeurs distinctes d'une liste, dans leur ordre d'apparition. */
const distinct = (values: (string | null)[]) => [...new Set(values.filter((v): v is string => Boolean(v)))];
/** Forme de base d'un revers de la collection, pour le dessin et pour les créations relues plus tard. */
const lapelShape = (style: AtelierStyle): Config["lapel"] =>
  (LAPEL_IDS as readonly string[]).includes(style.shape) ? (style.shape as Config["lapel"]) : "crante";

const on = "border-ink bg-mist text-ink";
const off = "border-rule bg-paper/60 text-body hover:border-ink/50 hover:bg-white";
const opt = (active: boolean) =>
  `min-h-11 cursor-pointer border px-[18px] text-base transition-colors ${active ? on : off}`;
const card = (active: boolean) =>
  `flex min-h-[84px] cursor-pointer flex-col gap-1.5 border px-4 py-3.5 text-left transition-colors ${active ? on : off}`;
// La sélection est un anneau en box-shadow : l'outline reste libre pour le focus clavier.
const ring = (active: boolean, idle: string) =>
  `cursor-pointer border-2 border-white ${active ? "shadow-[0_0_0_2px_var(--color-ink)]" : idle}`;
const dot = (active: boolean) => `size-11 rounded-full ${ring(active, "shadow-[0_0_0_2px_var(--color-edge)]")}`;
const groupLabel = "text-[13px] tracking-wide text-slate";

/** Luminosité perçue d'une teinte hexadécimale, de 0 à 1. */
function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
}

/**
 * Pantalon proposé avec le blazer, qui se porte dépareillé : un tissu uni de teinte neutre (gris, beige,
 * écru) qui tranche avec la veste. Le client peut en choisir un autre dans l'onglet Pantalon.
 */
function contrastTrousers(fabrics: AtelierFabric[], jacket: AtelierFabric): string | null {
  const neutral = ["Gris", "Gris clair", "Beige", "Écru", "Anthracite"];
  let best: { id: string; score: number } | null = null;
  for (const f of fabrics) {
    if (f.id === jacket.id) continue;
    const score =
      Math.abs(luminance(f.color) - luminance(jacket.color)) +
      (f.colorName && neutral.includes(f.colorName) ? 0.3 : 0) +
      (f.pattern.startsWith("uni") ? 0.2 : 0);
    if (!best || score > best.score) best = { id: f.id, score };
  }
  return best?.id ?? null;
}

function pick<T>(list: readonly T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

/** Aperçu avec ou sans la veste. */
function JacketToggle({ on, label, t, onChange }: { on: boolean; label: string; t: typeof fr; onChange: (on: boolean) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
      {[true, false].map((value) => (
        <button key={String(value)} type="button" aria-pressed={on === value} onClick={() => onChange(value)} className={`${opt(on === value)} min-h-9 px-3 text-sm`}>
          {value ? t.withJacket : t.withoutJacket}
        </button>
      ))}
    </div>
  );
}

/** Pastille ronde d'un bouton de la collection : photo détourée, sinon sa teinte. */
function ButtonDot({ b, active, t, onClick }: { b: AtelierButton; active: boolean; t: typeof fr; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={t.buttonAria(b.name)}
      title={b.name}
      aria-pressed={active}
      onClick={onClick}
      className={`${dot(active)} overflow-hidden`}
      style={{ backgroundColor: b.color }}
    >
      {b.image && <img src={b.image} alt="" loading="lazy" decoding="async" className="size-full object-cover" />}
    </button>
  );
}

export function Configurator({
  fabrics,
  shirtFabrics,
  buttons,
  lapels,
  vests,
  initial,
  creation,
  lang,
}: {
  /** Tissus en ligne, jamais vide (la page gère l'état vide). */
  fabrics: AtelierFabric[];
  /** Tissus de chemise en ligne ; vide, la chemise se choisit dans la palette de base. */
  shirtFabrics: AtelierFabric[];
  /** Boutons en ligne de la collection, toutes familles. */
  buttons: AtelierButton[];
  /** Revers et gilets en ligne de la collection. Sans gilet en ligne, l'onglet Gilet disparaît. */
  lapels: AtelierStyle[];
  vests: AtelierStyle[];
  initial: Config;
  /** Création rouverte ; `title` vide si le titre suit encore la proposition par défaut. */
  creation: { id: string; title: string } | null;
  /** Langue de l'interface ; la création enregistrée (résumé, titre par défaut) reste en français. */
  lang: Lang;
}) {
  const t = COPY[lang];
  const L = optionLabels(lang);
  const categories: Record<string, string> = lang === "en" ? BUTTON_CATEGORIES_EN : BUTTON_CATEGORIES;
  const care: Record<string, string> = lang === "en" ? CARE_OPTIONS_EN : CARE_OPTIONS;
  /** Montant au format de la langue : « 590 € » ou « €590 ». */
  const money = (cents: number) =>
    lang === "fr"
      ? euros(cents)
      : new Intl.NumberFormat(LOCALE[lang], { style: "currency", currency: "EUR", maximumFractionDigits: cents % 100 === 0 ? 0 : 2 }).format(cents / 100);
  // Historique des choix, pour annuler et rétablir.
  const [history, setHistory] = useState({ past: [] as Config[], present: initial, future: [] as Config[] });
  const config = history.present;
  const [tab, setTab] = useState<Tab>("tissu");
  const [zoom, setZoom] = useState(0);
  const [toolsOpen, setToolsOpen] = useState(false);
  // Mobile : l'aperçu se réduit quand on fait défiler les options, pour leur laisser la place.
  const [compact, setCompact] = useState(false);
  useEffect(() => setCompact(false), [tab]);
  const [showFilters, setShowFilters] = useState(false);
  const [copied, setCopied] = useState(false);
  const [book, setBook] = useState("tous");
  const [color, setColor] = useState("");
  const [pattern, setPattern] = useState("");
  const [gamme, setGamme] = useState("");
  const [easyCare, setEasyCare] = useState(false);
  // Aperçu seulement, sans effet sur la création : la veste s'ôte pour bien voir le gilet (sur demande)
  // ou le pantalon (d'office : taille, pinces et tombé ne se voient que veste ouverte).
  const [jacketOn, setJacketOn] = useState({ gilet: true, pantalon: false });
  const [buttonFamily, setButtonFamily] = useState<string>(JACKET_BUTTON_CATEGORIES[0]);
  const [title, setTitle] = useState(creation?.title ?? "");
  const [creationId, setCreationId] = useState(creation?.id ?? null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [pending, startTransition] = useTransition();

  // Photographie de ce qui a été enregistré, pour signaler les modifications en attente.
  const snapshot = JSON.stringify([config, title]);
  const [savedSnapshot, setSavedSnapshot] = useState(creation ? snapshot : null);

  const fabric = fabrics.find((f) => f.id === config.fabricId) ?? fabrics[0];
  // Recliquer sur l'option déjà choisie n'ajoute pas d'étape à l'historique.
  const set = (patch: Partial<Config>) =>
    setHistory((h) =>
      (Object.keys(patch) as (keyof Config)[]).every((k) => Object.is(h.present[k], patch[k]))
        ? h
        : { past: [...h.past, h.present].slice(-HISTORY_MAX), present: { ...h.present, ...patch }, future: [] },
    );
  const undo = () =>
    setHistory((h) =>
      h.past.length ? { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future] } : h,
    );
  const redo = () =>
    setHistory((h) =>
      h.future.length ? { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) } : h,
    );
  // Les filtres proposent ce qui existe dans le livre choisi, et se combinent.
  const books = distinct(fabrics.map((f) => f.book));
  const inBook = fabrics.filter((f) => book === "tous" || f.book === book);
  const colors = distinct(inBook.map((f) => f.colorName));
  const patterns = distinct(inBook.map((f) => f.pattern));
  const gammes = distinct(inBook.map((f) => f.gamme));
  const shown = inBook.filter(
    (f) => (!color || f.colorName === color) && (!pattern || f.pattern === pattern) && (!gamme || f.gamme === gamme),
  );
  const filtered = shown.length !== fabrics.length;
  const activeFilters = [book !== "tous", color, pattern, gamme].filter(Boolean).length;
  function resetFilters() {
    setBook("tous");
    setColor("");
    setPattern("");
    setGamme("");
  }

  const lapel = resolveLapel(config, lapels);
  const vest = resolveVest(config, vests);
  // Pantalon dépareillé : seulement s'il est dans un autre tissu encore en ligne.
  const trouserFabric =
    config.trouserFabricId && config.trouserFabricId !== fabric.id
      ? (fabrics.find((f) => f.id === config.trouserFabricId) ?? null)
      : null;
  const shirtFabric = shirtFabrics.find((f) => f.id === config.shirtFabric) ?? null;
  const jacketButtons = buttons.filter((b) => (JACKET_BUTTON_CATEGORIES as readonly string[]).includes(b.category));
  const shirtButtons = buttons.filter((b) => b.category === "chemise");
  const button = jacketButtons.find((b) => b.id === config.button) ?? null;
  const shirtButton = shirtButtons.find((b) => b.id === config.shirtButton) ?? null;
  const buttonFamilies = JACKET_BUTTON_CATEGORIES.filter((c) => jacketButtons.some((b) => b.category === c));
  const shownShirts = shirtFabrics.filter((f) => !easyCare || (f.care?.length ?? 0) > 0);
  const supplies = { shirtFabric, button, shirtButton };
  const summary = summarize(config, fabric, { lapel, vest, trouserFabric, ...supplies }, lang);
  const tabs = TABS.filter((id) => id !== "gilet" || vests.length > 0);
  // Les onglets du haut du corps rapprochent la vue sur le buste.
  const closeUp = tab === "revers" || tab === "gilet" || tab === "chemise";
  // Modèle 3D selon la silhouette et la coupe ; sans modèle, l'aperçu dessiné.
  const model3d = model3dFor(config.cut, config.sex);
  // La 3D ne sait pas tout montrer (forme et largeur du revers, modèle de gilet, col, pinces) :
  // sur ces onglets, le croquis du détail s'affiche en médaillon et suit chaque choix.
  const inset = Boolean(model3d) && (["revers", "gilet", "chemise", "pantalon", "details"] as Tab[]).includes(tab);
  const drawn = (
    <JacketPreview
      full
      config={config}
      fabric={fabric}
      trouserFabric={trouserFabric}
      lapel={lapel}
      vest={vest}
      {...supplies}
      className="h-full w-auto max-w-full py-2 transition-transform duration-500 ease-out motion-reduce:transition-none"
      style={{
        transform: `scale(${ZOOMS[zoom] * (closeUp ? 1.9 : 1)})`,
        transformOrigin: closeUp ? "50% 14%" : tab === "pantalon" ? "50% 70%" : "50% 28%",
      }}
    />
  );

  const tabValues: Record<Tab, string> = {
    perso: `${L.sexes[config.sex]}, ${L.builds[config.build].toLowerCase()}`,
    coupe: L.cuts[config.cut].label,
    tissu: fabric.name,
    revers: lapel?.name ?? "",
    gilet: vest?.name ?? t.noVest,
    pantalon: L.trousers[config.trouser].label,
    chemise: shirtFabric?.name ?? L.shirts[config.shirt],
    details: button?.name ?? L.buttons[config.btn],
  };

  function shuffle() {
    resetFilters();
    const cut = pick(CUT_IDS);
    const randomLapel = pick(lapels.filter((s) => isCompatible(s, cut)));
    set({
      fabricId: pick(fabrics).id,
      cut,
      lapelStyle: randomLapel?.id,
      lapel: randomLapel ? lapelShape(randomLapel) : pick(LAPEL_IDS),
      btn: pick(BUTTON_IDS),
      lining: Math.floor(Math.random() * LININGS.length),
      neck: pick(NECK_IDS),
      trouser: pick(TROUSER_IDS),
      pleats: Math.random() < 0.4,
      cuffs: Math.random() < 0.3,
      shirt: Math.floor(Math.random() * SHIRTS.length),
      tie: Math.floor(Math.random() * TIES.length),
      shoes: pick(SHOE_IDS),
      shirtFabric: shirtFabrics.length && Math.random() < 0.6 ? pick(shirtFabrics).id : null,
      button: jacketButtons.length && Math.random() < 0.6 ? pick(jacketButtons).id : null,
    });
  }

  /** Lien qui rouvre l'atelier sur cette composition, à garder ou à envoyer à un proche. */
  async function copyLink() {
    // Toute la composition, comme à l'enregistrement : tissus et styles par leur identifiant public.
    const query = shareQuery({
      ...config,
      fabricId: fabric.id,
      trouserFabricId: trouserFabric?.id ?? null,
      lapelStyle: lapel?.id,
      lapel: lapel ? lapelShape(lapel) : config.lapel,
      vest: vest?.id ?? null,
      shirtFabric: shirtFabric?.id ?? null,
      button: button?.id ?? null,
      shirtButton: shirtButton?.id ?? null,
    });
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${href(lang, "/atelier")}?${query}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setError(t.copyFailed);
    }
  }

  function save(send: boolean) {
    setError(null);
    setSending(send);
    startTransition(async () => {
      try {
        const result = await saveCreation({
          id: creationId ?? undefined,
          title,
          // Ce qui est enregistré est ce qui est affiché : revers et gilet réellement retenus pour cette coupe.
          config: {
            ...config,
            fabricId: fabric.id,
            trouserFabricId: trouserFabric?.id ?? null,
            lapelStyle: lapel?.id,
            lapel: lapel ? lapelShape(lapel) : config.lapel,
            vest: vest?.id ?? null,
            shirtFabric: shirtFabric?.id ?? null,
            button: button?.id ?? null,
            shirtButton: shirtButton?.id ?? null,
          },
          send,
          lang,
        });
        if (!result.ok) return setError(result.error);
        setCreationId(result.id);
        setSavedSnapshot(snapshot);
        // Un rechargement de la page rouvre la création enregistrée.
        window.history.replaceState(null, "", `${href(lang, "/atelier")}?creation=${result.id}`);
      } catch (e) {
        unstable_rethrow(e); // laisse passer la redirection vers la prise de rendez-vous
        setError(t.saveFailed);
      }
    });
  }

  const status = pending
    ? sending
      ? t.sending
      : t.saving
    : savedSnapshot === snapshot
      ? t.saved
      : creationId
        ? t.unsaved
        : "";

  const price = fabric.priceCents != null ? t.suitFrom(money(fabric.priceCents)) : t.priceByFabric;

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-paper text-ink lg:grid lg:grid-cols-[minmax(0,1.2fr)_minmax(400px,0.95fr)] lg:grid-rows-[minmax(0,1fr)]">
      <section
        aria-label={t.preview}
        className={`relative flex ${compact ? "h-[24svh] min-h-40" : "h-[38svh] min-h-48"} shrink-0 flex-col border-b border-rule text-ink transition-[height] duration-300 motion-reduce:transition-none lg:h-auto lg:min-h-0 lg:border-0`}
        style={{
          background:
            "radial-gradient(ellipse 70% 55% at 50% 42%, #fffef9 0%, #f7f3ec 48%, #eee8de 100%)",
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            background:
              "radial-gradient(ellipse 55% 70% at 50% 55%, transparent 40%, rgba(23,33,43,0.06) 100%)",
          }}
        />
        <div className={`relative z-1 flex items-start justify-between gap-4 px-4 pt-3 lg:px-8 lg:pt-5 ${compact ? "max-lg:hidden" : ""}`}>
          <div className="min-w-0">
            <p className="eyebrow mb-1 text-slate">{t.composition}</p>
            <p className="truncate font-serif text-xl leading-tight lg:text-[1.85rem]">{fabric.name}</p>
            <p className="mt-0.5 truncate text-sm text-slate lg:text-[15px]">
              {[L.cuts[config.cut].label, lapel ? t.lapelOf(lapel.name) : null, vest ? t.threePiece : null]
                .filter(Boolean)
                .join(", ")}
            </p>
          </div>
          <button
            type="button"
            aria-controls="outils-apercu"
            aria-expanded={toolsOpen}
            onClick={() => setToolsOpen(!toolsOpen)}
            className="min-h-11 shrink-0 px-1 text-sm underline underline-offset-4 lg:hidden"
          >
            {t.tools}
          </button>
          <div className="hidden w-52 shrink-0 flex-col gap-2.5 xl:flex">
            {stats(config, fabric, lang).map((s) => (
              <div key={s.label} className="flex items-center gap-3 text-[12px] tracking-wide text-slate">
                <span className="w-[4.5rem]">{s.label}</span>
                <div className="h-px flex-1 bg-rule">
                  <div className="h-px bg-ink/80" style={{ width: `${s.value * 20}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="relative z-1 flex min-h-0 flex-1 items-center justify-center overflow-hidden px-3">
          {tab === "perso" && !model3d ? (
            <Figure
              config={config}
              fabric={fabric}
              lapel={lapel}
              vest={vest}
              shirtFabric={shirtFabric}
              lang={lang}
              className="h-full max-h-190 w-auto max-w-full py-2"
              style={{ transform: `scale(${ZOOMS[zoom]})`, transformOrigin: "50% 28%" }}
            />
          ) : model3d ? (
            <Suit3D
              key={model3d.file}
              model={model3d}
              config={config}
              fabric={fabric}
              trouserFabric={trouserFabric}
              hasVest={Boolean(vest)}
              lapel={lapel}
              lapelMinCm={Math.min(...lapels.filter((s) => isCompatible(s, config.cut) && s.widthCm).map((s) => s.widthCm!))}
              vest={vest}
              shirtFabric={shirtFabric}
              button={button}
              shirtButton={shirtButton}
              hideJacket={(tab === "gilet" && Boolean(vest) && !jacketOn.gilet) || (tab === "pantalon" && !jacketOn.pantalon)}
              focus={tab === "revers" ? "revers" : closeUp ? "haut" : "ensemble"}
              zoom={ZOOMS[zoom]}
              label={t.suit3d(L.cuts[config.cut].label, fabric.name, (trouserFabric ?? fabric).name, shirtFabric?.name ?? L.shirts[config.shirt])}
              lang={lang}
              className="h-full w-full"
              fallback={drawn}
            />
          ) : (
            drawn
          )}
          {/* Passage direct d'une silhouette à l'autre, sans ouvrir l'onglet Silhouette. */}
          <div
            role="group"
            aria-label={t.figureGroup}
            className="absolute bottom-8 left-3 z-2 flex border border-rule bg-paper/90 lg:bottom-3 lg:left-6"
          >
            {SEX_IDS.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={config.sex === id}
                onClick={() => set({ sex: id })}
                className={`min-h-10 cursor-pointer px-3.5 text-sm transition-colors ${
                  config.sex === id ? "bg-ink text-white" : "text-slate hover:text-ink"
                }`}
              >
                {L.sexes[id]}
              </button>
            ))}
          </div>
          {/* Loupe sur mobile : sur grand écran, ces boutons sont dans la barre d'outils. */}
          <div role="group" aria-label={t.zoomGroup} className="absolute right-3 bottom-8 z-2 flex flex-col border border-rule bg-paper/90 lg:hidden">
            <Tool icon="zoomIn" label={t.zoomIn} onClick={() => setZoom((z) => z + 1)} disabled={zoom === ZOOMS.length - 1} />
            <Tool icon="zoomOut" label={t.zoomOut} onClick={() => setZoom((z) => z - 1)} disabled={zoom === 0} />
          </div>
          {inset && (
            <figure className="pointer-events-none absolute top-2 left-3 z-2 flex aspect-[5/7] h-[58%] max-h-80 flex-col overflow-hidden rounded-sm border border-rule bg-[#f7f3ec]/95 shadow-sm lg:left-6">
              <figcaption className="eyebrow px-2 pt-1.5 text-[10px] text-slate">{t.detail}</figcaption>
              <div className="min-h-0 flex-1 overflow-hidden">
                <JacketPreview
                  decorative
                  detail={tab === "revers" || tab === "chemise"}
                  full={tab === "pantalon"}
                  config={config}
                  fabric={fabric}
                  trouserFabric={trouserFabric}
                  lapel={lapel}
                  vest={vest}
                  {...supplies}
                  className="h-full w-full"
                  style={tab === "pantalon" ? { transform: "scale(1.5)", transformOrigin: "50% 96%" } : undefined}
                />
              </div>
            </figure>
          )}
        </div>
        <div
          id="outils-apercu"
          className={`${toolsOpen ? "flex" : "hidden"} absolute inset-x-0 bottom-0 z-10 flex-wrap items-center justify-center gap-0.5 border-t border-rule/60 bg-[#f7f3ec]/92 backdrop-blur-sm lg:relative lg:inset-auto lg:z-1 lg:flex lg:border-0 lg:bg-transparent lg:pb-3 lg:backdrop-blur-none`}
        >
          <Tool icon="undo" label={t.undo} onClick={undo} disabled={history.past.length === 0} />
          <Tool icon="redo" label={t.redo} onClick={redo} disabled={history.future.length === 0} />
          <Tool icon="reset" label={t.reset} onClick={() => set(initial)} />
          <Tool icon="zoomIn" label={t.zoomIn} onClick={() => setZoom((z) => z + 1)} disabled={zoom === ZOOMS.length - 1} />
          <Tool icon="zoomOut" label={t.zoomOut} onClick={() => setZoom((z) => z - 1)} disabled={zoom === 0} />
          <Tool icon="dice" label={t.shuffle} onClick={shuffle} />
          <Tool icon={copied ? "check" : "link"} label={t.copyLink} onClick={copyLink} />
          <span role="status" className="absolute right-2 bottom-full rounded-sm bg-paper px-2 text-sm text-slate empty:hidden">
            {copied ? t.copied : ""}
          </span>
        </div>
      </section>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col border-rule bg-[#fbfaf7] lg:border-l">
        <nav aria-label={t.steps} className="flex shrink-0 overflow-x-auto border-b border-rule px-1.5 scrollbar-thin">
          {tabs.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={tab === id}
              title={tabValues[id]}
              onClick={() => {
                setTab(id);
                setZoom(0);
              }}
              className={`min-h-12 shrink-0 cursor-pointer border-b-2 px-3 text-[13px] tracking-wide transition-colors ${
                tab === id ? "border-ink font-medium text-ink" : "border-transparent text-slate hover:text-ink"
              }`}
            >
              {t.tabs[id]}
            </button>
          ))}
        </nav>

        <div className="flex min-h-0 flex-1 flex-col">
          <section
            key={tab}
            onScroll={(e) => {
              const y = e.currentTarget.scrollTop;
              if (y > 40 && !compact) setCompact(true);
              else if (y < 8 && compact) setCompact(false);
            }}
            className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-4 py-2 scrollbar-thin sm:gap-5 lg:p-6"
          >
            {tab === "perso" && (
              <>
                <h2 className="text-3xl">{t.yourFigure}</h2>
                <div className="flex flex-col gap-2.5">
                  <p className={groupLabel}>{t.figure}</p>
                  <div className="flex flex-wrap gap-2">
                    {SEX_IDS.map((id) => (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={config.sex === id}
                        onClick={() => set({ sex: id })}
                        className={opt(config.sex === id)}
                      >
                        {L.sexes[id]}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col gap-2.5">
                  <p className={groupLabel}>{t.build}</p>
                  <div className="flex flex-wrap gap-2">
                    {BUILDS.map((key, i) => (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={config.build === i}
                        onClick={() => set({ build: i })}
                        className={opt(config.build === i)}
                      >
                        {L.builds[i]}
                      </button>
                    ))}
                  </div>
                </div>
                {!model3d && (
                  <div className="flex flex-col gap-2.5">
                    <p className={groupLabel}>{t.skin}</p>
                    <div className="flex flex-wrap gap-2.5">
                      {SKINS.map((s, i) => (
                        <button
                          key={s.label}
                          type="button"
                          aria-label={L.skins[i]}
                          title={L.skins[i]}
                          aria-pressed={config.skin === i}
                          onClick={() => set({ skin: i })}
                          className={dot(config.skin === i)}
                          style={{ backgroundColor: s.color }}
                        />
                      ))}
                    </div>
                  </div>
                )}
                <p className="text-[15px] leading-relaxed text-slate">
                  {t.figureNote(Boolean(model3d))}
                </p>
              </>
            )}

            {tab === "coupe" && (
              <>
                <h2 className="text-3xl ">{t.theCut}</h2>
                <div className="grid grid-cols-2 gap-3">
                  {CUT_IDS.map((id) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={config.cut === id}
                      onClick={() =>
                        set(
                          id === "blazer" && !config.trouserFabricId
                            ? { cut: id, trouserFabricId: contrastTrousers(fabrics, fabric) }
                            : { cut: id },
                        )
                      }
                      className={card(config.cut === id)}
                    >
                      <span className="flex w-full justify-center bg-paper py-2 text-ink/85">
                        <Croquis cut={id} className="h-24 w-auto" />
                      </span>
                      <span className="text-lg font-medium">{L.cuts[id].label}</span>
                      <span className="text-sm opacity-85">{L.cuts[id].desc}</span>
                    </button>
                  ))}
                </div>
              </>
            )}

            {tab === "tissu" && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <div>
                    <p className="eyebrow mb-2 hidden text-slate sm:block">{t.library}</p>
                    <h2 className="text-2xl sm:text-3xl">{t.yourFabric}</h2>
                  </div>
                  <button
                    type="button"
                    aria-expanded={showFilters}
                    onClick={() => setShowFilters((v) => !v)}
                    className="min-h-11 cursor-pointer text-base text-ink underline underline-offset-4"
                  >
                    {t.filter}{activeFilters ? ` (${activeFilters})` : ""}
                  </button>
                </div>
                <p className={groupLabel} role="status">
                  {t.fabricCount(shown.length, fabrics.length)}
                  {filtered ? (
                    <>
                      {" "}
                      <button type="button" onClick={resetFilters} className="cursor-pointer text-ink underline underline-offset-4">
                        {t.seeAll}
                      </button>
                    </>
                  ) : null}
                </p>
                {showFilters && (
                  <div className="flex flex-col gap-3 border border-rule bg-paper p-3">
                    {books.length > 1 && (
                      <div className="flex flex-wrap gap-2" role="group" aria-label={t.chooseBook}>
                        {["tous", ...books].map((id) => (
                          <button
                            key={id}
                            type="button"
                            aria-pressed={book === id}
                            onClick={() => setBook(id)}
                            className={opt(book === id)}
                          >
                            {id === "tous" ? t.allBooks : id}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {(
                        [
                          [t.color, t.allColors, color, setColor, colors.map((c) => [c, colorLabel(c, lang)])],
                          [t.pattern, t.allPatterns, pattern, setPattern, patterns.map((p) => [p, patternLabel(p, lang)])],
                          [t.range, t.allRanges, gamme, setGamme, gammes.map((g) => [g, g])],
                        ] as const
                      ).map(([label, all, value, setValue, options]) => (
                        <select
                          key={label}
                          aria-label={label}
                          value={value}
                          onChange={(e) => setValue(e.target.value)}
                          disabled={options.length < 2 && !value}
                          className="h-11 min-w-0 border border-field bg-white px-3 text-base text-ink disabled:opacity-50"
                        >
                          <option value="">{all}</option>
                          {options.map(([id, text]) => (
                            <option key={id} value={id}>
                              {text}
                            </option>
                          ))}
                        </select>
                      ))}
                    </div>
                  </div>
                )}
                {shown.length > 0 ? (
                  <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3">
                    {shown.map((f) => {
                      const active = fabric.id === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          aria-label={f.name}
                          aria-pressed={active}
                          onClick={() => set({ fabricId: f.id })}
                          className={`group flex cursor-pointer flex-col gap-2 border p-1.5 text-left [contain-intrinsic-size:auto_180px] [content-visibility:auto] ${
                            active ? "border-ink bg-paper" : "border-rule hover:border-edge"
                          }`}
                        >
                          <span
                            className="relative block aspect-video w-full overflow-hidden"
                            style={f.image ? { backgroundColor: f.color } : fabricSwatchStyle(f.color, f.pattern)}
                          >
                            {f.image && (
                              <Image
                                src={f.image}
                                alt=""
                                fill
                                sizes="(min-width: 1024px) 16vw, (min-width: 640px) 32vw, 48vw"
                                loading="lazy"
                                unoptimized
                                className="object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
                              />
                            )}
                            {active && (
                              <span className="absolute left-2 top-2 flex size-6 items-center justify-center rounded-full bg-gold text-ink">
                                <Icon name="check" />
                              </span>
                            )}
                          </span>
                          <span className="flex flex-col gap-0.5 px-1 pb-1">
                            <span className="text-[15px] leading-snug text-ink">{f.name}</span>
                            <span className="text-[13px] text-slate">
                              {f.priceCents != null ? t.from(money(f.priceCents)) : t.rangeOf(f.gamme)}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-col items-start gap-3">
                    <p className={groupLabel}>{t.noMatch}</p>
                    <button type="button" onClick={resetFilters} className={opt(false)}>
                      {t.seeAllFabrics}
                    </button>
                  </div>
                )}
              </>
            )}

            {tab === "revers" && (
              <>
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <h2 className="text-3xl ">{t.theLapel}</h2>
                  <p className={groupLabel}>{t.forCut(L.cuts[config.cut].short)}</p>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {lapels
                    .filter((s) => isCompatible(s, config.cut))
                    .map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        aria-pressed={lapel?.id === s.id}
                        onClick={() => set({ lapelStyle: s.id, lapel: lapelShape(s) })}
                        className={card(lapel?.id === s.id)}
                      >
                        <span className="flex w-full justify-center overflow-hidden bg-paper py-2 text-ink/85">
                          <Croquis
                            cut={config.cut}
                            lapel={lapelShape(s)}
                            lapelWidth={s.widthCm ?? 9}
                            className="h-24 w-auto"
                          />
                        </span>
                        <span className="text-lg font-medium">{s.name}</span>
                        <span className="text-sm opacity-85">
                          {[s.description, widthLabel(s.widthCm, lang)].filter(Boolean).join(", ")}
                        </span>
                      </button>
                    ))}
                </div>
                <div className="flex flex-col gap-2.5">
                  <p className={groupLabel}>{t.lapelFinish}</p>
                  <div className="flex flex-wrap gap-2">
                    {[false, true].map((satin) => (
                      <button
                        key={String(satin)}
                        type="button"
                        aria-pressed={config.satin === satin}
                        onClick={() => set({ satin })}
                        className={opt(config.satin === satin)}
                      >
                        {satin ? t.blackSatin : t.sameCloth}
                      </button>
                    ))}
                  </div>
                  {config.cut === "smoking" && !config.satin && (
                    <p className={groupLabel}>{t.smokingSatin}</p>
                  )}
                </div>
              </>
            )}

            {tab === "gilet" && (
              <>
                <h2 className="text-3xl ">{t.theVest}</h2>
                <p className={groupLabel}>
                  {t.vestNote}
                </p>
                {vest && model3d && <JacketToggle on={jacketOn.gilet} label={t.vestPreview} t={t} onChange={(on) => setJacketOn((j) => ({ ...j, gilet: on }))} />}
                {vests.some((s) => isCompatible(s, config.cut)) ? (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <button type="button" aria-pressed={!vest} onClick={() => set({ vest: null })} className={card(!vest)}>
                      <span className="text-lg font-medium">{t.noVest}</span>
                      <span className="text-sm opacity-85">{t.twoPiece}</span>
                    </button>
                    {vests
                      .filter((s) => isCompatible(s, config.cut))
                      .map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          aria-pressed={vest?.id === s.id}
                          onClick={() => set({ vest: s.id })}
                          className={card(vest?.id === s.id)}
                        >
                          <span className="text-lg font-medium">{s.name}</span>
                          <span className="text-sm opacity-85">{s.description}</span>
                        </button>
                      ))}
                  </div>
                ) : (
                  <p className={groupLabel}>{t.noVestFor(L.cuts[config.cut].short)}</p>
                )}
              </>
            )}

            {tab === "pantalon" && (
              <>
                <h2 className="text-3xl">{t.theTrousers}</h2>
                {model3d && <JacketToggle on={jacketOn.pantalon} label={t.trousersPreview} t={t} onChange={(on) => setJacketOn((j) => ({ ...j, pantalon: on }))} />}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {TROUSER_IDS.map((id) => (
                    <button key={id} type="button" aria-pressed={config.trouser === id} onClick={() => set({ trouser: id })} className={card(config.trouser === id)}>
                      <span className="text-lg font-medium">{L.trousers[id].label}</span>
                      <span className="text-sm opacity-85">{L.trousers[id].desc}</span>
                    </button>
                  ))}
                </div>
                <div className="flex flex-col gap-2.5">
                  <p className={groupLabel}>{t.waist}</p>
                  <div className="flex flex-wrap gap-2">
                    {[false, true].map((pleats) => (
                      <button key={String(pleats)} type="button" aria-pressed={config.pleats === pleats} onClick={() => set({ pleats })} className={opt(config.pleats === pleats)}>
                        {pleats ? t.withPleats : t.noPleats}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col gap-2.5">
                  <p className={groupLabel}>{t.hem}</p>
                  <div className="flex flex-wrap gap-2">
                    {[false, true].map((cuffs) => (
                      <button key={String(cuffs)} type="button" aria-pressed={config.cuffs === cuffs} onClick={() => set({ cuffs })} className={opt(config.cuffs === cuffs)}>
                        {cuffs ? t.withCuffs : t.plainHem}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col gap-2.5">
                  <p className={groupLabel}>
                    {t.trouserFabric}
                    {t.colon}
                    <span className="text-ink">{trouserFabric ? trouserFabric.name : t.sameAsJacket}</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" aria-pressed={!trouserFabric} onClick={() => set({ trouserFabricId: null })} className={opt(!trouserFabric)}>
                      {t.sameCloth}
                    </button>
                    <button
                      type="button"
                      aria-pressed={Boolean(trouserFabric)}
                      onClick={() => set({ trouserFabricId: trouserFabric?.id ?? fabrics.find((f) => f.id !== fabric.id)?.id ?? null })}
                      className={opt(Boolean(trouserFabric))}
                    >
                      {t.odd}
                    </button>
                  </div>
                  {trouserFabric && (
                    <div className="grid max-h-64 grid-cols-6 gap-2 overflow-y-auto border border-rule bg-paper p-2 sm:grid-cols-8" role="group" aria-label={t.trouserFabric}>
                      {fabrics
                        .filter((f) => f.id !== fabric.id)
                        .map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            aria-label={f.name}
                            title={f.name}
                            aria-pressed={trouserFabric.id === f.id}
                            onClick={() => set({ trouserFabricId: f.id })}
                            className={`aspect-square ${ring(trouserFabric.id === f.id, "shadow-[0_0_0_1px_var(--color-rule)]")}`}
                            style={f.image ? { backgroundImage: `url(${f.image})`, backgroundSize: "cover", backgroundColor: f.color } : fabricSwatchStyle(f.color, f.pattern)}
                          />
                        ))}
                    </div>
                  )}
                </div>
                <div className="flex flex-col gap-2.5">
                  <p className={groupLabel}>{t.shoes}</p>
                  <div className="flex flex-wrap gap-2">
                    {SHOE_IDS.map((id) => (
                      <button key={id} type="button" aria-pressed={config.shoes === id} onClick={() => set({ shoes: id })} className={`${opt(config.shoes === id)} flex items-center gap-2.5`}>
                        <span aria-hidden="true" className="size-4 rounded-full" style={{ backgroundColor: SHOES[id].color }} />
                        {L.shoes[id]}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {tab === "chemise" && (
              <>
                <h2 className="text-3xl">{t.theShirt}</h2>
                {shirtFabrics.length > 0 && (
                  <div className="flex flex-col gap-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className={groupLabel}>
                        {t.shirtCloth}
                        {t.colon}
                        <span className="text-ink">{shirtFabric ? shirtFabric.name : t.plainBelow}</span>
                      </p>
                      {shirtFabrics.some((f) => f.care?.length) && (
                        <button
                          type="button"
                          aria-pressed={easyCare}
                          onClick={() => setEasyCare((v) => !v)}
                          title={Object.values(care).join(", ")}
                          className={`${opt(easyCare)} min-h-9 px-3 text-sm`}
                        >
                          {t.easyCare}
                        </button>
                      )}
                    </div>
                    <p className={groupLabel} role="status">
                      {t.shirtCount(shownShirts.length, shirtFabrics.length)}
                    </p>
                    <div className="grid max-h-80 grid-cols-4 gap-2 overflow-y-auto border border-rule bg-paper p-2 sm:grid-cols-6" role="group" aria-label={t.shirtFabric}>
                      {shownShirts.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          aria-label={f.name}
                          title={f.care?.length ? `${f.name} (${f.care.map((c) => care[c] ?? c).join(", ").toLowerCase()})` : f.name}
                          aria-pressed={shirtFabric?.id === f.id}
                          onClick={() => set({ shirtFabric: f.id })}
                          className={`relative aspect-square overflow-hidden ${ring(shirtFabric?.id === f.id, "shadow-[0_0_0_1px_var(--color-rule)]")}`}
                          style={{ backgroundColor: f.color }}
                        >
                          {f.image && <img src={f.image} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div className="flex flex-col gap-2.5">
                  <p className={groupLabel}>
                    {shirtFabrics.length > 0 ? t.orPlain : t.colour}
                    {t.colon}
                    <span className="text-ink">{shirtFabric ? t.none : L.shirts[config.shirt].toLowerCase()}</span>
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    {SHIRTS.map((c, i) => (
                      <button
                        key={c.label}
                        type="button"
                        aria-label={t.shirtAria(L.shirts[i])}
                        title={L.shirts[i]}
                        aria-pressed={!shirtFabric && config.shirt === i}
                        onClick={() => set({ shirt: i, shirtFabric: null })}
                        className={dot(!shirtFabric && config.shirt === i)}
                        style={
                          c.stripe
                            ? { background: `repeating-linear-gradient(90deg, ${c.stripe} 0 1.5px, ${c.color} 1.5px 6px)` }
                            : { backgroundColor: c.color }
                        }
                      />
                    ))}
                  </div>
                </div>
                <div className="flex flex-col gap-2.5">
                  <p className={groupLabel}>{t.collar}</p>
                  <div className="flex flex-wrap gap-2">
                    {COLLAR_IDS.map((id) => (
                      <button key={id} type="button" aria-pressed={config.collar === id} onClick={() => set({ collar: id })} className={opt(config.collar === id)}>
                        {L.collars[id]}
                      </button>
                    ))}
                  </div>
                  {config.collar === "casse" && config.neck !== "noeud" && (
                    <p className={groupLabel}>{t.wingNote}</p>
                  )}
                </div>
                {shirtButtons.length > 0 && (
                  <div className="flex flex-col gap-2.5">
                    <p className={groupLabel}>
                      {t.shirtButtons}
                      {t.colon}
                      <span className="text-ink">{shirtButton ? shirtButton.name : t.shirtButtonsDefault}</span>
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        aria-pressed={!shirtButton}
                        onClick={() => set({ shirtButton: null })}
                        className={`${opt(!shirtButton)} min-h-11 px-3 text-sm`}
                      >
                        {t.classic}
                      </button>
                      {shirtButtons.map((b) => (
                        <ButtonDot key={b.id} b={b} t={t} active={shirtButton?.id === b.id} onClick={() => set({ shirtButton: b.id })} />
                      ))}
                    </div>
                  </div>
                )}
                <div className="flex flex-col gap-2.5">
                  <p className={groupLabel}>{t.atCollar}</p>
                  <div className="flex flex-wrap gap-2">
                    {NECK_IDS.map((id) => (
                      <button key={id} type="button" aria-pressed={config.neck === id} onClick={() => set({ neck: id })} className={opt(config.neck === id)}>
                        {L.necks[id]}
                      </button>
                    ))}
                  </div>
                </div>
                {config.neck !== "ouvert" && (
                  <div className="flex flex-col gap-2.5">
                    <p className={groupLabel}>
                      {t.neckwear(config.neck)}
                      {t.colon}
                      <span className="text-ink">{L.ties[config.tie].toLowerCase()}</span>
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      {TIES.map((tie, i) => (
                        <button
                          key={tie.label}
                          type="button"
                          aria-label={t.tieAria(config.neck, L.ties[i])}
                          title={L.ties[i]}
                          aria-pressed={config.tie === i}
                          onClick={() => set({ tie: i })}
                          className={dot(config.tie === i)}
                          style={{ backgroundColor: tie.color }}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            {tab === "details" && (
              <>
                <h2 className="text-3xl ">{t.theDetails}</h2>
                <div className="flex flex-col gap-2.5">
                  <p className={groupLabel}>
                    {t.buttons}
                    {t.colon}
                    <span className="text-ink">{(button?.name ?? L.buttons[config.btn]).toLowerCase()}</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {BUTTON_IDS.map((id) => (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={!button && config.btn === id}
                        onClick={() => set({ btn: id, button: null })}
                        className={opt(!button && config.btn === id)}
                      >
                        {L.buttons[id]}
                      </button>
                    ))}
                  </div>
                </div>
                {buttonFamilies.length > 0 && (
                  <div className="flex flex-col gap-2.5">
                    <p className={groupLabel}>{t.orCollection}</p>
                    {buttonFamilies.length > 1 && (
                      <div className="flex gap-1 border-b border-rule" role="tablist" aria-label={t.buttonFamilies}>
                        {buttonFamilies.map((c) => (
                          <button
                            key={c}
                            type="button"
                            role="tab"
                            aria-selected={buttonFamily === c}
                            onClick={() => setButtonFamily(c)}
                            className={`min-h-11 cursor-pointer border-b-2 px-3 text-sm ${
                              buttonFamily === c ? "border-ink text-ink" : "border-transparent text-slate hover:text-ink"
                            }`}
                          >
                            {categories[c] ?? c}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2.5" role="group" aria-label={t.collectionButtons}>
                      {jacketButtons
                        .filter((b) => b.category === (buttonFamilies.includes(buttonFamily as never) ? buttonFamily : buttonFamilies[0]))
                        .map((b) => (
                          <ButtonDot key={b.id} b={b} t={t} active={button?.id === b.id} onClick={() => set({ button: b.id })} />
                        ))}
                    </div>
                  </div>
                )}
                <div className="flex flex-col gap-2.5">
                  <p className={groupLabel}>
                    {t.lining}
                    {t.colon}
                    <span className="text-ink">{L.linings[config.lining].toLowerCase()}</span>
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    {LININGS.map((l, i) => (
                      <button
                        key={l.label}
                        type="button"
                        aria-label={t.liningAria(L.linings[i])}
                        title={L.linings[i]}
                        aria-pressed={config.lining === i}
                        onClick={() => set({ lining: i })}
                        className={dot(config.lining === i)}
                        style={{ backgroundColor: l.color }}
                      />
                    ))}
                  </div>
                </div>
                <label className={`flex max-w-md flex-col gap-2 ${groupLabel}`}>
                  {t.name}
                  <input
                    type="text"
                    maxLength={TITLE_MAX}
                    autoComplete="off"
                    value={title}
                    placeholder={defaultTitle(config, fabric, lang)}
                    onChange={(e) => setTitle(e.target.value)}
                    className="field"
                  />
                </label>
                <label className={`flex max-w-55 flex-col gap-2 ${groupLabel}`}>
                  {t.initials}
                  <input
                    type="text"
                    maxLength={3}
                    autoComplete="off"
                    value={config.initials}
                    onChange={(e) => set({ initials: cleanInitials(e.target.value) })}
                    className="field text-lg uppercase tracking-[0.2em]"
                  />
                </label>
              </>
            )}
          </section>

          <section
            aria-label={t.yourSuit}
            className="flex shrink-0 flex-col gap-2 border-t border-gold bg-ink px-3 py-2 lg:gap-3 lg:px-6 lg:py-4"
          >
            {/* Sur téléphone, seuls les boutons restent : le résumé est déjà en haut de l'aperçu. */}
            <div className="flex items-baseline justify-between gap-4 max-lg:hidden">
              <p className="line-clamp-2 min-w-0 text-[15px] leading-snug text-silver">{summary}</p>
              <p className="shrink-0 font-serif text-xl text-white">{price}</p>
            </div>
            <div className="flex gap-3">
              <button type="button" disabled={pending} onClick={() => save(false)} className="btn btn-ghost flex-1 px-2 tracking-normal sm:px-4">
                {t.save}
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => save(true)}
                aria-describedby="envoi-aide"
                className="btn btn-gold flex-2 px-2 tracking-normal sm:px-4"
              >
                {t.send}
              </button>
            </div>
            <p id="envoi-aide" className="sr-only">
              {t.sendHelp}
            </p>
            <p role="status" className={`text-sm empty:hidden ${error ? "text-white" : "text-gold"}`}>
              {error ?? status}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
