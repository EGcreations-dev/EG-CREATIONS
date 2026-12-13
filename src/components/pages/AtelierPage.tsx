import type { Metadata } from "next";
import Link from "next/link";
import { requireCustomer } from "@/lib/auth0";
import { db } from "@/lib/db";
import { AtelierHeader } from "@/components/atelier/AtelierHeader";
import { Configurator } from "@/components/atelier/Configurator";
import {
  CUT_IDS,
  LAPEL_IDS,
  SHARE_KEYS,
  cleanInitials,
  configSchema,
  defaultTitle,
  optionLabels,
  parseShared,
  type AtelierButton,
  type AtelierStyle,
  type Config,
} from "@/components/atelier/options";
import { buttonImage } from "@/lib/constants";
import { alternates, href, type Lang } from "@/lib/i18n";

const META = {
  fr: {
    title: "Atelier de création",
    description:
      "Composez votre costume sur mesure : coupe, tissu, revers, boutons et doublure. Enregistrez votre création puis réservez l'essayage avec le tailleur.",
  },
  en: {
    title: "Design studio",
    description:
      "Design your bespoke suit: cut, cloth, lapels, buttons and lining. Save your design, then book your fitting with the tailor.",
  },
} as const;

const COPY = {
  fr: {
    heading: "Atelier de création",
    soon: "L'atelier se prépare",
    soonText:
      "Les tissus ne sont pas encore en ligne. En attendant, le tailleur vous les présente à l'atelier ou chez vous, sur rendez-vous.",
    book: "Prendre rendez-vous",
  },
  en: {
    heading: "Design studio",
    soon: "The studio is being prepared",
    soonText:
      "Our cloths are not online yet. In the meantime, the tailor will show them to you at the workshop or in your home, by appointment.",
    book: "Book an appointment",
  },
} as const;

export function atelierMetadata(lang: Lang): Metadata {
  return { ...META[lang], alternates: alternates(lang, "/atelier") };
}

// Paramètres d'URL acceptés : une création à rouvrir, ou une composition (lien de partage,
// proposition du questionnaire conseil) champ par champ.
const PARAMS = ["creation", ...SHARE_KEYS] as const;

function parseConfig(json: string): Config | null {
  try {
    return configSchema.safeParse(JSON.parse(json)).data ?? null;
  } catch {
    return null;
  }
}

export type AtelierSearch = Record<string, string | string[] | undefined>;

export async function AtelierPage({ lang, searchParams }: { lang: Lang; searchParams: Promise<AtelierSearch> }) {
  const raw = await searchParams;
  const params: Partial<Record<string, string>> = {};
  for (const key of PARAMS) {
    const value = raw[key];
    if (typeof value === "string" && value) params[key] = value;
  }

  // Le chemin complet survit à l'inscription : la proposition du questionnaire n'est pas perdue.
  const query = new URLSearchParams(params as Record<string, string>).toString();
  const customer = await requireCustomer(href(lang, query ? `/atelier?${query}` : "/atelier"));

  // Seuls les champs publics partent vers le navigateur : jamais la référence fournisseur. Les tissus et
  // les boutons y sont désignés par leur identifiant public (slug).
  const fabricSelect = {
    id: true,
    slug: true,
    name: true,
    color: true,
    colorName: true,
    pattern: true,
    image: true,
    family: true,
    gamme: true,
    suitPriceCents: true,
    formal: true,
    light: true,
    bold: true,
    care: true,
    book: { select: { name: true } },
  } as const;
  const [rows, shirtRows, buttonRows, styles] = await Promise.all([
    db.fabric.findMany({
      where: { online: true, usage: "costume" },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: fabricSelect,
    }),
    db.fabric.findMany({
      where: { online: true, usage: "chemise" },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: fabricSelect,
    }),
    db.button.findMany({
      where: { online: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { slug: true, name: true, category: true, color: true, image: true, photoType: true, updatedAt: true, supplementCents: true },
    }),
    db.style.findMany({
      where: { online: true, category: { in: ["revers", "gilet"] } },
      orderBy: { sortOrder: "asc" },
      select: { id: true, category: true, name: true, description: true, widthCm: true, shape: true, compatible: true },
    }),
  ]);
  // Identifiant public : le slug. Les créations enregistrées avant lui gardent l'identifiant de la base.
  const toFabric = ({ book, suitPriceCents, slug, id, care, ...f }: (typeof rows)[number]) => ({
    ...f,
    id: slug ?? id,
    care: care.split(",").filter(Boolean),
    priceCents: suitPriceCents,
    book: book?.name ?? null,
  });
  const fabrics = rows.map(toFabric);
  const shirtFabrics = shirtRows.map(toFabric);
  const publicId = new Map([...rows, ...shirtRows].flatMap((f) => [[f.id, f.slug ?? f.id] as const, [f.slug ?? f.id, f.slug ?? f.id] as const]));
  const buttons: AtelierButton[] = buttonRows.map((b) => ({
    id: b.slug,
    name: b.name,
    category: b.category,
    color: b.color,
    image: buttonImage({ ...b, hasPhoto: b.photoType != null }),
    supplementCents: b.supplementCents,
  }));
  const toStyle = ({ category: _category, compatible, ...s }: (typeof styles)[number]): AtelierStyle => ({
    ...s,
    compatible: compatible.split(",").filter(Boolean),
  });
  const vests = styles.filter((s) => s.category === "gilet").map(toStyle);
  let lapels = styles.filter((s) => s.category === "revers").map(toStyle);
  // Collection de revers pas encore en ligne : les trois formes de base restent proposées.
  if (lapels.length === 0) {
    const labels = optionLabels(lang).lapels;
    lapels = LAPEL_IDS.map((id) => ({
      id,
      name: labels[id].label,
      description: labels[id].desc,
      widthCm: null,
      shape: id,
      compatible: [...CUT_IDS],
    }));
  }

  if (fabrics.length === 0) {
    return (
      <div className="flex min-h-screen flex-col bg-night text-white">
        <AtelierHeader customer={customer} current="atelier" lang={lang} />
        <main className="mx-auto flex max-w-xl flex-1 flex-col items-start justify-center gap-5 p-6">
          <h1 className="text-4xl">{COPY[lang].soon}</h1>
          <p className="text-lg leading-relaxed text-silver">{COPY[lang].soonText}</p>
          <Link href={href(lang, "/#rdv")} className="btn btn-gold">
            {COPY[lang].book}
          </Link>
        </main>
      </div>
    );
  }

  const isOnline = (id: string | undefined) => fabrics.some((f) => f.id === id);
  const isShirt = (id: string | null | undefined) => (id && shirtFabrics.some((f) => f.id === id) ? id : null);
  const isButton = (id: string | null | undefined) => (id && buttons.some((b) => b.id === id) ? id : null);
  /** Ancien identifiant de base, ou slug : toujours le slug. */
  const toPublic = (id: string | null | undefined) => (id ? (publicId.get(id) ?? id) : null);
  /** Tissus et boutons retirés de la vente depuis : on garde la création, avec les choix encore en ligne. */
  const available = (c: Config): Config => {
    const fabricId = toPublic(c.fabricId) ?? fabrics[0].id;
    const trouserFabricId = toPublic(c.trouserFabricId);
    return {
      ...c,
      fabricId: isOnline(fabricId) ? fabricId : fabrics[0].id,
      trouserFabricId: trouserFabricId && isOnline(trouserFabricId) ? trouserFabricId : null,
      shirtFabric: isShirt(c.shirtFabric),
      button: isButton(c.button),
      shirtButton: isButton(c.shirtButton),
    };
  };

  let initial: Config = {
    sex: "homme",
    build: 1,
    skin: 1,
    cut: "droit",
    fabricId: fabrics[0].id,
    lapel: "crante",
    satin: false,
    btn: "corne",
    lining: 0,
    neck: "cravate",
    trouser: "droit",
    pleats: false,
    cuffs: false,
    trouserFabricId: null,
    shirt: 0,
    collar: "classique",
    tie: 0,
    shoes: "noir",
    shirtFabric: null,
    button: null,
    shirtButton: null,
    // Initiales du client, sauf si son nom est en réalité une adresse e-mail.
    initials: customer.name.includes("@")
      ? ""
      : cleanInitials(customer.name.split(/\s+/).map((word) => word.charAt(0)).join("")),
  };
  let creation: { id: string; title: string } | null = null;

  const saved = params.creation
    ? await db.creation.findFirst({ where: { id: params.creation, userSub: customer.sub } })
    : null;
  const savedConfig = saved && parseConfig(saved.config);

  if (saved && savedConfig) {
    initial = available(savedConfig);
    const fabric = fabrics.find((f) => f.id === initial.fabricId)!;
    // Titre vide = le client n'a pas nommé sa création, le titre suit la proposition par défaut.
    creation = { id: saved.id, title: saved.title === defaultTitle(initial, fabric) ? "" : saved.title };
  } else {
    // Composition partagée ou proposée : chaque valeur valide remplace le défaut, le reste est ignoré.
    initial = available(parseShared(params, initial));
  }

  return (
    <div className="flex h-svh min-h-168 flex-col bg-night text-white lg:min-h-120">
      <AtelierHeader customer={customer} current="atelier" lang={lang} />
      <main className="flex min-h-0 flex-1 flex-col">
        <h1 className="sr-only">{COPY[lang].heading}</h1>
        <Configurator
          fabrics={fabrics}
          shirtFabrics={shirtFabrics}
          buttons={buttons}
          lapels={lapels}
          vests={vests}
          initial={initial}
          creation={creation}
          lang={lang}
        />
      </main>
    </div>
  );
}
