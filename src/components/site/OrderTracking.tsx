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
    balance: (paid: string, total: string, left: string) => `${paid} réglés sur ${total}. Reste à régler : ${left}`,
    money: (cents: number) => euros(cents),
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
    balance: (paid: string, total: string, left: string) => `${paid} paid of ${total}. Balance due: ${left}`,
    money: (cents: number) =>
      new Intl.NumberFormat(LOCALE.en, { style: "currency", currency: "EUR", maximumFractionDigits: cents % 100 === 0 ? 0 : 2 }).format(cents / 100),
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
};

/** Suivi d'une commande dans l'espace client : où en est la pièce, l'essayage, ce qu'il reste à régler. */
export function OrderTracking({ order, lang }: { order: TrackedOrder; lang: Lang }) {
  const c = COPY[lang];
  const current = Math.max(0, STEPS.indexOf(order.step as OrderStep));
  const step = c.steps[STEPS[current]];
  const done = STEPS[current] === "livre";
  const remaining = order.priceCents == null ? null : Math.max(0, order.priceCents - order.paidCents);
  const paidShare = order.priceCents ? Math.min(1, order.paidCents / order.priceCents) : 0;
  const fitting = order.fittingAt && current <= STEPS.indexOf("essayage") ? order.fittingAt : null;

  return (
    <li className="flex flex-col gap-6 border border-line bg-ink p-5 lg:p-7">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h3 className="text-2xl break-words lg:text-[28px]">{order.piece}</h3>
          <p className="mt-1 text-[15px] text-silver">{order.fabricLabel}</p>
        </div>
        <p className={`border px-3 py-1 text-[13px] tracking-wide ${done ? "border-line text-silver" : "border-gold text-gold"}`}>{step.label}</p>
      </div>

      {/* Frise : une pastille par étape, reliées par un filet ; la ligne dorée avance avec la commande. */}
      <ol className="relative grid grid-cols-5" aria-label={c.progress(step.label, current + 1, STEPS.length)}>
        <span aria-hidden="true" className="absolute top-3.5 right-[10%] left-[10%] h-px bg-line" />
        <span
          aria-hidden="true"
          className="absolute top-3.5 left-[10%] h-px bg-gold transition-[width] duration-500"
          style={{ width: `${(current / (STEPS.length - 1)) * 80}%` }}
        />
        {STEPS.map((id, i) => (
          <li key={id} aria-current={i === current ? "step" : undefined} className="relative flex flex-col items-center gap-2 text-center">
            <span
              aria-hidden="true"
              className={`grid size-7 place-items-center rounded-full border text-[12px] ${
                i < current ? "border-gold bg-gold text-ink" : i === current ? "border-gold bg-night text-gold ring-4 ring-gold/20" : "border-line bg-night text-silver"
              }`}
            >
              {i < current ? "✓" : i + 1}
            </span>
            <span className={`text-[13px] leading-tight max-sm:sr-only ${i === current ? "font-medium text-gold" : i < current ? "text-white" : "text-silver"}`}>
              {c.steps[id].label}
            </span>
          </li>
        ))}
      </ol>

      <div className="flex flex-col gap-1.5 bg-panel/60 p-4">
        <p className="text-[17px] leading-normal">{step.text}</p>
        {fitting && (
          <p className="text-[17px] text-gold">{c.fitting(fitting)}</p>
        )}
      </div>

      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-56 flex-1 flex-col gap-2">
          <p className="text-[15px] text-silver">
            {remaining == null
              ? c.toConfirm
              : remaining === 0
                ? c.settled
                : c.balance(c.money(order.paidCents), c.money(order.priceCents!), c.money(remaining))}
          </p>
          {remaining != null && (
            <span aria-hidden="true" className="block h-1 max-w-sm bg-line">
              <span className="block h-full bg-gold" style={{ width: `${paidShare * 100}%` }} />
            </span>
          )}
        </div>
        {STEPS[current] === "essayage" && !order.fittingAt ? (
          <Link href={href(lang, "/#rdv")} className="btn btn-gold">
            {c.bookFitting}
          </Link>
        ) : null}
      </div>
    </li>
  );
}
