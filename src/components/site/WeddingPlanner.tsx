"use client";

import { useState } from "react";
import { LOCALE, type Lang } from "@/lib/i18n";

// Repères courants du métier, à ajuster avec les délais réels de l'atelier.
const WEEKS_BEFORE = [16, 6, 2];

const COPY = {
  fr: {
    milestones: [
      { title: "Premier rendez-vous", text: "Choix du tissu, du modèle et prise de mesures." },
      { title: "Essayage", text: "Vous passez le costume, on règle les derniers détails." },
      { title: "Remise du costume", text: "Ajustements terminés, costume prêt, avec de la marge." },
    ],
    date: "Date du mariage",
    asap: "Dès que possible",
    before: (date: string) => `Avant le ${date}`,
    day: "Le grand jour",
    empty: "Indiquez la date : le calendrier de votre tenue s'affiche ici.",
    short: "Le délai est court. Appelez l'atelier : selon le tissu, une solution est souvent possible.",
  },
  en: {
    milestones: [
      { title: "First appointment", text: "Choosing the cloth and the model, and taking your measurements." },
      { title: "Fitting", text: "You try on the suit and we settle the final details." },
      { title: "Collecting the suit", text: "Adjustments finished, suit ready, with time to spare." },
    ],
    date: "Wedding date",
    asap: "As soon as possible",
    before: (date: string) => `Before ${date}`,
    day: "The big day",
    empty: "Enter the date: the timeline for your outfit will appear here.",
    short: "Time is short. Call the workshop: depending on the cloth, there is often a way.",
  },
};

export function WeddingPlanner({ lang }: { lang: Lang }) {
  const c = COPY[lang];
  const fmt = new Intl.DateTimeFormat(LOCALE[lang], { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const MILESTONES = c.milestones.map((m, i) => ({ ...m, weeksBefore: WEEKS_BEFORE[i] }));
  const [day, setDay] = useState("");
  const wedding = day ? new Date(`${day}T12:00:00Z`) : null;
  const valid = wedding && !Number.isNaN(wedding.getTime());
  const now = Date.now();

  return (
    <div className="flex flex-col gap-8 border border-rule bg-white p-6 sm:p-10">
      <label className="flex max-w-[320px] flex-col gap-2 font-medium">
        {c.date}
        <input type="date" value={day} onChange={(e) => setDay(e.target.value)} className="field" />
      </label>
      {valid ? (
        <ol aria-live="polite" className="flex flex-col">
          {MILESTONES.map((m) => {
            const date = new Date(wedding.getTime() - m.weeksBefore * 7 * 86_400_000);
            const late = date.getTime() < now;
            return (
              <li key={m.title} className="grid gap-x-8 gap-y-1 border-t border-rule py-5 sm:grid-cols-[220px_1fr]">
                <p className="font-serif text-2xl">{late ? c.asap : c.before(fmt.format(date))}</p>
                <div>
                  <p className="font-medium">{m.title}</p>
                  <p className="text-body">{m.text}</p>
                </div>
              </li>
            );
          })}
          <li className="grid gap-x-8 border-t border-ink py-5 sm:grid-cols-[220px_1fr]">
            <p className="font-serif text-2xl text-gold italic">{fmt.format(wedding)}</p>
            <p className="font-medium">{c.day}</p>
          </li>
        </ol>
      ) : (
        <p className="text-body">{c.empty}</p>
      )}
      {valid && wedding.getTime() - now < 6 * 7 * 86_400_000 && (
        <p className="border-l-2 border-gold bg-paper p-4 text-body">
          {c.short}
        </p>
      )}
    </div>
  );
}
