// Messages automatiques : alerte à l'atelier, confirmation et rappel de rendez-vous, avancement d'une commande.
import { NEEDS, type OrderStep } from "./constants";
import { hour, longDate } from "./format";
import { atelierEmails, sendMail } from "./mail";
import { site } from "./site";
import { appBaseUrl } from "./stripe";

type Appointment = {
  startsAt: Date;
  need: string;
  place: string;
  address: string | null;
  name: string;
  phone: string;
  email: string | null;
  message: string | null;
  /** Création de l'atelier ou réponses du questionnaire jointes à la demande. */
  creation?: string | null;
};

const needOf = (a: Appointment) => (NEEDS as Record<string, string>)[a.need] ?? a.need;
const whenOf = (a: Appointment) => `${longDate(a.startsAt)} à ${hour(a.startsAt)}`;
const whereOf = (a: Appointment) =>
  a.place === "domicile"
    ? `à votre domicile${a.address ? ` (${a.address})` : ""}`
    : `à l'atelier, ${site.street}, ${site.postalCode} ${site.city}`;

/** Prévient l'atelier qu'une demande vient d'arriver du site. */
export function notifyAtelierOfRequest(a: Appointment): Promise<boolean> {
  return sendMail({
    to: atelierEmails(),
    replyTo: a.email ?? undefined,
    subject: `Nouvelle demande de rendez-vous : ${a.name}, ${whenOf(a)}`,
    text: [
      `${a.name} demande un rendez-vous ${whenOf(a)}.`,
      "",
      `Besoin : ${needOf(a)}`,
      `Lieu : ${a.place === "domicile" ? `à domicile, ${a.address ?? "adresse non précisée"}` : "à l'atelier"}`,
      `Téléphone : ${a.phone}`,
      a.email ? `E-mail : ${a.email}` : "",
      a.message ? `Message : ${a.message}` : "",
      a.creation ? `\nJoint à la demande :\n${a.creation}` : "",
      "",
      `Confirmer ou annuler : ${appBaseUrl()}/gestion/rendez-vous`,
    ]
      .filter((line, i, all) => line !== "" || all[i - 1] !== "")
      .join("\n"),
  });
}

/** Prévient l'atelier qu'un client vient d'envoyer une création depuis l'atelier de création. */
export function notifyAtelierOfCreation(c: { name: string; email: string; title: string; summary: string }): Promise<boolean> {
  return sendMail({
    to: atelierEmails(),
    replyTo: c.email || undefined,
    subject: `Nouvelle création envoyée : ${c.name}, ${c.title}`,
    text: [
      `${c.name}${c.email ? ` (${c.email})` : ""} vous envoie sa création « ${c.title} » :`,
      c.summary,
      "",
      `La retrouver et préparer la commande : ${appBaseUrl()}/gestion`,
    ].join("\n"),
  });
}

/** Confirme le rendez-vous au client, quand le tailleur valide sa demande. */
export async function sendConfirmation(a: Appointment): Promise<boolean> {
  if (!a.email) return false;
  return sendMail({
    to: a.email,
    subject: `Votre rendez-vous du ${longDate(a.startsAt)} est confirmé`,
    text: [
      `Bonjour ${a.name},`,
      "",
      `Votre rendez-vous est confirmé : ${whenOf(a)}, ${whereOf(a)}.`,
      `Objet : ${needOf(a)}.`,
      "",
      `Un empêchement ? Appelez ${site.tailor} au ${site.phone}, ou répondez à cet e-mail.`,
      "",
      "À bientôt,",
      site.tailor,
    ].join("\n"),
  });
}

/** Rappel envoyé la veille du rendez-vous. */
export async function sendReminder(a: Appointment): Promise<boolean> {
  if (!a.email) return false;
  return sendMail({
    to: a.email,
    subject: `Rappel : votre rendez-vous de demain à ${hour(a.startsAt)}`,
    text: [
      `Bonjour ${a.name},`,
      "",
      `Nous vous attendons demain, ${whenOf(a)}, ${whereOf(a)}.`,
      "",
      `Un empêchement ? Appelez ${site.tailor} au ${site.phone}, ou répondez à cet e-mail.`,
      "",
      "À demain,",
      site.tailor,
    ].join("\n"),
  });
}

/** Étapes annoncées au client par e-mail ; les autres se lisent dans son espace. */
const STEP_NEWS: Partial<Record<OrderStep, { subject: string; line: string }>> = {
  essayage: {
    subject: "Votre commande est prête pour l'essayage",
    line: "est prête pour l'essayage. Appelez l'atelier ou réservez un créneau en ligne pour venir l'essayer",
  },
  pret: {
    subject: "Votre commande vous attend à l'atelier",
    line: "est terminée. Vous pouvez venir la retirer à l'atelier, sur rendez-vous",
  },
};

/** Prévient le client que sa commande vient d'avancer. */
export async function sendOrderStep(
  order: { piece: string; client: { firstName: string; email: string | null } },
  step: OrderStep,
): Promise<boolean> {
  const news = STEP_NEWS[step];
  if (!news || !order.client.email) return false;
  return sendMail({
    to: order.client.email,
    subject: news.subject,
    text: [
      `Bonjour ${order.client.firstName},`,
      "",
      `Votre commande (${order.piece}) ${news.line}.`,
      "",
      `Prendre rendez-vous : ${appBaseUrl()}/#rdv`,
      `Suivre votre commande : ${appBaseUrl()}/mon-espace`,
      "",
      "À bientôt,",
      site.tailor,
    ].join("\n"),
  });
}
