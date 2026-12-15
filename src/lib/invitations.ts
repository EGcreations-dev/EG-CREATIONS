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

/** Ce que le nouveau site permet : repris sous le texte d'Eric, dans l'e-mail et sur la page d'atterrissage. */
const EMAIL_FEATURES = [
  { title: "Créer son costume en 3D", text: "Tissu, coupe, revers, gilet, chemise : composez votre tenue et voyez-la prendre forme.", path: "/atelier" },
  { title: "Trouver sa coupe", text: "Quelques questions sur l'occasion et votre style, et une proposition sur mesure.", path: "/conseil" },
  { title: "Prendre rendez-vous", text: "À l'atelier, rue de Ponthieu, ou chez vous : choisissez votre créneau en ligne.", path: "/#rdv" },
  { title: "Suivre sa commande", text: "Mesures, fabrication, essayage : chaque étape dans votre espace client.", path: "/mon-espace" },
];

const SERIF = "Georgia,'Times New Roman',serif";
const SANS = "Helvetica,Arial,sans-serif";

/**
 * E-mail d'invitation : en-tête au logo, photo, texte d'Eric, bouton vers la page d'accueil des invités
 * (/bienvenue), les nouveautés du site, puis l'adresse et la désinscription. Mise en page en tableaux,
 * styles en ligne : lisible dans Gmail, Outlook et Apple Mail, sur ordinateur comme sur téléphone.
 */
export function renderInvitationEmail(body: string, firstName: string | null, token: string) {
  const base = appBaseUrl();
  const landing = `${base}/bienvenue`;
  const unsub = unsubscribeUrl(token);
  const content = fill(body, firstName).trim();
  const address = `${site.street}, ${site.postalCode} ${site.city}`;
  const text = [
    content,
    `Découvrir le nouveau site : ${landing}`,
    "Sur le site :\n" + EMAIL_FEATURES.map((f) => `- ${f.title} : ${base}${f.path}`).join("\n"),
    `--\n${site.name}, ${address}\n${site.phone} · ${site.hours}`,
    `Vous recevez ce message car vous êtes en contact avec ${site.name}. Pour ne plus en recevoir : ${unsub}`,
  ].join("\n\n");

  const paragraphs = content
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 18px">${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
  const features = [EMAIL_FEATURES.slice(0, 2), EMAIL_FEATURES.slice(2)]
    .map(
      (row) =>
        `<tr>${row
          .map(
            (f) => `<td class="col" width="50%" valign="top" style="padding:0 12px 26px;width:50%">
<a href="${base}${f.path}" style="text-decoration:none;color:#29221f">
<p style="margin:0 0 6px;font-family:${SERIF};font-size:19px;line-height:1.25;color:#29221f">${escapeHtml(f.title)}</p>
<p style="margin:0 0 8px;font-family:${SANS};font-size:14px;line-height:1.55;color:#5e584e">${escapeHtml(f.text)}</p>
<p style="margin:0;font-family:${SANS};font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#8a6d45">Découvrir&nbsp;&rarr;</p>
</a></td>`,
          )
          .join("")}</tr>`,
    )
    .join("");

  const html = `<!doctype html>
<html lang="fr" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${escapeHtml(site.name)}</title>
<style>
@media (max-width:620px){
  .wrap{width:100%!important}
  .pad{padding-left:24px!important;padding-right:24px!important}
  .col{display:block!important;width:100%!important}
  .hero{height:auto!important}
}
</style>
</head>
<body style="margin:0;padding:0;background:#efe9df">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#efe9df">Votre tailleur rue de Ponthieu ouvre son nouveau site : costume en 3D, tissus et rendez-vous en ligne.&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#efe9df">
<tr><td align="center" style="padding:28px 12px">
<table role="presentation" class="wrap" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;background:#ffffff">

<tr><td align="center" style="background:#f8f5ef;padding:30px 24px 26px;border-bottom:1px solid #e4dccf">
<a href="${landing}"><img src="${base}/images/email/logo.png" width="150" height="92" alt="${escapeHtml(site.name)}" style="display:block;width:150px;height:auto;border:0"></a>
<p style="margin:12px 0 0;font-family:${SANS};font-size:11px;letter-spacing:.28em;text-transform:uppercase;color:#8a6d45">Tailleur · Paris 8e</p>
</td></tr>

<tr><td><a href="${landing}"><img class="hero" src="${base}/images/email/invitation.jpg" width="600" height="300" alt="Un homme en smoking bleu nuit et nœud papillon rouge" style="display:block;width:100%;max-width:600px;height:auto;border:0"></a></td></tr>

<tr><td class="pad" style="padding:40px 48px 8px">
<p style="margin:0 0 18px;font-family:${SANS};font-size:11px;letter-spacing:.28em;text-transform:uppercase;color:#8a6d45">Nouveau site</p>
<div style="font-family:${SERIF};font-size:18px;line-height:1.65;color:#29221f">${paragraphs}</div>
</td></tr>

<tr><td class="pad" style="padding:10px 48px 40px">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td style="background:#b69a72">
<a href="${landing}" style="display:inline-block;padding:16px 30px;font-family:${SANS};font-size:13px;font-weight:bold;letter-spacing:.16em;text-transform:uppercase;color:#1a1513;text-decoration:none">Découvrir le nouveau site</a>
</td></tr></table>
</td></tr>

<tr><td class="pad" style="padding:34px 36px 8px;border-top:1px solid #e4dccf;background:#fbf9f5">
<p style="margin:0 12px 24px;font-family:${SERIF};font-size:24px;line-height:1.2;color:#29221f">Sur le site</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${features}</table>
</td></tr>

<tr><td class="pad" style="background:#29221f;padding:30px 48px;font-family:${SANS};font-size:13px;line-height:1.7;color:#cdc7ba">
<p style="margin:0 0 4px;font-family:${SERIF};font-size:20px;color:#ffffff">${escapeHtml(site.name)}</p>
<p style="margin:0">${escapeHtml(address)}<br>${escapeHtml(site.hours)}<br>
<a href="${site.phoneHref}" style="color:#d9bb84;text-decoration:none">${escapeHtml(site.phone)}</a> · <a href="${base}" style="color:#d9bb84;text-decoration:none">egcreation.fr</a> · <a href="${site.instagram}" style="color:#d9bb84;text-decoration:none">Instagram</a></p>
</td></tr>

</table>
<table role="presentation" class="wrap" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px">
<tr><td class="pad" style="padding:20px 48px;font-family:${SANS};font-size:12px;line-height:1.6;color:#7a6f66;text-align:center">
Vous recevez ce message car vous êtes en contact avec ${escapeHtml(site.name)}.<br>
<a href="${unsub}" style="color:#7a6f66">Ne plus recevoir de messages</a>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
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
