// Invitations groupées (e-mail et SMS) : modèles de message, fenêtres d'envoi autorisées,
// plafonds quotidiens et traitement des envois en attente par le cron.
import { db } from "./db";
import { isoDay, parisDate } from "./format";
import { isMailConfigured, sendInvitationMail } from "./mail";
import { site } from "./site";
import { isSmsConfigured, sendSms } from "./sms";
import { appBaseUrl } from "./stripe";
import { DEFAULT_EMAIL_BODY, DEFAULT_SMS, DEFAULT_SUBJECT, fill } from "./invitations-text";

export { DEFAULT_EMAIL_BODY, DEFAULT_SMS, DEFAULT_SUBJECT, fill };

export type Channel = "email" | "sms";

/** Plafonds par jour : l'offre gratuite de Resend autorise 100 e-mails par jour, confirmations comprises. */
export const DAILY_CAP: Record<Channel, number> = {
  email: Number(process.env.INVITATIONS_EMAILS_PAR_JOUR) || 80,
  sms: Number(process.env.INVITATIONS_SMS_PAR_JOUR) || 300,
};
/** Envois par passage du cron (toutes les 10 minutes). */
const BATCH: Record<Channel, number> = { email: 20, sms: 40 };

export function unsubscribeUrl(token: string): string {
  return `${appBaseUrl()}/desinscription/${token}`;
}

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** E-mail d'invitation : texte d'Eric, bouton vers le site, pied de page avec l'adresse et la désinscription. */
export function renderInvitationEmail(body: string, firstName: string | null, token: string) {
  const site_ = appBaseUrl();
  const unsub = unsubscribeUrl(token);
  const content = fill(body, firstName).trim();
  const footer = `${site.name}, ${site.street}, ${site.postalCode} ${site.city}, ${site.phone}`;
  const text = `${content}\n\nDécouvrir le site : ${site_}\n\n--\n${footer}\nVous recevez ce message car vous êtes en contact avec ${site.name}. Pour ne plus en recevoir : ${unsub}`;
  const paragraphs = content
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 16px">${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
  const html = `<!doctype html><html lang="fr"><body style="margin:0;background:#f4f1ec">
<div style="max-width:560px;margin:0 auto;padding:32px 20px;font-family:Georgia,'Times New Roman',serif;color:#2a2421">
<p style="margin:0 0 28px;font-size:26px;letter-spacing:.02em">E-G <span style="color:#a8875a">Création</span></p>
<div style="font-size:17px;line-height:1.6">${paragraphs}</div>
<p style="margin:28px 0"><a href="${site_}" style="display:inline-block;background:#b8986a;color:#1a1513;text-decoration:none;padding:14px 26px;font-family:Arial,sans-serif;font-size:14px;letter-spacing:.12em;text-transform:uppercase">Découvrir le site</a></p>
<hr style="border:0;border-top:1px solid #ddd5ca;margin:32px 0 16px">
<p style="margin:0;font-family:Arial,sans-serif;font-size:12px;line-height:1.6;color:#7a6f66">${escapeHtml(footer)}<br>
Vous recevez ce message car vous êtes en contact avec ${escapeHtml(site.name)}. <a href="${unsub}" style="color:#7a6f66">Ne plus recevoir de messages</a></p>
</div></body></html>`;
  return { text, html, unsubscribeUrl: unsub };
}

// ---------- Fenêtres d'envoi ----------

function parisParts(d: Date) {
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", weekday: "short", hour: "2-digit", hourCycle: "h23" }).formatToParts(d);
  return { weekday: p.find((x) => x.type === "weekday")!.value, hour: Number(p.find((x) => x.type === "hour")!.value) };
}

/** Jours fériés français (fixes, plus lundi de Pâques, Ascension et lundi de Pentecôte). */
function isFrenchHoliday(day: string): boolean {
  const [y, m, d] = day.split("-").map(Number);
  if (["01-01", "05-01", "05-08", "07-14", "08-15", "11-01", "11-11", "12-25"].includes(day.slice(5))) return true;
  // Pâques (algorithme de Meeus)
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, dd = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - dd - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, mm = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * mm + 114) / 31), dayOf = ((h + l - 7 * mm + 114) % 31) + 1;
  const easter = Date.UTC(y, month - 1, dayOf);
  const t = Date.UTC(y, m - 1, d);
  return [1, 39, 50].some((n) => t === easter + n * 86400000);
}

/**
 * SMS : du lundi au samedi, de 8 h à 20 h, hors jours fériés (règles de la prospection par SMS).
 * E-mails : tous les jours de 8 h à 21 h, par courtoisie.
 */
export function canSendNow(channel: Channel, now = new Date()): { ok: boolean; reason?: string } {
  const { weekday, hour } = parisParts(now);
  if (channel === "sms") {
    if (weekday === "Sun" || isFrenchHoliday(isoDay(now))) return { ok: false, reason: "pas de SMS le dimanche ni les jours fériés" };
    if (hour < 8 || hour >= 20) return { ok: false, reason: "SMS envoyés entre 8 h et 20 h" };
  } else if (hour < 8 || hour >= 21) return { ok: false, reason: "e-mails envoyés entre 8 h et 21 h" };
  return { ok: true };
}

export function channelReady(channel: Channel): boolean {
  return channel === "email" ? isMailConfigured : isSmsConfigured;
}

/** Envois déjà faits aujourd'hui (heure de Paris) sur ce canal. */
export async function sentToday(channel: Channel, now = new Date()): Promise<number> {
  return db.campaignSend.count({ where: { channel, status: "envoye", sentAt: { gte: parisDate(isoDay(now), "00:00") } } });
}

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Un passage du cron : réserve un lot d'envois en attente par canal, les envoie, note le résultat. */
export async function processInvitations(now = new Date()) {
  const report: Record<Channel, { sent: number; failed: number; skipped?: string }> = {
    email: { sent: 0, failed: 0 },
    sms: { sent: 0, failed: 0 },
  };
  // Un passage interrompu laisse des envois « en cours » : on les remet en attente au bout de 30 minutes.
  await db.campaignSend.updateMany({
    where: { status: "envoi", claimedAt: { lt: new Date(now.getTime() - 30 * 60000) } },
    data: { status: "attente", claimedAt: null },
  });

  for (const channel of ["email", "sms"] as Channel[]) {
    if (!channelReady(channel)) {
      report[channel].skipped = "canal non configuré";
      continue;
    }
    const window = canSendNow(channel, now);
    if (!window.ok) {
      report[channel].skipped = window.reason;
      continue;
    }
    const room = Math.min(DAILY_CAP[channel] - (await sentToday(channel, now)), BATCH[channel]);
    if (room <= 0) {
      report[channel].skipped = "plafond du jour atteint";
      continue;
    }
    // Réservation atomique : deux passages simultanés ne prennent jamais le même envoi.
    const claimed = await db.$queryRaw<{ id: string }[]>`
      UPDATE "CampaignSend" SET status = 'envoi', "claimedAt" = now()
      WHERE id IN (
        SELECT s.id FROM "CampaignSend" s JOIN "Campaign" c ON c.id = s."campaignId"
        WHERE s.status = 'attente' AND s.channel = ${channel} AND c.status = 'en_cours'
        ORDER BY s."createdAt" LIMIT ${room} FOR UPDATE OF s SKIP LOCKED
      ) RETURNING id`;
    if (!claimed.length) continue;
    const sends = await db.campaignSend.findMany({
      where: { id: { in: claimed.map((c) => c.id) } },
      include: { contact: true, campaign: true },
    });
    for (const s of sends) {
      const { contact, campaign } = s;
      const optedOut = channel === "email" ? contact.optOutEmailAt : contact.optOutSmsAt;
      const target = channel === "email" ? contact.email : contact.phone;
      if (optedOut || !target) {
        await db.campaignSend.update({ where: { id: s.id }, data: { status: "ignore", error: optedOut ? "désinscrit" : "coordonnée manquante" } });
        continue;
      }
      const result =
        channel === "email"
          ? await sendInvitationMail({
              to: target,
              subject: campaign.subject ?? DEFAULT_SUBJECT,
              ...renderInvitationEmail(campaign.emailBody ?? DEFAULT_EMAIL_BODY, contact.firstName, contact.token),
            })
          : await sendSms(target, fill(campaign.smsBody ?? DEFAULT_SMS, contact.firstName));
      await db.campaignSend.update({
        where: { id: s.id },
        data: result.ok ? { status: "envoye", sentAt: new Date(), error: null } : { status: "echec", error: result.error ?? "échec" },
      });
      report[channel][result.ok ? "sent" : "failed"]++;
      await pause(channel === "email" ? 600 : 250); // Resend accepte 2 envois par seconde
    }
  }

  // Une invitation sans envoi restant est terminée.
  const running = await db.campaign.findMany({ where: { status: "en_cours" }, select: { id: true } });
  for (const c of running) {
    const left = await db.campaignSend.count({ where: { campaignId: c.id, status: { in: ["attente", "envoi"] } } });
    if (left === 0) await db.campaign.update({ where: { id: c.id }, data: { status: "terminee" } });
  }
  return report;
}
