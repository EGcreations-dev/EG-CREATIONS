// Envoi d'e-mails par Resend (https://resend.com), sans dépendance : un simple appel HTTP.
// Tant que RESEND_API_KEY et MAIL_FROM ne sont pas renseignés, rien n'est envoyé et le site fonctionne comme avant.
import { site } from "./site";

export const isMailConfigured = Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM);

/** Adresses qui reçoivent les alertes de l'atelier (ATELIER_EMAIL, séparées par des virgules). */
export function atelierEmails(): string[] {
  const list = (process.env.ATELIER_EMAIL ?? "").split(",").map((e) => e.trim()).filter(Boolean);
  return list.length ? list : [site.email];
}

/** Adresse de réponse des e-mails envoyés aux clients : la première adresse de l'atelier. */
export function atelierEmail(): string {
  return atelierEmails()[0];
}

const SIGNATURE = `\n\n${site.name}\n${site.street}, ${site.postalCode} ${site.city}\n${site.phone}`;

/**
 * Envoie un e-mail en texte simple. Ne lève jamais d'erreur : un e-mail perdu ne doit pas bloquer l'atelier.
 * Plusieurs destinataires : un envoi chacun, pour qu'une adresse refusée n'empêche pas les autres.
 */
export async function sendMail(mail: { to: string | string[]; subject: string; text: string; replyTo?: string }): Promise<boolean> {
  if (!isMailConfigured) return false;
  if (Array.isArray(mail.to)) {
    const sent = await Promise.all(mail.to.map((to) => sendMail({ ...mail, to })));
    return sent.some(Boolean);
  }
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.MAIL_FROM,
        to: [mail.to],
        subject: mail.subject,
        text: mail.text + SIGNATURE,
        reply_to: mail.replyTo ?? atelierEmail(),
      }),
    });
    if (!response.ok) console.error("Envoi d'e-mail refusé :", response.status, await response.text());
    return response.ok;
  } catch (error) {
    console.error("Envoi d'e-mail impossible :", error);
    return false;
  }
}

/**
 * E-mail d'une invitation groupée : version HTML et texte, lien de désinscription en un clic
 * (en-têtes List-Unsubscribe, que Gmail et Yahoo demandent pour les envois groupés).
 */
export async function sendInvitationMail(mail: {
  to: string;
  subject: string;
  text: string;
  html: string;
  unsubscribeUrl: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (!isMailConfigured) return { ok: false, error: "E-mails non configurés" };
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.MAIL_FROM,
        to: [mail.to],
        subject: mail.subject,
        text: mail.text,
        html: mail.html,
        reply_to: atelierEmail(),
        headers: {
          "List-Unsubscribe": `<${mail.unsubscribeUrl}>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
      }),
    });
    if (response.ok) return { ok: true };
    const body = (await response.json().catch(() => null)) as { message?: string } | null;
    return { ok: false, error: (body?.message ?? `HTTP ${response.status}`).slice(0, 200) };
  } catch (error) {
    return { ok: false, error: String(error).slice(0, 200) };
  }
}
