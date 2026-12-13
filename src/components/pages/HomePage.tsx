import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { HomeHeader } from "@/components/site/HomeHeader";
import { Footer } from "@/components/site/Footer";
import { ModelsGrid } from "@/components/site/ModelsGrid";
import { BookingForm } from "@/components/site/BookingForm";
import { Reveal } from "@/components/site/Reveal";
import { HomeAtelier } from "@/components/site/HomeAtelier";
import { HomeFabrics } from "@/components/site/HomeFabrics";
import styles from "@/components/site/Home.module.css";
import { db } from "@/lib/db";
import { getCustomer } from "@/lib/auth0";
import { isoDay } from "@/lib/format";
import { appBaseUrl } from "@/lib/stripe";
import { getReviews, type Review } from "@/lib/reviews";
import { site } from "@/lib/site";
import { getModels, getPrices } from "@/lib/vitrine";
import { alternates, href, LOCALE, type Lang } from "@/lib/i18n";
import { hours, localizeModels, localizePrices, REVIEW_TAGS_EN } from "@/lib/site-en";
import { localizedCreations } from "@/lib/creation-i18n";

const ICONS = {
  metier: "M6 3h12l4 6-10 12L2 9l4-6ZM2 9h20M9 3 7 9l5 12 5-12-2-6",
  mesures:
    "M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12",
  domicile: "M3 11 12 3l9 8M5 9.5V21h14V9.5M10 21v-6h4v6",
};

const fr = {
  steps: [
    { title: "Échange & conseil", text: "Une coupe dessinée avec Eric pour votre occasion et votre silhouette." },
    { title: "Tissus & mesures", text: "Choix du drap, puis 17 mesures prises à l’atelier ou chez vous." },
    { title: "Confection", text: "Col, poches, boutons, doublure, initiales brodées : la personnalisation est comprise." },
    { title: "Essayage & ajustements", text: "Les dernières retouches sont faites à l’atelier, sans frais." },
  ],
  trust: [
    { title: "40 ans de métier", text: "Tailleur et retoucheur", icon: ICONS.metier },
    { title: "17 mesures", text: "Prises une fois, gardées dans votre fiche", icon: ICONS.mesures },
    { title: "À l'atelier ou chez vous", text: "Eric se déplace avec ses tissus", icon: ICONS.domicile },
  ],
  also: [
    {
      title: "Chemises",
      text: "Sur mesure, dès 140 €. Col, poignets et tissu choisis avec vous, confectionnées par un chemisier français.",
      href: "/#rdv",
      cta: "Prendre rendez-vous",
    },
    {
      title: "Chaussures",
      text: "La maison chausse aussi ses clients, pour accorder les souliers au costume. Parlez-en à Eric lors de votre rendez-vous.",
      href: "/#rdv",
      cta: "En parler à l'atelier",
    },
    {
      title: "Retouches",
      text: "Ourlets, reprises, doublures, robes de soirée. Un atelier complet sur place, pour vos vêtements comme pour les nôtres.",
      href: "/retouches",
      cta: "Voir les tarifs",
    },
    {
      title: "À domicile",
      text: "Eric se déplace chez vous ou à votre bureau, avec ses tissus, pour la prise de mesures comme pour l'essayage.",
      href: "/#rdv",
      cta: "Demander un déplacement",
    },
  ],
  googleReview: "Avis Google",
  jsonLdDescription: "Tailleur et retoucheur : costumes, smokings et chemises sur mesure pour hommes et femmes.",
  heroTitle: <>L’élégance<br />ne s’improvise pas.<br /><em>Elle se mesure.</em></>,
  heroText: "Depuis 40 ans, des costumes, smokings et chemises taillés pour vous, à Paris ou à domicile.",
  book: "Prendre rendez-vous",
  create3d: "Créer mon costume en 3D",
  maisonImage: "Les mains du tailleur mesurent une laine rayée.",
  maisonKicker: "La maison E-G Création",
  maisonTitle: "Un atelier au service de votre style",
  maisonText: "Rue de Ponthieu, Eric prend vos mesures, dessine le costume avec vous et suit chaque étape de sa fabrication.",
  savoirFaire: "Le savoir-faire",
  bespokeKicker: "Le sur-mesure",
  bespokeTitle: "Quatre étapes, deux rendez-vous",
  bespokeText:
    "Trente minutes pour dessiner le costume et prendre vos mesures, puis quinze minutes d'essayage. Le prix dépend uniquement du tissu choisi.",
  bespokeLink: "Trouver ma coupe et mes tissus en 20 questions →",
  pricesLabel: "Tarifs et services",
  pricesTitle: "Tarifs du sur-mesure et des retouches",
  bespokeGrid: "Sur-mesure",
  alterationsGrid: (group: string) => `Retouches · ${group.toLowerCase()}`,
  pricesNote: "Le prix varie selon le tissu. Personnalisation et ajustements d’essayage compris.",
  allPrices: "Tous les tarifs de retouches →",
  alsoTitle: "Chemises, chaussures et services à domicile",
  reviewsKicker: "Témoignages",
  reviewsTitle: "Ils nous font confiance",
  rating: (rating: string, count?: number) => `${rating} sur 5${count ? `, ${count} avis sur Google` : " sur Google"}`,
  reviewsSource: "Avis publiés sur Google",
  ctaTitle: "Prenez rendez-vous dès aujourd’hui",
  ctaText: "Choisissez un créneau, à l'atelier ou chez vous. Eric vous rappelle pour confirmer le rendez-vous.",
  ctaButton: "Réserver un rendez-vous",
  rdvKicker: "À l’atelier ou chez vous",
  rdvTitle: "Votre rendez-vous",
};

const en: typeof fr = {
  steps: [
    { title: "Conversation & advice", text: "A cut drawn up with Eric for your occasion and your figure." },
    { title: "Cloth & measurements", text: "Your choice of cloth, then 17 measurements taken at the workshop or at home." },
    { title: "Making", text: "Collar, pockets, buttons, lining, embroidered initials: personal details are included." },
    { title: "Fitting & adjustments", text: "The final adjustments are made at the workshop, at no extra cost." },
  ],
  trust: [
    { title: "40 years of craft", text: "Tailor and alterations", icon: ICONS.metier },
    { title: "17 measurements", text: "Taken once, kept on your record", icon: ICONS.mesures },
    { title: "At the workshop or at home", text: "Eric comes to you with his cloths", icon: ICONS.domicile },
  ],
  also: [
    {
      title: "Shirts",
      text: "Made to measure, from €140. Collar, cuffs and cloth chosen with you, made by a French shirtmaker.",
      href: "/#rdv",
      cta: "Book an appointment",
    },
    {
      title: "Shoes",
      text: "The house also provides shoes for its clients, so they match the suit. Ask Eric about it at your appointment.",
      href: "/#rdv",
      cta: "Ask the workshop",
    },
    {
      title: "Alterations",
      text: "Hems, adjustments, linings, evening dresses. A fully equipped workshop on site, for your own clothes as well as ours.",
      href: "/retouches",
      cta: "See the prices",
    },
    {
      title: "At home",
      text: "Eric comes to your home or office with his cloths, for measurements as well as fittings.",
      href: "/#rdv",
      cta: "Request a home visit",
    },
  ],
  googleReview: "Google review",
  jsonLdDescription: "Tailor and alterations: bespoke suits, dinner suits and shirts for men and women.",
  heroTitle: <>Elegance<br />is never improvised.<br /><em>It is measured.</em></>,
  heroText: "For 40 years, suits, dinner suits and shirts cut for you, in Paris or in your own home.",
  book: "Book an appointment",
  create3d: "Design my suit in 3D",
  maisonImage: "The tailor's hands measuring a striped wool.",
  maisonKicker: "The house of E-G Création",
  maisonTitle: "A workshop devoted to your style",
  maisonText: "On rue de Ponthieu, Eric takes your measurements, designs the suit with you and oversees every stage of its making.",
  savoirFaire: "Our craft",
  bespokeKicker: "Bespoke",
  bespokeTitle: "Four steps, two appointments",
  bespokeText:
    "Thirty minutes to design the suit and take your measurements, then fifteen minutes for the fitting. The price depends only on the cloth you choose.",
  bespokeLink: "Find your cut and cloths in 20 questions →",
  pricesLabel: "Prices and services",
  pricesTitle: "Bespoke and alteration prices",
  bespokeGrid: "Bespoke",
  alterationsGrid: (group: string) => `Alterations · ${group.toLowerCase()}`,
  pricesNote: "The price varies with the cloth. Personal details and fitting adjustments included.",
  allPrices: "All alteration prices →",
  alsoTitle: "Shirts, shoes and home visits",
  reviewsKicker: "Testimonials",
  reviewsTitle: "They trust us",
  rating: (rating: string, count?: number) => `${rating} out of 5${count ? `, ${count} reviews on Google` : " on Google"}`,
  reviewsSource: "Reviews published on Google",
  ctaTitle: "Book your appointment today",
  ctaText: "Choose a time, at the workshop or at home. Eric will call you back to confirm the appointment.",
  ctaButton: "Book an appointment",
  rdvKicker: "At the workshop or at home",
  rdvTitle: "Your appointment",
};

const COPY = { fr, en };

const META = {
  fr: {
    title: { absolute: "E-G Création, tailleur sur mesure et retouches à Paris 8e" },
    description:
      "Costumes, smokings et chemises sur mesure pour hommes et femmes, atelier de retouches. 40 ans de métier, à l'atelier rue de Ponthieu ou à votre domicile.",
  },
  en: {
    title: { absolute: "E-G Création, bespoke tailor and alterations in Paris 8e" },
    description:
      "Bespoke suits, dinner suits and shirts for men and women, with an alterations workshop. Forty years of tailoring, at the workshop on rue de Ponthieu or in your own home.",
  },
};

export function homeMetadata(lang: Lang): Metadata {
  return { ...META[lang], alternates: alternates(lang, "/") };
}

export type HomeSearch = { creation?: string; modele?: string };

function ReviewCards({ items, lang }: { items: Review[]; lang: Lang }) {
  return (
    <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
      {items.map((r) => (
        <li key={`${r.author}-${r.text}`}>
          <figure className="relative flex h-full flex-col border border-rule bg-[#f7f1e8] px-7 pt-9 pb-6">
            <span aria-hidden="true" className="absolute -top-3 left-4 font-serif text-5xl leading-none text-[#ab8861]">“</span>
            <blockquote className="font-serif text-[22px] leading-snug italic text-ink">{r.text}</blockquote>
            <figcaption className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-5 text-[15px]">
              <span className="font-semibold">{r.author}</span><span className="text-slate">· {(lang === "en" && r.tag ? (REVIEW_TAGS_EN[r.tag] ?? r.tag) : r.tag) ?? r.when ?? COPY[lang].googleReview}</span>
            </figcaption>
          </figure>
        </li>
      ))}
    </ul>
  );
}

export async function HomePage({ lang, searchParams }: { lang: Lang; searchParams: Promise<HomeSearch> }) {
  const c = COPY[lang];
  const params = await searchParams;
  // Le carnet présente un échantillon varié du catalogue en ligne.
  const allFabrics = await db.fabric.findMany({
    where: { online: true, usage: "costume" },
    orderBy: { sortOrder: "asc" },
    select: { id: true, color: true, pattern: true, image: true },
  });
  // Chaque couleur est propre à son tissu : on choisit donc de proche en proche le tissu le plus
  // éloigné, en teinte et en motif, de ceux déjà retenus. Le mur mêle ainsi bleus, gris, bruns,
  // teintes vives, unis, rayures et carreaux. Les tissus photographiés passent d'abord.
  const rgb = (hex: string) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) || 0);
  const gap = (a: (typeof allFabrics)[number], b: (typeof allFabrics)[number]) => {
    const [x, y] = [rgb(a.color), rgb(b.color)];
    return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) + (a.pattern === b.pattern ? 0 : 60);
  };
  const pool = allFabrics.some((f) => f.image) ? allFabrics.filter((f) => f.image) : allFabrics;
  const remaining = pool.slice(1);
  const fabrics = pool.slice(0, 1);
  while (fabrics.length < 16 && remaining.length) {
    let best = 0;
    let bestGap = -1;
    for (const [index, f] of remaining.entries()) {
      const g = Math.min(...fabrics.map((chosen) => gap(f, chosen)));
      if (g > bestGap) [best, bestGap] = [index, g];
    }
    fabrics.push(remaining.splice(best, 1)[0]);
  }
  const [reviews, allModels, allPrices] = await Promise.all([getReviews(), getModels(), getPrices()]);
  const models = localizeModels(allModels, lang);
  const prices = localizePrices(allPrices, lang);
  const fabricCount = allFabrics.length;

  let creation: { id: string; summary: string } | undefined;
  if (params.creation) {
    const customer = await getCustomer();
    const found = customer && (await db.creation.findFirst({ where: { id: params.creation, userSub: customer.sub } }));
    // Le résumé enregistré est en français (le tailleur le lit) : en anglais, il est recalculé.
    if (found) creation = { id: found.id, summary: (await localizedCreations([found], lang))[0].summary };
  }
  const model = models.find((m) => m.slug === params.modele)?.name;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ClothingStore",
    name: site.name,
    description: c.jsonLdDescription,
    url: appBaseUrl() + (lang === "en" ? "/en" : ""),
    telephone: "+33698291858",
    email: site.email,
    image: `${appBaseUrl()}/images/univers/marie-costume-rouille.jpg`,
    address: { "@type": "PostalAddress", streetAddress: site.street, postalCode: site.postalCode, addressLocality: site.city, addressCountry: "FR" },
    openingHoursSpecification: {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      opens: "08:00",
      closes: "19:00",
    },
    sameAs: [site.instagram, site.facebook],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <HomeHeader lang={lang} />
      <main id="contenu">
        {/* Ouverture */}
        <section id="accueil" className={styles.opening}>
          <div className={styles.backdrop} aria-hidden="true">
            <Image src="/ambiance/01-banniere-atelier-bordeaux.webp" alt="" fill priority sizes="100vw" quality={90} />
          </div>
          <div className={styles.heroBody}>
            <div className={`${styles.heroCopy} ${styles.heroIn}`}>
              <p className={`${styles.overline} text-[#dfbd8c]`}>E-G Création · Paris VIII<sup>e</sup></p>
              <h1 className={styles.heroTitle}>
                {c.heroTitle}
              </h1>
              <p className="max-w-[25em] text-base leading-relaxed text-[#eee6dc] sm:text-lg">
                {c.heroText}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href="#rdv" className={`${styles.action} ${styles.gold}`}>{c.book}</a>
                <Link href={href(lang, "/atelier")} className={`${styles.action} ${styles.outline}`}>{c.create3d} <span aria-hidden="true">→</span></Link>
              </div>
            </div>
          </div>
        </section>

        {/* L'atelier de création en ligne, mis en avant dès l'ouverture */}
        <HomeAtelier count={fabricCount} lang={lang} />

        {/* La maison */}
        <section aria-labelledby="maison" className="border-b border-gold/40 bg-mist">
          <div className="grid md:grid-cols-[0.82fr_1.18fr]">
            <div data-reveal="zoom" className="relative w-full min-w-0 max-md:aspect-[1.5] md:min-h-[42rem]">
              <Image src="/ambiance/02-mesure-laine-rayee.webp" alt={c.maisonImage} fill sizes="(min-width: 768px) 41vw, 100vw" className="object-cover" />
            </div>
            <div className="grid items-center gap-10 px-[6vw] py-20 lg:grid-cols-[1.55fr_1fr] lg:gap-12 lg:px-[4.5vw] lg:py-32">
              <div data-reveal className="flex flex-col items-start gap-6">
                <p className={styles.kicker}>{c.maisonKicker}</p>
                <h2 id="maison" className={styles.heading}>
                  {c.maisonTitle}
                </h2>
                <p className="max-w-[35em] text-lg leading-relaxed text-body">
                  {c.maisonText}
                </p>
                <a href="#sur-mesure" className={`${styles.action} ${styles.paper}`}>{c.savoirFaire} <span aria-hidden="true">→</span></a>
              </div>
              <ul className="grid gap-8 border-rule sm:max-md:grid-cols-3 lg:gap-10 lg:border-l lg:pl-10">
                {c.trust.map((t, i) => (
                  <li key={t.title} data-reveal style={{ "--reveal-delay": `${0.12 * (i + 1)}s` } as React.CSSProperties} className="flex items-center gap-4">
                    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-10 shrink-0 fill-none stroke-[#602e39]" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d={t.icon} />
                    </svg>
                    <span className="flex flex-col">
                      <span className="font-serif text-2xl leading-tight">{t.title}</span>
                      <span className="text-[15px] text-slate">{t.text}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Collections */}
        <section id="creations" className="mx-auto w-[91%] max-w-360 py-20 lg:py-36">
          <div id="modeles" data-reveal><ModelsGrid models={models} lang={lang} /></div>
        </section>

        {/* Le sur-mesure */}
        <section id="sur-mesure" className="border-y border-rule bg-paper">
          <div className="grid lg:grid-cols-[0.42fr_1fr]">
            <div data-reveal="zoom" className="relative min-h-72 lg:min-h-[44rem]">
              <Image src="/ambiance/03-rouleaux-de-drap.webp" alt="" fill sizes="(min-width: 1024px) 30vw, 100vw" className="object-cover" />
            </div>
            <div className="flex flex-col items-center justify-center gap-12 px-[4vw] py-20 text-center lg:py-32">
              <div data-reveal className="flex flex-col gap-3">
                <p className={styles.kicker}>{c.bespokeKicker}</p>
                <h2 className={styles.heading}>
                  {c.bespokeTitle}
                </h2>
              </div>
              <ol className="grid w-full grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
                {c.steps.map((s, i) => (
                  <li key={s.title} data-reveal style={{ "--reveal-delay": `${0.12 * i}s` } as React.CSSProperties} className="relative flex flex-col items-center gap-3">
                    {/* Filet qui relie les pastilles, sur une seule ligne en grand écran. */}
                    {i > 0 && <span aria-hidden="true" className="absolute top-[18px] right-1/2 hidden h-px w-full bg-[#a4917d] lg:block" />}
                    <span aria-hidden="true" className="relative flex size-9 items-center justify-center rounded-full bg-bordeaux text-sm font-medium text-white">
                      {i + 1}
                    </span>
                    <h3 className="text-[26px] leading-tight">{s.title}</h3>
                    <p className="max-w-60 text-base leading-relaxed text-body">{s.text}</p>
                  </li>
                ))}
              </ol>
              <p className="max-w-160 text-base leading-relaxed text-slate">
                {c.bespokeText} <Link href={href(lang, "/conseil")} className="link">{c.bespokeLink}</Link>
              </p>
            </div>
          </div>
        </section>

        <HomeFabrics samples={fabrics} count={fabricCount} lang={lang} />

        <section id="tarifs" aria-label={c.pricesLabel} className="mx-auto grid w-[91%] max-w-360 items-start gap-x-20 gap-y-16 py-20 lg:grid-cols-2 lg:py-36">
          <div data-reveal>
            <h2 className={`${styles.heading} mb-6`}>{c.pricesTitle}</h2>
            <div className="grid gap-x-8 gap-y-8 sm:grid-cols-2">
              {[
                { title: c.bespokeGrid, rows: prices.surMesure },
                ...prices.retouches.slice(0, 1).map((g) => ({ title: c.alterationsGrid(g.title), rows: g.rows.slice(0, 6) })),
              ].map(({ title, rows }) => (
                <div key={title}>
                  <h3 className="mb-2 text-2xl">{title}</h3>
                  <dl className="text-base">
                    {rows.map((t) => (
                      <div key={t.label} className="flex justify-between gap-2 border-b border-rule py-3.5">
                        <dt>{t.label}</dt><dd className="shrink-0 font-medium">{t.price}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
              <p className="text-[15px] text-slate">{c.pricesNote}</p>
              <Link href={href(lang, "/retouches")} className="link self-start py-2">{c.allPrices}</Link>
            </div>
          </div>
          <div data-reveal style={{ "--reveal-delay": "0.15s" } as React.CSSProperties}>
            <h2 className={`${styles.heading} mb-6`}>{c.alsoTitle}</h2>
            <ul className="grid gap-x-8 gap-y-8 sm:grid-cols-2">
              {c.also.map((a) => (
                <li key={a.title}>
                  <h3 className="text-2xl">{a.title}</h3>
                  <p className="mt-1.5 text-base leading-relaxed text-body">{a.text}</p>
                  <Link href={href(lang, a.href)} className="link inline-flex py-2">{a.cta}</Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Avis */}
        <section id="avis" className="bg-paper">
          <div className="mx-auto flex w-[91%] max-w-360 flex-col gap-12 py-20 lg:py-36">
            <div data-reveal className="flex flex-col items-center gap-1.5 text-center">
              <p className={styles.kicker}>{c.reviewsKicker}</p>
              <h2 className={styles.heading}>{c.reviewsTitle}</h2>
              {reviews.live && reviews.rating ? (
                <a href={reviews.url} className="link py-2 text-[15px]">
                  {c.rating(reviews.rating.toLocaleString(LOCALE[lang], { minimumFractionDigits: 1, maximumFractionDigits: 1 }), reviews.count)}
                </a>
              ) : (
                <p className="text-[15px] text-slate">{c.reviewsSource}</p>
              )}
            </div>
            <div data-reveal style={{ "--reveal-delay": "0.12s" } as React.CSSProperties}>
              <ReviewCards items={reviews.items} lang={lang} />
            </div>
          </div>
        </section>

        {/* Rendez-vous */}
        <section className="relative isolate overflow-hidden border-y border-gold/60 bg-[#501e29] text-white">
          <Image
            src="/ambiance/08-paris-au-crepuscule.webp"
            alt=""
            fill
            sizes="100vw"
            className="-z-20 object-cover object-[50%_56%] opacity-45 mix-blend-luminosity"
          />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-r from-[#40151e]/25 via-[#40151e]/95 to-[#40151e]/25" />
          <div data-reveal className="mx-auto flex max-w-300 flex-col items-center gap-5 px-6 py-24 text-center lg:py-40">
            <h2 className={styles.heading}>{c.ctaTitle}</h2>
            <p className="max-w-135 text-lg leading-relaxed text-[#f4e9df]">
              {c.ctaText}
            </p>
            <a href="#rdv" className={`${styles.action} ${styles.gold} mt-2`}>{c.ctaButton} <span aria-hidden="true">→</span></a>
          </div>
        </section>
        <section id="rdv" aria-labelledby="titre-rdv" className="mx-auto grid w-[91%] max-w-300 gap-10 py-20 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16 lg:py-36">
          <div id="contact" data-reveal>
            <p className={styles.kicker}>{c.rdvKicker}</p>
            <h2 id="titre-rdv" className={`${styles.heading} mt-2`}>{c.rdvTitle}</h2>
            <address className="mt-6 text-[17px] leading-loose text-body not-italic">
              {site.street}, {site.postalCode} {site.city}
              <br />
              {hours(lang, site.hours)}
              <br />
              <a href={site.phoneHref} className="link">{site.phone}</a>
              <br />
              <a href={`mailto:${site.email}`} className="link">{site.email}</a>
            </address>
          </div>
          <div id="reserver" data-reveal style={{ "--reveal-delay": "0.15s" } as React.CSSProperties}>
            <BookingForm
              minDay={isoDay(new Date(Date.now() + 86_400_000))}
              maxDay={isoDay(new Date(Date.now() + 90 * 86_400_000))}
              creation={creation}
              model={model}
              lang={lang}
            />
          </div>
        </section>
      </main>
      <Footer lang={lang} />
      <Reveal />
    </>
  );
}
