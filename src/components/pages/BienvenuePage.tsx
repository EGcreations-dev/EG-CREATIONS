import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageShell } from "@/components/site/PageShell";
import { alternates, href, type Lang } from "@/lib/i18n";
import { site } from "@/lib/site";
import { hours } from "@/lib/site-en";

/**
 * Page d'accueil des invités : le bouton de l'e-mail d'invitation y mène. Elle présente le nouveau site et
 * renvoie vers ses usages. Hors référencement : son contenu reprend celui de l'accueil.
 */
const COPY = {
  fr: {
    meta: {
      title: "Bienvenue sur le nouveau site",
      description: "E-G Création, tailleur rue de Ponthieu, ouvre son nouveau site : costume en 3D, tissus, questionnaire conseil et rendez-vous en ligne.",
    },
    eyebrow: "Bienvenue",
    title: <>Votre tailleur, <em>désormais en ligne</em></>,
    intro: `${site.name}, votre tailleur rue de Ponthieu, ouvre son nouveau site. Composez votre costume, choisissez vos tissus et prenez rendez-vous, où que vous soyez.`,
    photo: "Un homme en smoking bleu nuit et nœud papillon rouge, assis dans un atelier",
    leadTitle: <>Le sur-mesure, <em>à portée de main</em></>,
    lead: [
      "Le site prolonge l'atelier : vous y préparez votre tenue à votre rythme, puis nous la réalisons ensemble, à vos mesures.",
      "Costume, smoking, veste de cérémonie, chemise ou retouche : tout commence par un rendez-vous, à l'atelier ou chez vous.",
    ],
    create: "Créer mon costume en 3D",
    book: "Prendre rendez-vous",
    whatTitle: "Ce que vous pouvez faire",
    features: [
      { title: "Créer votre costume en 3D", text: "Tissu, coupe, revers, gilet, chemise, boutons : composez votre tenue et voyez-la prendre forme. Un compte client gratuit garde vos créations.", path: "/atelier", cta: "Ouvrir l'atelier" },
      { title: "Trouver la coupe qui vous va", text: "Une vingtaine de questions sur l'occasion, votre style et votre allure, et une proposition de costume en 3D.", path: "/conseil", cta: "Répondre au questionnaire" },
      { title: "Prendre rendez-vous en ligne", text: "Choisissez votre créneau, à l'atelier rue de Ponthieu ou chez vous. Eric vous confirme le rendez-vous par e-mail.", path: "/#rdv", cta: "Choisir un créneau" },
      { title: "Suivre votre commande", text: "Mesures, fabrication, essayage : chaque étape s'affiche dans votre espace client, et vous êtes prévenu par e-mail.", path: "/mon-espace", cta: "Mon espace" },
    ],
    feastEyebrow: "Avant les fêtes",
    feastTitle: <>Une tenue à préparer, <em>une retouche à confier</em> ?</>,
    feastText: "Le sur-mesure se prépare : passez à l'atelier tôt pour que votre tenue soit prête sans précipitation. Pour un mariage, un calendrier vous indique les étapes selon la date.",
    alterations: "Retouches et tarifs",
    wedding: "Mariage",
    visit: "L'atelier",
  },
  en: {
    meta: {
      title: "Welcome to the new website",
      description: "E-G Création, tailor on rue de Ponthieu, opens its new website: 3D suit designer, fabrics, style questionnaire and online booking.",
    },
    eyebrow: "Welcome",
    title: <>Your tailor, <em>now online</em></>,
    intro: `${site.name}, your tailor on rue de Ponthieu, opens its new website. Design your suit, choose your fabrics and book an appointment, wherever you are.`,
    photo: "A man in a midnight blue dinner suit and red bow tie, sitting in a workshop",
    leadTitle: <>Bespoke, <em>within reach</em></>,
    lead: [
      "The website extends the workshop: prepare your outfit at your own pace, then we make it together, to your measurements.",
      "Suit, dinner suit, ceremony jacket, shirt or alteration: it all starts with an appointment, at the workshop or at your place.",
    ],
    create: "Design my suit in 3D",
    book: "Book an appointment",
    whatTitle: "What you can do",
    features: [
      { title: "Design your suit in 3D", text: "Fabric, cut, lapels, waistcoat, shirt, buttons: put your outfit together and watch it take shape. A free customer account keeps your designs.", path: "/atelier", cta: "Open the designer" },
      { title: "Find the cut that suits you", text: "About twenty questions on the occasion, your style and your build, and a suit proposal in 3D.", path: "/conseil", cta: "Take the questionnaire" },
      { title: "Book online", text: "Choose your slot, at the workshop on rue de Ponthieu or at your place. Eric confirms the appointment by email.", path: "/#rdv", cta: "Choose a slot" },
      { title: "Follow your order", text: "Measurements, making, fitting: each step shows in your customer area, and you are told by email.", path: "/mon-espace", cta: "My account" },
    ],
    feastEyebrow: "Before the holidays",
    feastTitle: <>An outfit to prepare, <em>an alteration to hand in</em>?</>,
    feastText: "Bespoke takes preparation: come to the workshop early so that your outfit is ready without a rush. For a wedding, a timeline shows the steps from the date.",
    alterations: "Alterations and prices",
    wedding: "Weddings",
    visit: "The workshop",
  },
};

export function bienvenueMetadata(lang: Lang): Metadata {
  return { ...COPY[lang].meta, alternates: alternates(lang, "/bienvenue"), robots: { index: false, follow: true } };
}

export function BienvenuePage({ lang }: { lang: Lang }) {
  const c = COPY[lang];
  return (
    <PageShell lang={lang} eyebrow={c.eyebrow} title={c.title} intro={c.intro}>
      <section className="mx-auto grid max-w-[1200px] items-center gap-12 px-6 py-20 lg:grid-cols-2 lg:gap-20 lg:py-28">
        <div className="relative aspect-[4/3]">
          <Image src="/images/univers/smoking-assis.jpg" alt={c.photo} fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        </div>
        <div className="flex flex-col gap-5">
          <h2 className="text-4xl leading-[1.1] sm:text-5xl">{c.leadTitle}</h2>
          {c.lead.map((p) => (
            <p key={p} className="text-[17px] leading-relaxed text-body">{p}</p>
          ))}
          <div className="mt-3 flex flex-wrap gap-4">
            <Link href={href(lang, "/atelier")} className="btn btn-ink min-h-14">{c.create}</Link>
            <Link href={href(lang, "/#rdv")} className="btn btn-outline min-h-14">{c.book}</Link>
          </div>
        </div>
      </section>

      <section className="border-y border-rule bg-paper">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-10 px-6 py-20 lg:py-28">
          <h2 className="text-4xl leading-[1.1] sm:text-5xl">{c.whatTitle}</h2>
          <ul className="grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {c.features.map((f) => (
              <li key={f.path} className="flex flex-col gap-3 border-t border-ink pt-6">
                <h3 className="text-[26px] leading-tight">{f.title}</h3>
                <p className="text-[16px] leading-relaxed text-body">{f.text}</p>
                <Link href={href(lang, f.path)} className="mt-auto pt-2 text-[14px] tracking-[0.12em] text-navy uppercase underline-offset-4 hover:underline">
                  {f.cta} <span aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-mist">
        <div className="mx-auto grid max-w-[1200px] items-center gap-12 px-6 py-20 lg:grid-cols-[1.1fr_0.9fr] lg:py-28">
          <div className="flex flex-col gap-5">
            <p className="eyebrow text-slate">{c.feastEyebrow}</p>
            <h2 className="text-4xl leading-[1.1] sm:text-5xl">{c.feastTitle}</h2>
            <p className="text-[17px] leading-relaxed text-body">{c.feastText}</p>
            <div className="mt-3 flex flex-wrap gap-4">
              <Link href={href(lang, "/#rdv")} className="btn btn-ink min-h-14">{c.book}</Link>
              <Link href={href(lang, "/retouches")} className="btn btn-outline min-h-14">{c.alterations}</Link>
              <Link href={href(lang, "/mariage")} className="btn btn-outline min-h-14">{c.wedding}</Link>
            </div>
          </div>
          <address className="flex flex-col gap-2 border-t border-ink pt-6 text-[17px] leading-relaxed text-body not-italic">
            <span className="eyebrow text-slate">{c.visit}</span>
            <span className="font-serif text-[26px] text-ink">{site.name}</span>
            <span>{site.street}, {site.postalCode} {site.city}</span>
            <span>{hours(lang, site.hours)}</span>
            <a href={site.phoneHref} className="text-navy underline-offset-4 hover:underline">{site.phone}</a>
          </address>
        </div>
      </section>
    </PageShell>
  );
}
