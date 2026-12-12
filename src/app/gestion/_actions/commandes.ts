"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth0";
import { ORDER_STEPS, type OrderStep } from "@/lib/constants";
import { db } from "@/lib/db";
import { euros, parisDate } from "@/lib/format";
import { sendOrderStep } from "@/lib/messages";
import { appBaseUrl, getStripe } from "@/lib/stripe";
import type { FormState } from "@/components/gestion/util";
import {
  cents,
  choice,
  fieldError,
  formValues,
  id,
  invalid,
  optionalCents,
  optionalDay,
  optionalId,
  optionalText,
  optionalTime,
  refreshGestion,
  requiredText,
} from "./shared";

const maybeId = z
  .string()
  .max(40)
  .optional()
  .transform((s) => s || null);

const createSchema = z.object({
  clientId: z.string().min(1, "Choisissez un client").max(40),
  piece: requiredText("Indiquez la pièce commandée", 120),
  fabricId: z.string().min(1, "Choisissez un tissu du catalogue").max(40),
  lapelStyleId: optionalId,
  vestStyleId: optionalId,
  // Absents du formulaire quand le catalogue n'a ni tissu de chemise ni bouton.
  shirtFabricId: maybeId,
  buttonId: maybeId,
  shirtButtonId: maybeId,
  details: optionalText(2000),
  price: optionalCents,
  deposit: optionalCents,
});

export async function createOrder(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const values = formValues(formData);
  const parsed = createSchema.safeParse(values);
  if (!parsed.success) return invalid(values, parsed.error);
  const data = parsed.data;

  if (data.price != null && data.deposit != null && data.deposit > data.price) {
    return fieldError(values, "deposit", "L'acompte ne peut pas dépasser le prix.");
  }
  const [client, fabric] = await Promise.all([
    db.client.findUnique({ where: { id: data.clientId }, select: { id: true } }),
    db.fabric.findUnique({ where: { id: data.fabricId } }),
  ]);
  if (!client) return fieldError(values, "clientId", "Ce client n'existe plus.");
  if (!fabric) return fieldError(values, "fabricId", "Ce tissu n'existe plus.");
  const styleIds = [data.lapelStyleId, data.vestStyleId].filter((s): s is string => Boolean(s));
  if (styleIds.length && (await db.style.count({ where: { id: { in: styleIds } } })) !== new Set(styleIds).size) {
    return fieldError(values, "lapelStyleId", "Ce style n'existe plus.");
  }
  if (data.shirtFabricId && !(await db.fabric.findUnique({ where: { id: data.shirtFabricId }, select: { id: true } }))) {
    return fieldError(values, "shirtFabricId", "Ce tissu n'existe plus.");
  }
  for (const field of ["buttonId", "shirtButtonId"] as const) {
    const buttonId = data[field];
    if (buttonId && !(await db.button.findUnique({ where: { id: buttonId }, select: { id: true } }))) {
      return fieldError(values, field, "Ce bouton n'existe plus.");
    }
  }

  const order = await db.order.create({
    data: {
      clientId: client.id,
      piece: data.piece,
      fabricId: fabric.id,
      fabricLabel: fabric.name,
      lapelStyleId: data.lapelStyleId,
      vestStyleId: data.vestStyleId,
      shirtFabricId: data.shirtFabricId,
      buttonId: data.buttonId,
      shirtButtonId: data.shirtButtonId,
      details: data.details,
      priceCents: data.price,
      depositCents: data.deposit,
    },
  });
  refreshGestion();
  redirect(`/gestion/commandes/${order.id}`);
}

const STEPS = Object.keys(ORDER_STEPS) as OrderStep[];
const advanceSchema = z.object({ id, from: choice(ORDER_STEPS) });

/** Passe à l'étape suivante. `from` rend le double clic sans effet. */
export async function advanceOrderStep(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = advanceSchema.safeParse(formValues(formData));
  if (!parsed.success) return { message: "Demande invalide." };
  const next = STEPS[STEPS.indexOf(parsed.data.from) + 1];
  if (!next) return { message: "Cette commande est déjà livrée." };

  const { count } = await db.order.updateMany({
    where: { id: parsed.data.id, step: parsed.data.from },
    data: { step: next },
  });
  refreshGestion();
  // Le client suit sa commande dans son espace ; l'essayage et le retrait lui sont aussi annoncés par e-mail.
  if (count > 0) {
    const order = await db.order.findUnique({ where: { id: parsed.data.id }, include: { client: true } });
    if (order && (await sendOrderStep(order, next))) return { ok: true, message: "Le client est prévenu par e-mail." };
  }
  return { ok: true };
}

const fittingSchema = z.object({ id, day: optionalDay, time: optionalTime });

/** Planifie l'essayage ; jour et heure vides retirent la date. */
export async function scheduleFitting(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const values = formValues(formData);
  const parsed = fittingSchema.safeParse(values);
  if (!parsed.success) return invalid(values, parsed.error);
  const { id: orderId, day, time } = parsed.data;
  if (day && !time) return fieldError(values, "time", "Indiquez l'heure de l'essayage.");
  if (time && !day) return fieldError(values, "day", "Indiquez le jour de l'essayage.");

  const { count } = await db.order.updateMany({
    where: { id: orderId },
    data: { fittingAt: day ? parisDate(day, time) : null },
  });
  if (count === 0) return { message: "Cette commande n'existe plus." };
  refreshGestion();
  return { ok: true, message: day ? "Essayage planifié." : "Essayage retiré." };
}

const paymentSchema = z.object({ id, amount: cents });

/** Règlement reçu hors Stripe : espèces, chèque ou virement. */
export async function recordPayment(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const values = formValues(formData);
  const parsed = paymentSchema.safeParse(values);
  if (!parsed.success) return invalid(values, parsed.error);
  const { id: orderId, amount } = parsed.data;
  if (amount <= 0) return fieldError(values, "amount", "Indiquez un montant supérieur à zéro.");

  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) return { message: "Cette commande n'existe plus." };
  if (order.priceCents != null && order.paidCents + amount > order.priceCents) {
    return fieldError(
      values,
      "amount",
      `Ce montant dépasse le reste dû (${euros(order.priceCents - order.paidCents)}).`,
    );
  }

  await db.order.update({ where: { id: order.id }, data: { paidCents: { increment: amount } } });
  refreshGestion();
  return { ok: true, message: `Règlement de ${euros(amount)} enregistré.` };
}

const linkSchema = z.object({ id });

/** Crée la page de paiement Stripe de l'acompte. Seul le webhook crédite la commande. */
export async function createDepositLink(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = linkSchema.safeParse(formValues(formData));
  if (!parsed.success) return { message: "Demande invalide." };

  const order = await db.order.findUnique({ where: { id: parsed.data.id }, include: { client: true } });
  if (!order) return { message: "Cette commande n'existe plus." };
  if (!order.depositCents) return { message: "Aucun acompte n'est défini pour cette commande." };
  if (order.paidCents >= order.depositCents) return { message: "L'acompte est déjà réglé." };

  const stripe = getStripe();
  if (!stripe) return { message: "Stripe n'est pas encore configuré." };

  try {
    // Un ancien lien encore ouvert est fermé : un paiement dessus ne serait plus rattaché à la commande.
    if (order.stripeSessionId) {
      const previous = await stripe.checkout.sessions.retrieve(order.stripeSessionId);
      if (previous.status === "complete") {
        return { message: "Un paiement vient d'être fait sur le lien précédent. Il sera enregistré dans un instant." };
      }
      if (previous.status === "open") await stripe.checkout.sessions.expire(previous.id);
    }

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      locale: "fr",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "eur",
            // Reste de l'acompte : égal à l'acompte entier tant que rien n'a été versé.
            unit_amount: order.depositCents - order.paidCents,
            product_data: { name: `Acompte, ${order.piece} sur mesure` },
          },
        },
      ],
      customer_email: order.client.email ?? undefined,
      metadata: { orderId: order.id },
      success_url: `${appBaseUrl()}/paiement/merci?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appBaseUrl()}/paiement/annule`,
      custom_text: {
        submit: {
          message:
            "Acompte sur une commande sur mesure, non remboursable : pas de droit de rétractation (article L221-28 du Code de la consommation).",
        },
      },
    });
    if (!session.url) return { message: "Stripe n'a pas renvoyé de lien de paiement." };

    await db.order.update({
      where: { id: order.id },
      data: { stripeSessionId: session.id, stripeUrl: session.url },
    });
  } catch (error) {
    console.error("Création du lien d'acompte Stripe :", error);
    return { message: "Stripe a refusé la création du lien. Réessayez dans un instant." };
  }

  refreshGestion();
  return { ok: true, message: "Lien d'acompte créé." };
}
