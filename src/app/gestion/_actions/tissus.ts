"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth0";
import { CARE_OPTIONS, FABRIC_COLORS, FABRIC_FAMILIES, FABRIC_PATTERNS, FABRIC_USAGES } from "@/lib/constants";
import { db } from "@/lib/db";
import { slugify } from "@/lib/format";
import type { FormState } from "@/components/gestion/util";
import { choice, formValues, id, invalid, optionalCents, optionalId, requiredText } from "./shared";

const note = z.coerce.number("Note de 1 à 5").int("Note de 1 à 5").min(1, "Note de 1 à 5").max(5, "Note de 1 à 5");

const fabricSchema = z.object({
  id: optionalId,
  name: requiredText("Indiquez le nom du tissu", 80),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Couleur invalide"),
  colorName: z
    .string()
    .refine((s) => s === "" || (FABRIC_COLORS as readonly string[]).includes(s), "Choix invalide")
    .transform((s) => s || null),
  pattern: choice(FABRIC_PATTERNS),
  family: choice(FABRIC_FAMILIES),
  usage: choice(FABRIC_USAGES),
  gamme: requiredText("Indiquez la gamme, par exemple Super 120", 60),
  bookId: optionalId,
  suitPrice: optionalCents,
  formal: note,
  light: note,
  bold: note,
});

/** Le catalogue alimente l'atelier de création du site : on rafraîchit aussi les pages publiques. */
function refreshEverywhere() {
  revalidatePath("/", "layout");
}

/** Identifiant public libre, tiré du nom : « bleu-nuit », puis « bleu-nuit-2 ». */
async function freeSlug(name: string): Promise<string> {
  const base = slugify(name) || "tissu";
  const taken = new Set(
    (await db.fabric.findMany({ where: { slug: { startsWith: base } }, select: { slug: true } })).map((f) => f.slug),
  );
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}

export async function saveFabric(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const values = formValues(formData);
  const parsed = fabricSchema.safeParse(values);
  if (!parsed.success) return invalid(values, parsed.error);
  const { id: fabricId, suitPrice, ...fields } = parsed.data;
  // Cases cochées : une par propriété d'entretien.
  const care = Object.keys(CARE_OPTIONS).filter((c) => formData.get(`care-${c}`) === "on").join(",");
  const data = { ...fields, care, suitPriceCents: suitPrice };

  if (fabricId) {
    // L'identifiant public ne change pas avec le nom : les créations des clients y restent attachées.
    const { count } = await db.fabric.updateMany({ where: { id: fabricId }, data });
    if (count === 0) return { message: "Ce tissu n'existe plus.", values };
  } else {
    const last = await db.fabric.aggregate({ _max: { sortOrder: true } });
    await db.fabric.create({
      data: { ...data, slug: await freeSlug(data.name), sortOrder: (last._max.sortOrder ?? 0) + 1 },
    });
  }
  refreshEverywhere();
  redirect("/gestion/tissus");
}

const toggleSchema = z.object({ id, online: z.enum(["true", "false"]) });

export async function setFabricOnline(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = toggleSchema.safeParse(formValues(formData));
  if (!parsed.success) return { message: "Demande invalide." };
  const { count } = await db.fabric.updateMany({
    where: { id: parsed.data.id },
    data: { online: parsed.data.online === "true" },
  });
  if (count === 0) return { message: "Ce tissu n'existe plus." };
  refreshEverywhere();
  return { ok: true };
}

const filterSchema = z.object({
  usage: z.string().max(20).default(""),
  livre: z.string().max(40),
  gamme: z.string().max(60),
  couleur: z.string().max(40),
  motif: z.string().max(40),
  online: z.enum(["true", "false"]),
});

/** Met en ligne (ou masque) d'un coup tous les tissus qui répondent aux filtres de la liste. */
export async function setFabricsOnline(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = filterSchema.safeParse(formValues(formData));
  if (!parsed.success) return { message: "Demande invalide." };
  const f = parsed.data;
  const online = f.online === "true";
  const { count } = await db.fabric.updateMany({
    where: {
      online: !online,
      usage: f.usage || undefined,
      bookId: f.livre === "hors-livre" ? null : f.livre || undefined,
      gamme: f.gamme || undefined,
      colorName: f.couleur || undefined,
      pattern: f.motif || undefined,
    },
    data: { online },
  });
  refreshEverywhere();
  return { ok: true, message: `${count} tissu${count > 1 ? "s" : ""} ${online ? "mis en ligne" : "masqué"}${count > 1 ? "s" : ""}.` };
}
