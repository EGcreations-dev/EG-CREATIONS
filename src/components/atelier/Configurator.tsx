"use client";

import Image from "next/image";
import dynamic from "next/dynamic";
import { useState, useTransition } from "react";
import { unstable_rethrow } from "next/navigation";
import { BUTTON_CATEGORIES, CARE_OPTIONS, FABRIC_PATTERNS, fabricSwatchStyle } from "@/lib/constants";
import { euros } from "@/lib/format";
import { saveCreation } from "@/app/atelier/actions";
import { Figure } from "./Figure";
import { Croquis } from "./Croquis";
import { JacketPreview } from "./JacketPreview";
import { model3dFor } from "./models3d";
import {
  BUILDS,
  BUTTONS,
  BUTTON_IDS,
  COLLARS,
  COLLAR_IDS,
  CUTS,
  CUT_IDS,
  LAPEL_IDS,
  LININGS,
  NECKS,
  NECK_IDS,
  SEXES,
  SEX_IDS,
  SHIRTS,
  SHOES,
  SHOE_IDS,
  SKINS,
  TIES,
  TROUSERS,
  TROUSER_IDS,
  TITLE_MAX,
  cleanInitials,
  shareQuery,
  defaultTitle,
  isCompatible,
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

const TABS = [
  ["tissu", "Tissu"],
  ["coupe", "Coupe"],
  ["revers", "Revers"],
  ["gilet", "Gilet"],
  ["pantalon", "Pantalon"],
  ["chemise", "Chemise"],
  ["details", "Détails"],
  ["perso", "Silhouette"],
] as const;
type Tab = (typeof TABS)[number][0];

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

const patternLabel = (pattern: string) => (FABRIC_PATTERNS as Record<string, string>)[pattern] ?? pattern;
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
function JacketToggle({ on, label, onChange }: { on: boolean; label: string; onChange: (on: boolean) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
      {[true, false].map((value) => (
        <button key={String(value)} type="button" aria-pressed={on === value} onClick={() => onChange(value)} className={`${opt(on === value)} min-h-9 px-3 text-sm`}>
          {value ? "Avec la veste" : "Sans la veste"}
        </button>
      ))}
    </div>
  );
}

/** Pastille ronde d'un bouton de la collection : photo détourée, sinon sa teinte. */
function ButtonDot({ b, active, onClick }: { b: AtelierButton; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={`Bouton ${b.name}`}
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
}) {
  // Historique des choix, pour annuler et rétablir.
  const [history, setHistory] = useState({ past: [] as Config[], present: initial, future: [] as Config[] });
  const config = history.present;
  const [tab, setTab] = useState<Tab>("tissu");
  const [zoom, setZoom] = useState(0);
  const [toolsOpen, setToolsOpen] = useState(false);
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
  const summary = summarize(config, fabric, { lapel, vest, trouserFabric, ...supplies });
  const tabs = TABS.filter(([id]) => id !== "gilet" || vests.length > 0);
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
    perso: `${SEXES[config.sex]}, ${BUILDS[config.build].toLowerCase()}`,
    coupe: CUTS[config.cut].label,
    tissu: fabric.name,
    revers: lapel?.name ?? "",
    gilet: vest?.name ?? "Sans gilet",
    pantalon: TROUSERS[config.trouser].label,
    chemise: shirtFabric?.name ?? SHIRTS[config.shirt].label,
    details: button?.name ?? BUTTONS[config.btn].label,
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
      await navigator.clipboard.writeText(`${window.location.origin}/atelier?${query}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setError("Le lien n'a pas pu être copié.");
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
        });
        if (!result.ok) return setError(result.error);
        setCreationId(result.id);
        setSavedSnapshot(snapshot);
        // Un rechargement de la page rouvre la création enregistrée.
        window.history.replaceState(null, "", `/atelier?creation=${result.id}`);
      } catch (e) {
        unstable_rethrow(e); // laisse passer la redirection vers la prise de rendez-vous
        setError("L'enregistrement n'a pas abouti. Vérifiez votre connexion puis réessayez.");
      }
    });
  }

  const status = pending
    ? sending
      ? "Envoi au tailleur en cours…"
      : "Enregistrement en cours…"
    : savedSnapshot === snapshot
      ? "Création enregistrée"
      : creationId
        ? "Modifications non enregistrées"
        : "";

  const price = fabric.priceCents != null ? `Costume dès ${euros(fabric.priceCents)}` : "Prix selon le tissu";

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-paper text-ink lg:grid lg:grid-cols-[minmax(0,1.2fr)_minmax(400px,0.95fr)] lg:grid-rows-[minmax(0,1fr)]">
      <section
        aria-label="Aperçu"
        className="relative flex h-[38svh] min-h-48 shrink-0 flex-col border-b border-rule text-ink lg:h-auto lg:min-h-0 lg:border-0"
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
        <div className="relative z-1 flex items-start justify-between gap-4 px-4 pt-3 lg:px-8 lg:pt-5">
          <div className="min-w-0">
            <p className="eyebrow mb-1 text-slate">Composition</p>
            <p className="truncate font-serif text-xl leading-tight lg:text-[1.85rem]">{fabric.name}</p>
            <p className="mt-0.5 truncate text-sm text-slate lg:text-[15px]">
              {[CUTS[config.cut].label, lapel ? `revers ${lapel.name.toLowerCase()}` : null, vest ? "trois-pièces" : null]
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
            Outils
          </button>
          <div className="hidden w-52 shrink-0 flex-col gap-2.5 xl:flex">
            {stats(config, fabric).map((s) => (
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
              label={`Costume en 3D : veste ${CUTS[config.cut].label.toLowerCase()} en ${fabric.name}, pantalon en ${(trouserFabric ?? fabric).name}, chemise ${(shirtFabric?.name ?? SHIRTS[config.shirt].label).toLowerCase()}`}
              className="h-full w-full"
              fallback={drawn}
            />
          ) : (
            drawn
          )}
          {/* Passage direct d'une silhouette à l'autre, sans ouvrir l'onglet Silhouette. */}
          <div
            role="group"
            aria-label="Silhouette du costume"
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
                {SEXES[id]}
              </button>
            ))}
          </div>
          {inset && (
            <figure className="pointer-events-none absolute top-2 left-3 z-2 flex aspect-[5/7] h-[58%] max-h-80 flex-col overflow-hidden rounded-sm border border-rule bg-[#f7f3ec]/95 shadow-sm lg:left-6">
              <figcaption className="eyebrow px-2 pt-1.5 text-[10px] text-slate">Le détail</figcaption>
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
          <Tool icon="undo" label="Annuler" onClick={undo} disabled={history.past.length === 0} />
          <Tool icon="redo" label="Rétablir" onClick={redo} disabled={history.future.length === 0} />
          <Tool icon="reset" label="Recommencer" onClick={() => set(initial)} />
          <Tool icon="zoomIn" label="Agrandir" onClick={() => setZoom((z) => z + 1)} disabled={zoom === ZOOMS.length - 1} />
          <Tool icon="zoomOut" label="Réduire" onClick={() => setZoom((z) => z - 1)} disabled={zoom === 0} />
          <Tool icon="dice" label="Surprenez-moi" onClick={shuffle} />
          <Tool icon={copied ? "check" : "link"} label="Copier le lien de cette composition" onClick={copyLink} />
          <span role="status" className="absolute right-2 bottom-full rounded-sm bg-paper px-2 text-sm text-slate empty:hidden">
            {copied ? "Lien copié" : ""}
          </span>
        </div>
      </section>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col border-rule bg-[#fbfaf7] lg:border-l">
        <nav aria-label="Étapes de la création" className="flex shrink-0 overflow-x-auto border-b border-rule px-1.5 scrollbar-thin">
          {tabs.map(([id, label]) => (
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
              {label}
            </button>
          ))}
        </nav>

        <div className="flex min-h-0 flex-1 flex-col">
          <section key={tab} className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-4 py-2 scrollbar-thin sm:gap-5 lg:p-6">
            {tab === "perso" && (
              <>
                <h2 className="text-3xl">Votre silhouette</h2>
                <div className="flex flex-col gap-2.5">
                  <p className={groupLabel}>Silhouette</p>
                  <div className="flex flex-wrap gap-2">
                    {SEX_IDS.map((id) => (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={config.sex === id}
                        onClick={() => set({ sex: id })}
                        className={opt(config.sex === id)}
                      >
                        {SEXES[id]}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col gap-2.5">
                  <p className={groupLabel}>Carrure</p>
                  <div className="flex flex-wrap gap-2">
                    {BUILDS.map((label, i) => (
                      <button
                        key={label}
                        type="button"
                        aria-pressed={config.build === i}
                        onClick={() => set({ build: i })}
                        className={opt(config.build === i)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                {!model3d && (
                  <div className="flex flex-col gap-2.5">
                    <p className={groupLabel}>Carnation</p>
                    <div className="flex flex-wrap gap-2.5">
                      {SKINS.map((s, i) => (
                        <button
                          key={s.label}
                          type="button"
                          aria-label={s.label}
                          title={s.label}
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
                  {model3d ? "Cet aperçu" : "Ce personnage"} sert à visualiser. Vos vraies mesures sont prises par le tailleur, en 17 points.
                </p>
              </>
            )}

            {tab === "coupe" && (
              <>
                <h2 className="text-3xl ">La coupe</h2>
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
                      <span className="text-lg font-medium">{CUTS[id].label}</span>
                      <span className="text-sm opacity-85">{CUTS[id].desc}</span>
                    </button>
                  ))}
                </div>
              </>
            )}

            {tab === "tissu" && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <div>
                    <p className="eyebrow mb-2 hidden text-slate sm:block">La tissuthèque</p>
                    <h2 className="text-2xl sm:text-3xl">Votre tissu</h2>
                  </div>
                  <button
                    type="button"
                    aria-expanded={showFilters}
                    onClick={() => setShowFilters((v) => !v)}
                    className="min-h-11 cursor-pointer text-base text-ink underline underline-offset-4"
                  >
                    Filtrer{activeFilters ? ` (${activeFilters})` : ""}
                  </button>
                </div>
                <p className={groupLabel} role="status">
                  {shown.length} / {fabrics.length} {fabrics.length > 1 ? "tissus" : "tissu"}
                  {filtered ? (
                    <>
                      {" "}
                      <button type="button" onClick={resetFilters} className="cursor-pointer text-ink underline underline-offset-4">
                        Tout voir
                      </button>
                    </>
                  ) : null}
                </p>
                {showFilters && (
                  <div className="flex flex-col gap-3 border border-rule bg-paper p-3">
                    {books.length > 1 && (
                      <div className="flex flex-wrap gap-2" role="group" aria-label="Choisir un livre de tissus">
                        {["tous", ...books].map((id) => (
                          <button
                            key={id}
                            type="button"
                            aria-pressed={book === id}
                            onClick={() => setBook(id)}
                            className={opt(book === id)}
                          >
                            {id === "tous" ? "Tous les livres" : id}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {(
                        [
                          ["Couleur", "Toutes les couleurs", color, setColor, colors.map((c) => [c, c])],
                          ["Motif", "Tous les motifs", pattern, setPattern, patterns.map((p) => [p, patternLabel(p)])],
                          ["Gamme", "Toutes les gammes", gamme, setGamme, gammes.map((g) => [g, g])],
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
                              {f.priceCents != null ? `Dès ${euros(f.priceCents)}` : `Gamme ${f.gamme}`}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-col items-start gap-3">
                    <p className={groupLabel}>Aucun tissu ne correspond à ces critères.</p>
                    <button type="button" onClick={resetFilters} className={opt(false)}>
                      Voir tous les tissus
                    </button>
                  </div>
                )}
              </>
            )}

            {tab === "revers" && (
              <>
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <h2 className="text-3xl ">Le revers</h2>
                  <p className={groupLabel}>Pour la coupe {CUTS[config.cut].short.toLowerCase()}</p>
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
                          {[s.description, widthLabel(s.widthCm)].filter(Boolean).join(", ")}
                        </span>
                      </button>
                    ))}
                </div>
                <div className="flex flex-col gap-2.5">
                  <p className={groupLabel}>Finition du revers</p>
                  <div className="flex flex-wrap gap-2">
                    {[false, true].map((satin) => (
                      <button
                        key={String(satin)}
                        type="button"
                        aria-pressed={config.satin === satin}
                        onClick={() => set({ satin })}
                        className={opt(config.satin === satin)}
                      >
                        {satin ? "Satin noir" : "Même tissu"}
                      </button>
                    ))}
                  </div>
                  {config.cut === "smoking" && !config.satin && (
                    <p className={groupLabel}>Le smoking se porte toujours avec un revers satin.</p>
                  )}
                </div>
              </>
            )}

            {tab === "gilet" && (
              <>
                <h2 className="text-3xl ">Le gilet</h2>
                <p className={groupLabel}>
                  Avec un gilet, le costume devient un trois-pièces. Il est taillé dans le même tissu que la veste.
                </p>
                {vest && model3d && <JacketToggle on={jacketOn.gilet} label="Aperçu du gilet" onChange={(on) => setJacketOn((j) => ({ ...j, gilet: on }))} />}
                {vests.some((s) => isCompatible(s, config.cut)) ? (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <button type="button" aria-pressed={!vest} onClick={() => set({ vest: null })} className={card(!vest)}>
                      <span className="text-lg font-medium">Sans gilet</span>
                      <span className="text-sm opacity-85">Costume deux pièces</span>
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
                  <p className={groupLabel}>Le {CUTS[config.cut].short.toLowerCase()} se porte sans gilet.</p>
                )}
              </>
            )}

            {tab === "pantalon" && (
              <>
                <h2 className="text-3xl">Le pantalon</h2>
                {model3d && <JacketToggle on={jacketOn.pantalon} label="Aperçu du pantalon" onChange={(on) => setJacketOn((j) => ({ ...j, pantalon: on }))} />}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {TROUSER_IDS.map((id) => (
                    <button key={id} type="button" aria-pressed={config.trouser === id} onClick={() => set({ trouser: id })} className={card(config.trouser === id)}>
                      <span className="text-lg font-medium">{TROUSERS[id].label}</span>
                      <span className="text-sm opacity-85">{TROUSERS[id].desc}</span>
                    </button>
                  ))}
                </div>
                <div className="flex flex-col gap-2.5">
                  <p className={groupLabel}>Taille</p>
                  <div className="flex flex-wrap gap-2">
                    {[false, true].map((pleats) => (
                      <button key={String(pleats)} type="button" aria-pressed={config.pleats === pleats} onClick={() => set({ pleats })} className={opt(config.pleats === pleats)}>
                        {pleats ? "Avec pinces" : "Sans pinces"}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col gap-2.5">
                  <p className={groupLabel}>Bas du pantalon</p>
                  <div className="flex flex-wrap gap-2">
                    {[false, true].map((cuffs) => (
                      <button key={String(cuffs)} type="button" aria-pressed={config.cuffs === cuffs} onClick={() => set({ cuffs })} className={opt(config.cuffs === cuffs)}>
                        {cuffs ? "Avec revers" : "Ourlet simple"}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col gap-2.5">
                  <p className={groupLabel}>
                    Tissu du pantalon : <span className="text-ink">{trouserFabric ? trouserFabric.name : "le même que la veste"}</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" aria-pressed={!trouserFabric} onClick={() => set({ trouserFabricId: null })} className={opt(!trouserFabric)}>
                      Même tissu
                    </button>
                    <button
                      type="button"
                      aria-pressed={Boolean(trouserFabric)}
                      onClick={() => set({ trouserFabricId: trouserFabric?.id ?? fabrics.find((f) => f.id !== fabric.id)?.id ?? null })}
                      className={opt(Boolean(trouserFabric))}
                    >
                      Dépareillé
                    </button>
                  </div>
                  {trouserFabric && (
                    <div className="grid max-h-64 grid-cols-6 gap-2 overflow-y-auto border border-rule bg-paper p-2 sm:grid-cols-8" role="group" aria-label="Tissu du pantalon">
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
                  <p className={groupLabel}>Souliers</p>
                  <div className="flex flex-wrap gap-2">
                    {SHOE_IDS.map((id) => (
                      <button key={id} type="button" aria-pressed={config.shoes === id} onClick={() => set({ shoes: id })} className={`${opt(config.shoes === id)} flex items-center gap-2.5`}>
                        <span aria-hidden="true" className="size-4 rounded-full" style={{ backgroundColor: SHOES[id].color }} />
                        {SHOES[id].label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {tab === "chemise" && (
              <>
                <h2 className="text-3xl">La chemise</h2>
                {shirtFabrics.length > 0 && (
                  <div className="flex flex-col gap-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className={groupLabel}>
                        Tissu : <span className="text-ink">{shirtFabric ? shirtFabric.name : "couleur unie ci-dessous"}</span>
                      </p>
                      {shirtFabrics.some((f) => f.care?.length) && (
                        <button
                          type="button"
                          aria-pressed={easyCare}
                          onClick={() => setEasyCare((v) => !v)}
                          title={Object.values(CARE_OPTIONS).join(", ")}
                          className={`${opt(easyCare)} min-h-9 px-3 text-sm`}
                        >
                          Facile d&apos;entretien
                        </button>
                      )}
                    </div>
                    <p className={groupLabel} role="status">
                      {shownShirts.length} / {shirtFabrics.length} tissus
                    </p>
                    <div className="grid max-h-80 grid-cols-4 gap-2 overflow-y-auto border border-rule bg-paper p-2 sm:grid-cols-6" role="group" aria-label="Tissu de la chemise">
                      {shownShirts.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          aria-label={f.name}
                          title={f.care?.length ? `${f.name} (${f.care.map((c) => CARE_OPTIONS[c as keyof typeof CARE_OPTIONS] ?? c).join(", ").toLowerCase()})` : f.name}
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
                    {shirtFabrics.length > 0 ? "Ou une couleur unie" : "Couleur"} :{" "}
                    <span className="text-ink">{shirtFabric ? "aucune" : SHIRTS[config.shirt].label.toLowerCase()}</span>
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    {SHIRTS.map((c, i) => (
                      <button
                        key={c.label}
                        type="button"
                        aria-label={`Chemise ${c.label.toLowerCase()}`}
                        title={c.label}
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
                  <p className={groupLabel}>Col</p>
                  <div className="flex flex-wrap gap-2">
                    {COLLAR_IDS.map((id) => (
                      <button key={id} type="button" aria-pressed={config.collar === id} onClick={() => set({ collar: id })} className={opt(config.collar === id)}>
                        {COLLARS[id]}
                      </button>
                    ))}
                  </div>
                  {config.collar === "casse" && config.neck !== "noeud" && (
                    <p className={groupLabel}>Le col cassé se porte d&apos;ordinaire avec un nœud papillon.</p>
                  )}
                </div>
                {shirtButtons.length > 0 && (
                  <div className="flex flex-col gap-2.5">
                    <p className={groupLabel}>
                      Boutons de chemise : <span className="text-ink">{shirtButton ? shirtButton.name : "nacre blanche, au choix du tailleur"}</span>
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        aria-pressed={!shirtButton}
                        onClick={() => set({ shirtButton: null })}
                        className={`${opt(!shirtButton)} min-h-11 px-3 text-sm`}
                      >
                        Classiques
                      </button>
                      {shirtButtons.map((b) => (
                        <ButtonDot key={b.id} b={b} active={shirtButton?.id === b.id} onClick={() => set({ shirtButton: b.id })} />
                      ))}
                    </div>
                  </div>
                )}
                <div className="flex flex-col gap-2.5">
                  <p className={groupLabel}>Au col</p>
                  <div className="flex flex-wrap gap-2">
                    {NECK_IDS.map((id) => (
                      <button key={id} type="button" aria-pressed={config.neck === id} onClick={() => set({ neck: id })} className={opt(config.neck === id)}>
                        {NECKS[id]}
                      </button>
                    ))}
                  </div>
                </div>
                {config.neck !== "ouvert" && (
                  <div className="flex flex-col gap-2.5">
                    <p className={groupLabel}>
                      {config.neck === "noeud" ? "Nœud" : "Cravate"} : <span className="text-ink">{TIES[config.tie].label.toLowerCase()}</span>
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      {TIES.map((t, i) => (
                        <button
                          key={t.label}
                          type="button"
                          aria-label={`${config.neck === "noeud" ? "Nœud" : "Cravate"} ${t.label.toLowerCase()}`}
                          title={t.label}
                          aria-pressed={config.tie === i}
                          onClick={() => set({ tie: i })}
                          className={dot(config.tie === i)}
                          style={{ backgroundColor: t.color }}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            {tab === "details" && (
              <>
                <h2 className="text-3xl ">Les détails</h2>
                <div className="flex flex-col gap-2.5">
                  <p className={groupLabel}>
                    Boutons : <span className="text-ink">{(button?.name ?? BUTTONS[config.btn].label).toLowerCase()}</span>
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
                        {BUTTONS[id].label}
                      </button>
                    ))}
                  </div>
                </div>
                {buttonFamilies.length > 0 && (
                  <div className="flex flex-col gap-2.5">
                    <p className={groupLabel}>Ou un bouton de la collection</p>
                    {buttonFamilies.length > 1 && (
                      <div className="flex gap-1 border-b border-rule" role="tablist" aria-label="Familles de boutons">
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
                            {BUTTON_CATEGORIES[c]}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2.5" role="group" aria-label="Boutons de la collection">
                      {jacketButtons
                        .filter((b) => b.category === (buttonFamilies.includes(buttonFamily as never) ? buttonFamily : buttonFamilies[0]))
                        .map((b) => (
                          <ButtonDot key={b.id} b={b} active={button?.id === b.id} onClick={() => set({ button: b.id })} />
                        ))}
                    </div>
                  </div>
                )}
                <div className="flex flex-col gap-2.5">
                  <p className={groupLabel}>
                    Doublure et pochette :{" "}
                    <span className="text-ink">{LININGS[config.lining].label.toLowerCase()}</span>
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    {LININGS.map((l, i) => (
                      <button
                        key={l.label}
                        type="button"
                        aria-label={`Doublure ${l.label.toLowerCase()}`}
                        title={l.label}
                        aria-pressed={config.lining === i}
                        onClick={() => set({ lining: i })}
                        className={dot(config.lining === i)}
                        style={{ backgroundColor: l.color }}
                      />
                    ))}
                  </div>
                </div>
                <label className={`flex max-w-md flex-col gap-2 ${groupLabel}`}>
                  Nom de cette création
                  <input
                    type="text"
                    maxLength={TITLE_MAX}
                    autoComplete="off"
                    value={title}
                    placeholder={defaultTitle(config, fabric)}
                    onChange={(e) => setTitle(e.target.value)}
                    className="field"
                  />
                </label>
                <label className={`flex max-w-55 flex-col gap-2 ${groupLabel}`}>
                  Initiales brodées à l&apos;intérieur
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
            aria-label="Votre costume"
            className="flex shrink-0 flex-col gap-2 border-t border-gold bg-ink px-4 py-2.5 lg:gap-3 lg:px-6 lg:py-4"
          >
            <div className="flex items-baseline justify-between gap-4">
              <p className="line-clamp-2 min-w-0 text-[15px] leading-snug text-silver">{summary}</p>
              <p className="shrink-0 font-serif text-xl text-white">{price}</p>
            </div>
            <div className="flex gap-3">
              <button type="button" disabled={pending} onClick={() => save(false)} className="btn btn-ghost flex-1 px-2 tracking-normal sm:px-4">
                Enregistrer
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => save(true)}
                aria-describedby="envoi-aide"
                className="btn btn-gold flex-2 px-2 tracking-normal sm:px-4"
              >
                Envoyer au tailleur
              </button>
            </div>
            <p id="envoi-aide" className="sr-only">
              L&apos;envoi au tailleur enregistre votre création, puis vous réservez l&apos;essayage.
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
