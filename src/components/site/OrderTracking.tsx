import Link from "next/link";
import { ORDER_STEPS, type OrderStep } from "@/lib/constants";
import { euros, hour, longDate } from "@/lib/format";
import { href, LOCALE, type Lang } from "@/lib/i18n";

const TZ = "Europe/Paris";

const COPY = {
  fr: {
    /** Les étapes telles qu'on les annonce au client (côté atelier : ORDER_STEPS). */
    steps: {
      mesures: { label: "Mesures prises", text: "Vos mesures sont prises. La commande part en fabrication." },
      fabrication: { label: "En fabrication", text: "Votre pièce est en cours de confection." },
      essayage: { label: "Essayage prêt", text: "Votre pièce vous attend pour l'essayage. Prenez rendez-vous avec l'atelier." },
      pret: { label: "À retirer", text: "Votre pièce est terminée. Vous pouvez venir la retirer à l'atelier." },
      livre: { label: "Livrée", text: "Commande livrée. Merci de votre confiance." },
    } as Record<OrderStep, { label: string; text: string }>,
    progress: (label: string, n: number, total: number) => `Avancement : ${label}, étape ${n} sur ${total}`,
    fitting: (d: Date) => `Essayage prévu ${longDate(d)} à ${hour(d)}.`,
    toConfirm: "Prix à confirmer avec l'atelier",
    settled: "Commande réglée",
    balance: (paid: string, left: string) => `Déjà réglé : ${paid}. Reste à régler : ${left}`,
    money: (cents: number) => euros(cents),
    deposit: "Régler l'acompte en ligne" as string | null,
    bookFitting: "Réserver l'essayage",
  },
  en: {
    steps: {
      mesures: { label: "Measurements taken", text: "Your measurements have been taken. The order is going into the making." },
      fabrication: { label: "In the making", text: "Your piece is being made." },
      essayage: { label: "Ready to fit", text: "Your piece is ready for its fitting. Book an appointment with the workshop." },
      pret: { label: "Ready to collect", text: "Your piece is finished. You can collect it from the workshop." },
      livre: { label: "Delivered", text: "Order delivered. Thank you for your trust." },
    } as Record<OrderStep, { label: string; text: string }>,
    progress: (label: string, n: number, total: number) => `Progress: ${label}, step ${n} of ${total}`,
    fitting: (d: Date) => {
      const day = new Intl.DateTimeFormat(LOCALE.en, { weekday: "long", day: "numeric", month: "long", timeZone: TZ }).format(d);
      const time = new Intl.DateTimeFormat(LOCALE.en, { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: TZ }).format(d);
      return `Fitting booked for ${day} at ${time}.`;
    },
    toConfirm: "Price to be confirmed with the workshop",
    settled: "Order settled",
    balance: (paid: string, left: string) => `Settled so far: ${paid}. Balance: ${left}`,
    money: (cents: number) =>
      new Intl.NumberFormat(LOCALE.en, { style: "currency", currency: "EUR", maximumFractionDigits: cents % 100 === 0 ? 0 : 2 }).format(cents / 100),
    // Pas de paiement en ligne proposé sur le site anglais : le lien de paiement reste réservé au français.
    deposit: null,
    bookFitting: "Book the fitting",
  },
};
const STEPS = Object.keys(ORDER_STEPS) as OrderStep[];

export type TrackedOrder = {
  id: string;
  piece: string;
  fabricLabel: string;
  step: string;
  fittingAt: Date | null;
  priceCents: number | null;
  depositCents: number | null;
  paidCents: number;
  stripeUrl: string | null;
};

/** Suivi d'une commande dans l'espace client : où en est la pièce, l'essayage, ce qu'il reste à régler. */
export function OrderTracking({ order, lang }: { order: TrackedOrder; lang: Lang }) {
  const c = COPY[lang];
  const current = Math.max(0, STEPS.indexOf(order.step as OrderStep));
  const step = c.steps[STEPS[current]];
  const remaining = order.priceCents == null ? null : Math.max(0, order.priceCents - order.paidCents);
  const depositDue = order.depositCents != null && order.paidCents < order.depositCents;

  return (
    <li className="flex flex-col gap-5 border border-line bg-ink p-4 lg:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="text-2xl break-words lg:text-[28px]">{order.piece}</h3>
        <p className="text-[15px] text-silver">{order.fabricLabel}</p>
      </div>

      <ol className="grid grid-cols-5 gap-1.5" aria-label={c.progress(step.label, current + 1, STEPS.length)}>
        {STEPS.map((id, i) => (
          <li key={id} aria-current={i === current ? "step" : undefined} className="flex flex-col gap-2">
            <span aria-hidden="true" className={`h-1 ${i <= current ? "bg-gold" : "bg-line"}`} />
            <span className={`text-[13px] leading-tight max-sm:sr-only ${i === current ? "font-medium text-gold" : i < current ? "text-white" : "text-silver"}`}>
              {c.steps[id].label}
            </span>
          </li>
        ))}
      </ol>

      <div className="flex flex-col gap-1">
        <p className="eyebrow text-gold">{step.label}</p>
        <p className="text-[17px] leading-normal">{step.text}</p>
        {order.fittingAt && current <= STEPS.indexOf("essayage") ? (
          <p className="text-[17px]">{c.fitting(order.fittingAt)}</p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-line pt-4 text-[15px] text-silver">
        <p>
          {remaining == null
            ? c.toConfirm
            : remaining === 0
              ? c.settled
              : c.balance(c.money(order.paidCents), c.money(remaining))}
        </p>
        {depositDue && order.stripeUrl && c.deposit ? (
          <a href={order.stripeUrl} className="btn btn-gold">
            {c.deposit}
          </a>
        ) : STEPS[current] === "essayage" && !order.fittingAt ? (
          <Link href={href(lang, "/#rdv")} className="btn btn-gold">
            {c.bookFitting}
          </Link>
        ) : null}
      </div>
    </li>
  );
}
