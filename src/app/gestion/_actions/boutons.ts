"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth0";
import { BUTTON_CATEGORIES, FABRIC_COLORS } from "@/lib/constants";
import { db } from "@/lib/db";
import type { FormState } from "@/components/gestion/util";
import { fieldError, formValues, id, invalid, optionalCents, requiredText } from "./shared";

const PHOTO_TYPES = ["image/webp", "image/jpeg", "image/png"];
const PHOTO_MAX = 1_500_000;

/** Les boutons alimentent l'atelier de création du site : on rafraîchit aussi les pages publiques. */
function refreshEverywhere() {
  revalidatePath("/", "layout");
}

const buttonSchema = z.object({
  id,
  name: requiredText("Indiquez le nom du bouton", 80),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Couleur invalide"),
  colorName: z
    .string()
    .refine((s) => s === "" || (FABRIC_COLORS as readonly string[]).includes(s), "Choix invalide")
    .transform((s) => s || null),
  supplement: optionalCents,
  sortOrder: z.coerce.number("Indiquez un nombre entier").int("Indiquez un nombre entier").min(0, "0 au minimum").max(100_000, "100 000 au maximum"),
  online: z.enum(["true", "false"]),
});

/** Nom, couleur, supplément, ordre, mise en ligne et photo d'un bouton. La référence fournisseur ne se modifie pas. */
export async function saveButton(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const values = formValues(formData);
  const parsed = buttonSchema.safeParse(values);
  if (!parsed.success) return invalid(values, parsed.error);
  const { id: buttonId, supplement, online, ...fields } = parsed.data;

  const file = formData.get("photo");
  const photo = file instanceof File && file.size > 0 ? file : null;
  if (photo && !PHOTO_TYPES.includes(photo.type)) return fieldError(values, "photo", "Photo JPEG, PNG ou WebP attendue");
  if (photo && photo.size > PHOTO_MAX) return fieldError(values, "photo", "Photo trop lourde, 1,5 Mo au maximum");
  const photoData = photo ? { photo: new Uint8Array(await photo.arrayBuffer()), photoType: photo.type } : {};

  const { count } = await db.button.updateMany({
    where: { id: buttonId },
    data: { ...fields, supplementCents: supplement, online: online === "true", ...photoData },
  });
  if (count === 0) return { message: "Ce bouton n'existe plus.", values };
  refreshEverywhere();
  redirect("/gestion/boutons");
}

const toggleSchema = z.object({ id, online: z.enum(["true", "false"]) });

export async function setButtonOnline(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = toggleSchema.safeParse(formValues(formData));
  if (!parsed.success) return { message: "Demande invalide." };
  const { count } = await db.button.updateMany({
    where: { id: parsed.data.id },
    data: { online: parsed.data.online === "true" },
  });
  if (count === 0) return { message: "Ce bouton n'existe plus." };
  refreshEverywhere();
  return { ok: true };
}

const filterSchema = z.object({
  categorie: z.string().max(40).default(""),
  couleur: z.string().max(40).default(""),
  online: z.enum(["true", "false"]),
});

/** Met en ligne (ou masque) d'un coup tous les boutons qui répondent aux filtres de la liste. */
export async function setButtonsOnline(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = filterSchema.safeParse(formValues(formData));
  if (!parsed.success) return { message: "Demande invalide." };
  const f = parsed.data;
  const online = f.online === "true";
  const { count } = await db.button.updateMany({
    where: {
      online: !online,
      category: f.categorie && f.categorie in BUTTON_CATEGORIES ? f.categorie : undefined,
      colorName: f.couleur || undefined,
    },
    data: { online },
  });
  refreshEverywhere();
  return { ok: true, message: `${count} bouton${count > 1 ? "s" : ""} ${online ? "mis en ligne" : "masqué"}${count > 1 ? "s" : ""}.` };
}
