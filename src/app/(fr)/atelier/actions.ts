"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireCustomer } from "@/lib/auth0";
import { db } from "@/lib/db";
import { href } from "@/lib/i18n";
import { notifyAtelierOfCreation } from "@/lib/messages";
import { TITLE_MAX, configSchema, defaultTitle, summarize, type AtelierStyle } from "@/components/atelier/options";

const MAX_CREATIONS = 50;

const saveSchema = z.object({
  id: z.string().min(1).max(64).optional(),
  title: z.string().trim().max(TITLE_MAX),
  config: configSchema,
  send: z.boolean(),
  /** Langue du client : messages d'erreur et redirection. Le résumé enregistré reste en français. */
  lang: z.enum(["fr", "en"]).optional(),
});

const ERRORS = {
  fr: {
    unknown: "Cette création contient une option inconnue. Rechargez la page.",
    fabric: "Ce tissu n'est plus disponible. Choisissez-en un autre.",
    limit: (max: number) => `Vous avez atteint ${max} créations. Supprimez-en une dans « Mes créations » pour en enregistrer une nouvelle.`,
  },
  en: {
    unknown: "This design contains an unknown option. Please reload the page.",
    fabric: "This cloth is no longer available. Please choose another.",
    limit: (max: number) => `You have reached ${max} designs. Delete one in "My designs" to save a new one.`,
  },
} as const;

export type SaveResult = { ok: true; id: string } | { ok: false; error: string };

/**
 * Enregistre la création du client connecté. Avec `send`, la marque comme envoyée au tailleur
 * puis redirige vers le formulaire de rendez-vous de la page d'accueil.
 */
export async function saveCreation(input: unknown): Promise<SaveResult> {
  // La langue est lue avant la validation complète, pour que même l'erreur soit dans la bonne langue.
  const lang = (input as { lang?: unknown } | null)?.lang === "en" ? "en" : "fr";
  const customer = await requireCustomer(href(lang, "/atelier"));

  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: ERRORS[lang].unknown };
  const { send } = parsed.data;
  const config = { ...parsed.data.config };

  // Tissus et boutons désignés par leur identifiant public (slug) ; une création d'avant les slugs garde
  // l'identifiant de la base, retrouvé aussi. On enregistre toujours le slug.
  const byKey = (key: string) => ({ OR: [{ slug: key }, { id: key }] });
  const fabric = await db.fabric.findFirst({ where: { ...byKey(config.fabricId), online: true, usage: "costume" } });
  if (!fabric) return { ok: false, error: ERRORS[lang].fabric };
  config.fabricId = fabric.slug ?? fabric.id;

  // Styles de la collection : seuls ceux qui sont en ligne sont retenus, les autres sont oubliés.
  const ids = [config.lapelStyle, config.vest].filter((id): id is string => Boolean(id));
  const found = ids.length ? await db.style.findMany({ where: { id: { in: ids }, online: true } }) : [];
  const style = (id: string | null | undefined, category: string): AtelierStyle | null => {
    const s = found.find((x) => x.id === id && x.category === category);
    return s ? { ...s, compatible: s.compatible.split(",").filter(Boolean) } : null;
  };
  // Pantalon dépareillé : seulement dans un tissu en ligne, sinon il reprend celui de la veste.
  const trouserFabric =
    config.trouserFabricId && config.trouserFabricId !== config.fabricId
      ? await db.fabric.findFirst({
          where: { ...byKey(config.trouserFabricId), online: true, usage: "costume" },
          select: { id: true, slug: true, name: true },
        })
      : null;
  config.trouserFabricId = trouserFabric && trouserFabric.id !== fabric.id ? (trouserFabric.slug ?? trouserFabric.id) : null;
  // Chemise et boutons du catalogue : seulement s'ils sont en ligne, sinon la teinte ou le bouton de base.
  const [shirtFabric, button, shirtButton] = await Promise.all([
    config.shirtFabric
      ? db.fabric.findFirst({ where: { slug: config.shirtFabric, online: true, usage: "chemise" }, select: { slug: true, name: true } })
      : null,
    config.button
      ? db.button.findFirst({ where: { slug: config.button, online: true, category: { not: "chemise" } }, select: { slug: true, name: true } })
      : null,
    config.shirtButton
      ? db.button.findFirst({ where: { slug: config.shirtButton, online: true, category: "chemise" }, select: { slug: true, name: true } })
      : null,
  ]);
  config.shirtFabric = shirtFabric?.slug ?? null;
  config.button = button?.slug ?? null;
  config.shirtButton = shirtButton?.slug ?? null;
  const lapel = style(config.lapelStyle, "revers");
  const vest = style(config.vest, "gilet");
  if (!lapel) delete config.lapelStyle;
  config.vest = vest?.id ?? null;

  // Le résumé lu par le tailleur est recalculé ici, jamais repris du navigateur.
  const data = {
    email: customer.email,
    name: customer.name,
    title: parsed.data.title || defaultTitle(config, fabric),
    summary: summarize(config, fabric, { lapel, vest, trouserFabric, shirtFabric, button, shirtButton }),
    config: JSON.stringify(config),
    // Une création renvoyée après modification doit repasser devant le tailleur.
    ...(send ? { sentAt: new Date(), handledAt: null } : {}),
  };

  let id = parsed.data.id;
  const updated = id ? await db.creation.updateMany({ where: { id, userSub: customer.sub }, data }) : null;
  if (!updated?.count) {
    if ((await db.creation.count({ where: { userSub: customer.sub } })) >= MAX_CREATIONS) {
      return { ok: false, error: ERRORS[lang].limit(MAX_CREATIONS) };
    }
    id = (await db.creation.create({ data: { ...data, userSub: customer.sub } })).id;
  }

  revalidatePath("/mon-espace");
  revalidatePath("/en/mon-espace");
  if (send) {
    // Sans Resend configuré, rien ne part et rien ne casse ; le client fictif de la démonstration ne prévient personne.
    if (!customer.demo) await notifyAtelierOfCreation(data);
    // L'ancre #rdv se perd dans une redirection de server action : le formulaire descend seul jusqu'à elle.
    redirect(href(lang, `/?creation=${id}#rdv`));
  }
  return { ok: true, id: id! };
}
