"use client";

import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import { fabricSwatchStyle } from "@/lib/constants";
import { isAsked, PROPOSAL_LABELS, recommend, themesFor, type Answers, type FabricLite } from "@/lib/conseil";
import { href, type Lang } from "@/lib/i18n";
import { PROFIL_KEY } from "@/components/site/BookingForm";

const COPY = {
  fr: {
    gauges: { formal: "Formalité", light: "Légèreté", bold: "Audace" },
    proposal: "Votre proposition",
    lapel: (l: string) => `revers ${l}`,
    proposalIntro:
      "Voici un point de départ construit à partir de vos réponses. Eric l'affine avec vous au rendez-vous, tissus en main, et prend vos mesures en 17 points.",
    fabrics: "Trois tissus pour vous",
    noFabrics: "Le catalogue de tissus est en cours de mise à jour.",
    firstChoice: "Notre premier choix",
    alternative: (i: number) => `Alternative ${i}`,
    range: (g: string) => `Gamme ${g}`,
    finishes: "Les finitions",
    buttons: "Boutons",
    lining: "Doublure",
    neck: "Au col",
    profile: "Profil du costume",
    why: "Pourquoi cette proposition",
    attached: "Vos réponses sont jointes à votre demande de rendez-vous : Eric les aura sous les yeux pour préparer vos tissus.",
    book: "Prendre rendez-vous",
    seeInAtelier: "Voir ce costume dans l'atelier",
    edit: "Modifier mes réponses",
    account: "L'atelier de création demande un compte gratuit, pour garder vos créations.",
    themesLabel: "Thèmes du questionnaire",
    answeredOf: (count: number, total: number) => `${count} réponses sur ${total}`,
    duration: "Environ 3 minutes. Les questions s'adaptent à vos réponses, qui restent sur cet appareil jusqu'à votre demande de rendez-vous.",
    questionOf: (n: number, total: number) => `Question ${n} sur ${total}`,
    progress: "Avancement du questionnaire",
    previous: "Précédente",
    next: "Suivante",
    seeProposal: "Voir ma proposition",
    preview: (cut: string, fabric: string) => `${cut} dans le tissu ${fabric}, en 3D`,
    customize: "Personnaliser dans l'atelier",
  },
  en: {
    gauges: { formal: "Formality", light: "Lightness", bold: "Boldness" },
    proposal: "Our suggestion",
    lapel: (l: string) => `${l} lapels`,
    proposalIntro:
      "Here is a starting point drawn from your answers. Eric refines it with you at your appointment, cloth in hand, and takes your measurements at 17 points.",
    fabrics: "Three cloths for you",
    noFabrics: "The cloth collection is being updated.",
    firstChoice: "Our first choice",
    alternative: (i: number) => `Alternative ${i}`,
    range: (g: string) => `Range ${g}`,
    finishes: "The finishing touches",
    buttons: "Buttons",
    lining: "Lining",
    neck: "At the collar",
    profile: "Suit profile",
    why: "Why this suggestion",
    attached: "Your answers are attached to your appointment request: Eric will have them to hand when preparing your cloths.",
    book: "Book an appointment",
    seeInAtelier: "See this suit in the design studio",
    edit: "Change my answers",
    account: "The design studio asks for a free account, so your designs are kept.",
    themesLabel: "Questionnaire themes",
    answeredOf: (count: number, total: number) => `${count} of ${total} answered`,
    duration: "About 3 minutes. The questions adapt to your answers, which stay on this device until you request an appointment.",
    questionOf: (n: number, total: number) => `Question ${n} of ${total}`,
    progress: "Questionnaire progress",
    previous: "Previous",
    next: "Next",
    seeProposal: "See my suggestion",
    preview: (cut: string, fabric: string) => `${cut} in the ${fabric} cloth, in 3D`,
    customize: "Customise in the design studio",
  },
} satisfies Record<Lang, unknown>;

const GAUGES = ["formal", "light", "bold"] as const;

/** Les questions posées, vu les réponses déjà données, avec leur thème et leur rang dans le thème. */
const askedQuestions = (lang: Lang, answers: Answers) =>
  themesFor(lang).flatMap((theme, themeIndex) =>
    theme.questions.filter((q) => isAsked(q, answers)).map((question, number) => ({ theme, themeIndex, question, number })),
  );

// L'aperçu 3D n'est chargé qu'à l'affichage de la proposition.
const ProposalPreview = dynamic(() => import("./ProposalPreview"), { ssr: false });

const THEME_IMAGES: Record<string, string> = {
  occasion: "/ambiance/11-noeud-papillon-ivoire.webp",
  activite: "/ambiance/15-laine-marine-rayee.webp",
  style: "/ambiance/10-revers-marine.webp",
  silhouette: "/ambiance/06-trace-a-la-craie.webp",
  finitions: "/ambiance/18-boutons-en-corne.webp",
};

export function Questionnaire({ fabrics, lang }: { fabrics: FabricLite[]; lang: Lang }) {
  const t = COPY[lang];
  const labels = PROPOSAL_LABELS[lang];
  const THEMES = themesFor(lang);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const questions = useMemo(() => askedQuestions(lang, answers), [lang, answers]);
  const top = useRef<HTMLDivElement>(null);
  const advance = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pointer = useRef(false);
  const done = step >= questions.length;
  const proposal = useMemo(() => (done ? recommend(answers, fabrics, lang) : null), [done, answers, fabrics, lang]);

  // Le compte rendu est déposé pour le formulaire de rendez-vous, qui le joint à la demande. Il reste
  // en français quelle que soit la langue de la page : c'est le tailleur qui le lit.
  useEffect(() => {
    if (proposal) sessionStorage.setItem(PROFIL_KEY, proposal.note);
  }, [proposal]);

  const go = (next: number) => {
    if (advance.current) clearTimeout(advance.current);
    setStep(next);
    // Sur téléphone, on remonte au début de la question ; le focus suit pour les lecteurs d'écran.
    if (top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView({ block: "start" });
    top.current?.focus({ preventScroll: true });
  };

  if (proposal) {
    return (
      <div ref={top} tabIndex={-1} className="flex flex-col gap-14 outline-none">
        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14">
          {proposal.fabrics[0] && (
            <div
              className="relative aspect-[4/5] max-h-[72vh] w-full overflow-hidden border border-line text-ink"
              style={{ background: "radial-gradient(ellipse 70% 55% at 50% 42%, #fffef9 0%, #f7f3ec 48%, #eee8de 100%)" }}
            >
              <ProposalPreview
                proposal={proposal}
                lang={lang}
                label={t.preview(labels.cuts[proposal.cut], proposal.fabrics[0].name)}
              />
            </div>
          )}
          <div className="flex flex-col gap-5">
            <p className="eyebrow text-gold">{t.proposal}</p>
            <h1 className="text-4xl leading-[1.08] sm:text-6xl">
              {labels.cuts[proposal.cut]}, <em>{t.lapel(labels.lapels[proposal.lapel])}</em>
            </h1>
            <p className="text-lg leading-relaxed text-silver">{t.proposalIntro}</p>
            <div className="flex flex-wrap gap-4">
              <Link href={href(lang, proposal.atelierHref)} className="btn btn-gold min-h-14">{t.customize}</Link>
              <Link href={href(lang, "/#rdv")} className="btn btn-ghost min-h-14">{t.book}</Link>
            </div>
            <p className="text-sm text-silver">{t.account}</p>
          </div>
        </div>

        <div className="grid gap-12 lg:grid-cols-[1.2fr_0.8fr]">
          <section aria-labelledby="tissus" className="flex flex-col gap-6">
            <h2 id="tissus" className="text-3xl">{t.fabrics}</h2>
            {proposal.fabrics.length === 0 && <p className="text-silver">{t.noFabrics}</p>}
            <ol className="flex flex-col">
              {proposal.fabrics.map((f, i) => (
                <li key={f.id} className="flex items-center gap-5 border-t border-line py-5">
                  <span aria-hidden="true" className="size-20 shrink-0 border border-line" style={fabricSwatchStyle(f.color, f.pattern, f.image)} />
                  <div className="flex flex-col gap-1">
                    <p className="eyebrow text-gold">{i === 0 ? t.firstChoice : t.alternative(i)}</p>
                    <p className="font-serif text-2xl">{f.name}</p>
                    <p className="text-[15px] text-silver">{t.range(f.gamme)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <div className="flex flex-col gap-10">
            <section aria-labelledby="finitions" className="flex flex-col gap-4">
              <h2 id="finitions" className="text-3xl">{t.finishes}</h2>
              <dl className="text-[17px]">
                {[
                  [t.buttons, labels.buttons[proposal.btn]],
                  [t.lining, labels.linings[proposal.lining]],
                  [t.neck, labels.necks[proposal.neck]],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 border-t border-line py-3">
                    <dt className="text-silver">{k}</dt>
                    <dd className="first-letter:uppercase">{v}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <section aria-label={t.profile} className="flex flex-col gap-4">
              {GAUGES.map((key) => (
                <div key={key} className="flex flex-col gap-2">
                  <div className="flex justify-between text-sm text-silver">
                    <span>{t.gauges[key]}</span>
                    <span>{proposal.scores[key]} / 5</span>
                  </div>
                  <div className="h-1 bg-line">
                    <div className="h-1 bg-gold" style={{ width: `${proposal.scores[key] * 20}%` }} />
                  </div>
                </div>
              ))}
            </section>
          </div>
        </div>

        {proposal.reasons.length > 0 && (
          <section aria-labelledby="pourquoi" className="flex flex-col gap-5 border-t border-line pt-10">
            <h2 id="pourquoi" className="text-3xl">{t.why}</h2>
            <ul className="grid gap-x-12 gap-y-4 md:grid-cols-2">
              {proposal.reasons.map((r) => (
                <li key={r} className="border-l border-gold pl-4 text-[17px] leading-relaxed text-silver">{r}</li>
              ))}
            </ul>
          </section>
        )}

        <div className="flex flex-col gap-4 border border-gold/60 p-6 sm:p-8">
          <p className="text-[17px] leading-relaxed">{t.attached}</p>
          <div className="flex flex-wrap gap-4">
            <Link href={href(lang, "/#rdv")} className="btn btn-gold min-h-14">{t.book}</Link>
            <Link href={href(lang, proposal.atelierHref)} className="btn btn-ghost min-h-14">{t.seeInAtelier}</Link>
            <button type="button" onClick={() => go(0)} className="btn btn-ghost min-h-14">{t.edit}</button>
          </div>
          <p className="text-sm text-silver">{t.account}</p>
        </div>
      </div>
    );
  }

  const answered = questions.filter((q) => answers[q.question.id]).length;
  const total = questions.length;
  const { theme, themeIndex, question, number } = questions[step];
  const value = answers[question.id];
  const isLast = step === questions.length - 1;

  /** Choix d'une réponse. À la souris ou au doigt, on passe seul à la question suivante ;
   * au clavier (flèches, espace), on reste sur place : le bouton « Suivant » fait avancer. */
  function choose(optionId: string, pointer: boolean) {
    setAnswers((a) => ({ ...a, [question.id]: optionId }));
    if (!pointer) return;
    if (advance.current) clearTimeout(advance.current);
    advance.current = setTimeout(() => go(step + 1), 380);
  }

  return (
    <div ref={top} tabIndex={-1} className="grid gap-6 outline-none lg:grid-cols-[320px_1fr] lg:gap-16">
      {/* Parcours : les cinq thèmes, avec une photo d'ambiance pour celui en cours */}
      <aside className="hidden flex-col gap-6 lg:sticky lg:top-8 lg:flex lg:self-start">
        <div className="relative hidden aspect-[4/5] overflow-hidden lg:block">
          {THEMES.map((th, i) => (
            <Image
              key={th.id}
              src={THEME_IMAGES[th.id]}
              alt=""
              fill
              sizes="320px"
              className={`object-cover transition-opacity duration-700 motion-reduce:transition-none ${i === themeIndex ? "opacity-100" : "opacity-0"}`}
            />
          ))}
          <div aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-ink via-ink/20 to-transparent" />
          <p className="absolute right-5 bottom-4 left-5 font-serif text-3xl leading-tight">{theme.title}</p>
        </div>
        <ol className="hidden lg:flex lg:flex-col" aria-label={t.themesLabel}>
          {THEMES.map((th, i) => {
            const asked = th.questions.filter((q) => isAsked(q, answers));
            const count = asked.filter((q) => answers[q.id]).length;
            const state = i === themeIndex ? "current" : count === asked.length ? "done" : "todo";
            return (
              <li key={th.id} className="flex-1 lg:flex-none">
                <button
                  type="button"
                  onClick={() => go(questions.findIndex((q) => q.themeIndex === i))}
                  disabled={state === "todo" && i > themeIndex}
                  aria-current={state === "current" ? "step" : undefined}
                  className="group flex w-full cursor-pointer flex-col gap-2 text-left disabled:cursor-default lg:flex-row lg:items-center lg:gap-4 lg:border-b lg:border-line lg:py-3.5"
                >
                  <span
                    aria-hidden="true"
                    className={`h-1 w-full lg:flex lg:size-8 lg:shrink-0 lg:items-center lg:justify-center lg:rounded-full lg:border lg:text-sm ${
                      state === "done"
                        ? "bg-gold lg:border-gold lg:text-ink"
                        : state === "current"
                          ? "bg-gold/60 lg:border-gold lg:bg-transparent lg:text-gold"
                          : "bg-line lg:border-edge lg:bg-transparent lg:text-silver"
                    }`}
                  >
                    <span className="hidden lg:inline">{state === "done" ? "✓" : i + 1}</span>
                  </span>
                  <span className={`hidden lg:flex lg:flex-1 lg:items-baseline lg:justify-between ${state === "todo" ? "text-silver" : "text-white"}`}>
                    <span className={state === "current" ? "font-medium" : ""}>{th.title}</span>
                    <span className="text-sm text-silver">
                      {count}/{asked.length}
                    </span>
                  </span>
                  <span className="sr-only">
                    {th.title}, {t.answeredOf(count, asked.length)}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <p className="hidden text-sm leading-relaxed text-silver lg:block">{t.duration}</p>
      </aside>

      <div className="flex min-h-[32rem] flex-col gap-8">
        <div className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-4 text-sm text-silver">
            <span className="eyebrow text-gold">{theme.title}</span>
            <span>{t.questionOf(step + 1, total)}</span>
          </div>
          <div className="h-1 bg-line" role="progressbar" aria-label={t.progress} aria-valuemin={0} aria-valuemax={total} aria-valuenow={answered}>
            <div className="h-1 bg-gold transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${(answered / total) * 100}%` }} />
          </div>
          {number === 0 && <p className="text-lg text-silver">{theme.intro}</p>}
        </div>

        <fieldset key={question.id} className="flex flex-col gap-6 motion-safe:animate-[questionIn_.45s_cubic-bezier(.2,.7,.2,1)_both]">
          <legend className="mb-6 font-serif text-[clamp(2rem,4vw,3.25rem)] leading-[1.1]">
            {question.label}
            {question.hint && <span className="mt-3 block font-sans text-base leading-relaxed text-silver">{question.hint}</span>}
          </legend>
          <div className="grid gap-3">
            {question.options.map((o, i) => {
              const on = value === o.id;
              return (
                <label
                  key={o.id}
                  onPointerDown={() => (pointer.current = true)}
                  className={`group flex min-h-16 cursor-pointer items-center gap-4 border px-5 py-3 text-lg transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gold ${
                    on ? "border-gold bg-gold/12 text-white" : "border-edge hover:border-gold hover:bg-white/4"
                  }`}
                >
                  <input
                    type="radio"
                    name={question.id}
                    value={o.id}
                    checked={on}
                    onChange={() => {
                      // Appui à la souris ou au doigt : on avance seul. Flèches ou espace : on reste.
                      choose(o.id, pointer.current);
                      pointer.current = false;
                    }}
                    onKeyDown={() => (pointer.current = false)}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={`flex size-8 shrink-0 items-center justify-center border text-sm ${
                      on ? "border-gold bg-gold text-ink" : "border-edge text-silver group-hover:border-gold"
                    }`}
                  >
                    {on ? "✓" : String.fromCharCode(65 + i)}
                  </span>
                  <span className="flex flex-1 flex-col">
                    {o.label}
                    {o.detail && <span className="text-[15px] text-silver">{o.detail}</span>}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
          {step > 0 ? (
            <button type="button" onClick={() => go(step - 1)} className="btn btn-ghost gap-2">
              <span aria-hidden="true">←</span> {t.previous}
            </button>
          ) : (
            <span />
          )}
          <button type="button" disabled={!value} onClick={() => go(step + 1)} className="btn btn-gold min-h-14 gap-2 disabled:opacity-40">
            {isLast ? t.seeProposal : t.next} <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </div>
  );
}
