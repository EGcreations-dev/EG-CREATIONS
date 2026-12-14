"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth0";
import { readContactsFile, type ImportedContact } from "@/lib/contacts-import";
import { db } from "@/lib/db";
import { DEFAULT_SUBJECT, fill, renderInvitationEmail } from "@/lib/invitations";
import { atelierEmail, sendInvitationMail } from "@/lib/mail";
import { isFrenchMobile, normalizePhone } from "@/lib/phone";
import { sendSms } from "@/lib/sms";
import type { FormState } from "@/components/gestion/util";
import { formValues, id, invalid, optionalText, refreshGestion, requiredText } from "./shared";

const MAX_FILE = 2 * 1024 * 1024;

/**
 * Ajoute des contacts sans doublon : un contact déjà connu (même e-mail ou même numéro) est complété,
 * jamais écrasé, et garde sa désinscription éventuelle.
 */
async function mergeContacts(list: (ImportedContact & { clientId?: string })[], source: "client" | "import") {
  const existing = await db.contact.findMany({ select: { id: true, email: true, phone: true, name: true, firstName: true, clientId: true } });
  const byEmail = new Map(existing.filter((c) => c.email).map((c) => [c.email!, c]));
  const byPhone = new Map(existing.filter((c) => c.phone).map((c) => [c.phone!, c]));
  let added = 0;
  let completed = 0;
  for (const c of list) {
    const known = (c.email && byEmail.get(c.email)) || (c.phone && byPhone.get(c.phone));
    if (known) {
      const data: Record<string, string> = {};
      if (!known.name && c.name) data.name = c.name;
      if (!known.firstName && c.firstName) data.firstName = c.firstName;
      if (!known.email && c.email && !byEmail.has(c.email)) data.email = c.email;
      if (!known.phone && c.phone && !byPhone.has(c.phone)) data.phone = c.phone;
      if (!known.clientId && c.clientId) data.clientId = c.clientId;
      if (Object.keys(data).length) {
        await db.contact.update({ where: { id: known.id }, data });
        Object.assign(known, data);
        if (data.email) byEmail.set(data.email, known);
        if (data.phone) byPhone.set(data.phone, known);
        completed++;
      }
      continue;
    }
    const created = await db.contact.create({
      data: { name: c.name, firstName: c.firstName, email: c.email, phone: c.phone, source, clientId: c.clientId ?? null },
      select: { id: true, email: true, phone: true, name: true, firstName: true, clientId: true },
    });
    if (created.email) byEmail.set(created.email, created);
    if (created.phone) byPhone.set(created.phone, created);
    added++;
  }
  return { added, completed };
}

const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? "s" : ""}`;

export async function importContacts(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const file = formData.get("fichier");
  if (!(file instanceof File) || file.size === 0) return { message: "Choisissez un fichier CSV ou vCard (.vcf)." };
  if (file.size > MAX_FILE) return { message: "Fichier trop lourd : 2 Mo au maximum." };
  if (!/\.(csv|vcf|txt)$/i.test(file.name)) return { message: "Formats acceptés : .csv, .vcf ou .txt." };
  const list = readContactsFile(file.name, await file.arrayBuffer());
  if (!list.length) return { message: "Aucun contact avec un e-mail ou un numéro lisible dans ce fichier." };
  const { added, completed } = await mergeContacts(list, "import");
  refreshGestion();
  const already = list.length - added - completed;
  return {
    ok: true,
    message: `${plural(list.length, "contact")} lu${list.length > 1 ? "s" : ""} : ${plural(added, "ajout")}, ${plural(completed, "fiche")} complétée${completed > 1 ? "s" : ""}, ${already} déjà connu${already > 1 ? "s" : ""}.`,
  };
}

export async function addClientsToContacts(_prev: FormState, _formData: FormData): Promise<FormState> {
  await requireAdmin();
  const clients = await db.client.findMany({
    where: { OR: [{ email: { not: null } }, { phone: { not: null } }] },
    select: { id: true, firstName: true, lastName: true, email: true, phone: true },
  });
  const list = clients
    .map((c) => ({
      clientId: c.id,
      name: `${c.firstName} ${c.lastName}`.trim(),
      firstName: c.firstName,
      email: c.email?.toLowerCase() || null,
      phone: normalizePhone(c.phone),
    }))
    .filter((c) => c.email || c.phone);
  const { added, completed } = await mergeContacts(list, "client");
  refreshGestion();
  return { ok: true, message: `${plural(clients.length, "fiche")} client lue${clients.length > 1 ? "s" : ""} : ${plural(added, "ajout")}, ${completed} complétée${completed > 1 ? "s" : ""}.` };
}

export async function deleteContact(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = z.object({ id }).safeParse(formValues(formData));
  if (!parsed.success) return { message: "Contact introuvable." };
  await db.contact.deleteMany({ where: { id: parsed.data.id } });
  refreshGestion();
  return { ok: true, message: "Contact supprimé." };
}

// ---------- Invitations ----------

const campaignSchema = z
  .object({
    id: z.string().max(40).transform((s) => s || null),
    name: requiredText("Donnez un nom à cette invitation", 120),
    useEmail: z.string().optional(),
    useSms: z.string().optional(),
    subject: optionalText(150),
    emailBody: optionalText(5000),
    smsBody: optionalText(300),
  })
  .superRefine((v, ctx) => {
    if (!v.useEmail && !v.useSms) ctx.addIssue({ code: "custom", path: ["useEmail"], message: "Choisissez l'e-mail, le SMS ou les deux" });
    if (v.useEmail && !v.subject) ctx.addIssue({ code: "custom", path: ["subject"], message: "Indiquez l'objet de l'e-mail" });
    if (v.useEmail && !v.emailBody) ctx.addIssue({ code: "custom", path: ["emailBody"], message: "Écrivez le message de l'e-mail" });
    if (v.useSms && !v.smsBody) ctx.addIssue({ code: "custom", path: ["smsBody"], message: "Écrivez le texte du SMS" });
  });

/** Crée ou modifie une invitation tant qu'elle n'est pas lancée. */
export async function saveCampaign(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const values = formValues(formData);
  const parsed = campaignSchema.safeParse(values);
  if (!parsed.success) return invalid(values, parsed.error);
  const v = parsed.data;
  const data = {
    name: v.name,
    subject: v.useEmail ? v.subject : null,
    emailBody: v.useEmail ? v.emailBody : null,
    smsBody: v.useSms ? v.smsBody : null,
  };
  if (!v.id) {
    const created = await db.campaign.create({ data });
    refreshGestion();
    redirect(`/gestion/invitations/${created.id}`);
  }
  const { count } = await db.campaign.updateMany({ where: { id: v.id, status: "brouillon" }, data });
  if (!count) return { message: "Cette invitation est déjà lancée : elle ne se modifie plus.", values };
  refreshGestion();
  return { ok: true, message: "Invitation enregistrée." };
}

/** Envoie l'invitation telle quelle à l'atelier (et à un numéro d'essai), sans toucher aux contacts. */
export async function sendTest(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  if (admin.demo) return { message: "Les envois sont désactivés dans la démonstration." };
  const values = formValues(formData);
  const campaign = await db.campaign.findUnique({ where: { id: values.id ?? "" } });
  if (!campaign) return { message: "Invitation introuvable." };
  const done: string[] = [];
  const errors: string[] = [];
  if (campaign.emailBody) {
    const to = values.testEmail?.trim().toLowerCase() || atelierEmail();
    if (!z.email().safeParse(to).success) return { message: "Adresse d'essai invalide.", values };
    const r = await sendInvitationMail({
      to,
      subject: `[Essai] ${campaign.subject ?? DEFAULT_SUBJECT}`,
      ...renderInvitationEmail(campaign.emailBody, "Eric", "essai"),
    });
    (r.ok ? done : errors).push(r.ok ? `e-mail envoyé à ${to}` : `e-mail : ${r.error}`);
  }
  if (campaign.smsBody && values.testPhone?.trim()) {
    const phone = normalizePhone(values.testPhone);
    if (!isFrenchMobile(phone)) return { message: "Numéro d'essai invalide : un portable en 06 ou 07.", values };
    const r = await sendSms(phone!, fill(campaign.smsBody, "Eric"));
    (r.ok ? done : errors).push(r.ok ? "SMS envoyé" : `SMS : ${r.error}`);
  }
  if (!done.length && !errors.length) return { message: "Indiquez un numéro pour l'essai du SMS.", values };
  return errors.length ? { message: `Essai incomplet. ${[...done, ...errors].join(" ; ")}.`, values } : { ok: true, message: `Essai : ${done.join(", ")}.` };
}

/** Lance l'envoi : un envoi en attente par contact joignable et par canal ; le cron les étale. */
export async function launchCampaign(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  if (admin.demo) return { message: "Les envois sont désactivés dans la démonstration." };
  const campaign = await db.campaign.findUnique({ where: { id: String(formData.get("id") ?? "") } });
  if (!campaign) return { message: "Invitation introuvable." };
  if (campaign.status !== "brouillon") return { message: "Cette invitation est déjà lancée." };
  const contacts = await db.contact.findMany({ select: { id: true, email: true, phone: true, optOutEmailAt: true, optOutSmsAt: true } });
  const rows: { campaignId: string; contactId: string; channel: string }[] = [];
  for (const c of contacts) {
    if (campaign.emailBody && c.email && !c.optOutEmailAt) rows.push({ campaignId: campaign.id, contactId: c.id, channel: "email" });
    if (campaign.smsBody && isFrenchMobile(c.phone) && !c.optOutSmsAt) rows.push({ campaignId: campaign.id, contactId: c.id, channel: "sms" });
  }
  if (!rows.length) return { message: "Aucun contact joignable : importez des contacts avant de lancer l'envoi." };
  await db.$transaction([
    db.campaignSend.createMany({ data: rows, skipDuplicates: true }),
    db.campaign.update({ where: { id: campaign.id }, data: { status: "en_cours", startedAt: new Date() } }),
  ]);
  refreshGestion();
  return { ok: true, message: `Envoi lancé : ${plural(rows.length, "message")} en file d'attente.` };
}

export async function setCampaignRunning(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const campaignId = String(formData.get("id") ?? "");
  const run = formData.get("run") === "true";
  const { count } = await db.campaign.updateMany({
    where: { id: campaignId, status: run ? "suspendue" : "en_cours" },
    data: { status: run ? "en_cours" : "suspendue" },
  });
  if (!count) return { message: "Rien à changer." };
  refreshGestion();
  return { ok: true, message: run ? "Envoi repris." : "Envoi suspendu : plus rien ne part jusqu'à la reprise." };
}

export async function deleteCampaign(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const campaignId = String(formData.get("id") ?? "");
  const campaign = await db.campaign.findUnique({ where: { id: campaignId }, select: { status: true } });
  if (!campaign) return { message: "Invitation introuvable." };
  if (campaign.status === "en_cours") return { message: "Suspendez l'envoi avant de supprimer l'invitation." };
  await db.campaign.delete({ where: { id: campaignId } });
  refreshGestion();
  redirect("/gestion/invitations");
}
