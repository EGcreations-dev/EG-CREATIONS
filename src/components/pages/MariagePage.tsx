import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageShell } from "@/components/site/PageShell";
import { WeddingPlanner } from "@/components/site/WeddingPlanner";
import { alternates, href, type Lang } from "@/lib/i18n";
import { JsonLd, serviceJsonLd } from "@/lib/seo";

const PHOTOS = ["/images/univers/mariage-veste-blanche.jpg", "/images/univers/costume-bleu-jardin.jpg", "/images/univers/veste-brodee-or.webp"];

const COPY = {
  fr: {
    meta: {
      title: "Costume de mariage sur mesure à Paris",
      description:
        "Costume, smoking et chemise de mariage sur mesure pour le marié, les témoins et les invités. Calculez le calendrier de votre tenue selon la date du mariage.",
    },
    photos: [
      "Un marié en veste de cérémonie blanche, au bras de la mariée",
      "Un homme en costume bleu trois pièces dans un jardin",
      "Détail d'une veste de smoking noire brodée de motifs dorés",
    ],
    eyebrow: "Mariage et cérémonie",
    title: <>Le costume de <em>votre mariage</em></>,
    intro:
      "Un costume qu'on ne porte qu'une fois se prépare mieux que tous les autres. Costume trois pièces, smoking, veste brodée, chemise : tout se décide avec vous, dans le moindre détail.",
    calendar: "Votre calendrier",
    when: <>Quand faut-il <em>s'y prendre</em> ?</>,
    whenText:
      "Donnez la date du mariage : voici les étapes à prévoir pour que le costume soit prêt sans stress, avec le temps de faire les ajustements.",
    forWhom: "Pour le marié, et pour ceux qui l'entourent",
    roles: [
      ["Le marié", "Costume, smoking ou veste de cérémonie brodée. La chemise sur mesure peut être réalisée en même temps."],
      ["Témoins et cortège", "Des tenues accordées entre elles, chacune à la mesure de celui qui la porte."],
      ["Les invités", "Un costume pensé pour la cérémonie, que vous reporterez ensuite au quotidien."],
    ],
    book: "Prendre rendez-vous",
    questionnaire: "Répondre au questionnaire conseil",
  },
  en: {
    meta: {
      title: "Bespoke wedding suits in Paris",
      description:
        "Bespoke wedding suits, dinner suits and shirts for the groom, best men and guests. Work out the timeline for your outfit from the date of the wedding.",
    },
    photos: [
      "A groom in a white ceremony jacket, arm in arm with the bride",
      "A man in a blue three-piece suit in a garden",
      "Detail of a black dinner jacket embroidered with gold motifs",
    ],
    eyebrow: "Weddings and ceremonies",
    title: <>The suit for <em>your wedding</em></>,
    intro:
      "A suit worn only once deserves more preparation than any other. Three-piece suit, dinner suit, embroidered jacket, shirt: everything is decided with you, down to the smallest detail.",
    calendar: "Your timeline",
    when: <>When should you <em>get started</em>?</>,
    whenText:
      "Enter the date of the wedding: here are the steps to plan so that the suit is ready without stress, with time left for adjustments.",
    forWhom: "For the groom, and for those around him",
    roles: [
      ["The groom", "Suit, dinner suit or embroidered ceremony jacket. A bespoke shirt can be made at the same time."],
      ["Best men and wedding party", "Outfits that work together, each one made to the measure of its wearer."],
      ["The guests", "A suit designed for the ceremony, which you will go on wearing every day."],
    ],
    book: "Book an appointment",
    questionnaire: "Take the style questionnaire",
  },
};

export function mariageMetadata(lang: Lang): Metadata {
  return { ...COPY[lang].meta, alternates: alternates(lang, "/mariage") };
}

export function MariagePage({ lang }: { lang: Lang }) {
  const c = COPY[lang];
  return (
    <PageShell lang={lang} eyebrow={c.eyebrow} title={c.title} intro={c.intro}>
      <JsonLd data={serviceJsonLd(lang, "mariage")} />
      <section className="mx-auto grid max-w-[1200px] grid-cols-1 gap-3 px-6 py-20 sm:grid-cols-3 lg:py-28">
        {PHOTOS.map((src, i) => ({ src, alt: c.photos[i] })).map((p) => (
          <div key={p.src} className="relative aspect-[3/4]">
            <Image src={p.src} alt={p.alt} fill sizes="(min-width: 640px) 33vw, 100vw" className="object-cover" />
          </div>
        ))}
      </section>

      <section className="bg-mist">
        <div className="mx-auto grid max-w-[1200px] gap-12 px-6 py-20 lg:grid-cols-[0.8fr_1.2fr] lg:py-28">
          <div className="flex flex-col gap-5">
            <p className="eyebrow text-slate">{c.calendar}</p>
            <h2 className="text-4xl leading-[1.1] sm:text-5xl">{c.when}</h2>
            <p className="text-[17px] leading-relaxed text-body">{c.whenText}</p>
          </div>
          <WeddingPlanner lang={lang} />
        </div>
      </section>

      <section className="mx-auto flex max-w-[1200px] flex-col gap-10 px-6 py-20 lg:py-28">
        <h2 className="text-4xl leading-[1.1] sm:text-5xl">{c.forWhom}</h2>
        <ul className="grid gap-x-10 gap-y-10 md:grid-cols-3">
          {c.roles.map(([title, text]) => (
            <li key={title} className="flex flex-col gap-3 border-t border-ink pt-6">
              <h3 className="text-[26px]">{title}</h3>
              <p className="text-[17px] leading-relaxed text-body">{text}</p>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-4">
          <Link href={href(lang, "/#rdv")} className="btn btn-ink min-h-14">{c.book}</Link>
          <Link href={href(lang, "/conseil")} className="btn btn-outline min-h-14">{c.questionnaire}</Link>
        </div>
      </section>
    </PageShell>
  );
}
