import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageShell } from "@/components/site/PageShell";
import { getPrices } from "@/lib/vitrine";
import { JsonLd, serviceJsonLd } from "@/lib/seo";
import { alternates, href, type Lang } from "@/lib/i18n";
import { localizePrices } from "@/lib/site-en";

const COPY = {
  fr: {
    meta: {
      title: "Retouches à Paris 8e : tarifs de l'atelier",
      description:
        "Ourlets, reprises de ceinture, doublures, fermetures, robes de soirée. Un atelier de retouches complet rue de Ponthieu, avec la grille des tarifs.",
    },
    eyebrow: "Atelier de retouches",
    title: <>Vos vêtements, <em>remis à votre mesure</em></>,
    intro:
      "Quarante ans de métier et un atelier complet sur place : ourlets, reprises, doublures, costumes, robes de soirée. Pour vos vêtements comme pour ceux de la maison.",
    image: "Détail d'une manche de veste à rayures, quatre boutons",
    quoteTitle: <>Vestes, robes, pièces délicates : <em>sur devis</em></>,
    quoteText:
      "Cintrer une veste, reprendre des manches, ajuster une robe de soirée ou une tenue de cérémonie : chaque pièce est différente. Passez à l'atelier avec le vêtement, Eric vous donne le prix et la date de remise sur place.",
    homeText: "Vous ne pouvez pas vous déplacer ? L'atelier vient à vous, à domicile ou au bureau, sur rendez-vous.",
    cta: "Déposer une retouche",
  },
  en: {
    meta: {
      title: "Alterations in Paris 8e: workshop prices",
      description:
        "Hems, waistband adjustments, linings, zips, evening dresses. A fully equipped alterations workshop on rue de Ponthieu, with its price list.",
    },
    eyebrow: "Alterations workshop",
    title: <>Your clothes, <em>brought back to your measure</em></>,
    intro:
      "Forty years of craft and a fully equipped workshop on site: hems, adjustments, linings, suits, evening dresses. For your own clothes as well as those made by the house.",
    image: "Detail of a striped jacket sleeve with four buttons",
    quoteTitle: <>Jackets, dresses, delicate pieces: <em>by quotation</em></>,
    quoteText:
      "Taking in a jacket, shortening sleeves, adjusting an evening dress or a ceremony outfit: every piece is different. Bring the garment to the workshop and Eric will give you the price and the date it will be ready, there and then.",
    homeText: "Unable to come in? The workshop comes to you, at home or at the office, by appointment.",
    cta: "Bring in an alteration",
  },
};

export function retouchesMetadata(lang: Lang): Metadata {
  return { ...COPY[lang].meta, alternates: alternates(lang, "/retouches") };
}

export async function RetouchesPage({ lang }: { lang: Lang }) {
  const c = COPY[lang];
  const { retouches: tarifsRetouches } = localizePrices(await getPrices(), lang);
  return (
    <PageShell lang={lang} eyebrow={c.eyebrow} title={c.title} intro={c.intro}>
      <JsonLd data={serviceJsonLd(lang, "retouches", tarifsRetouches.flatMap((g) => g.rows))} />
      <section className="mx-auto grid max-w-[1200px] gap-16 px-6 py-20 lg:grid-cols-2 lg:py-28">
        {tarifsRetouches.map((group) => (
          <div key={group.title} className="flex flex-col gap-6">
            <h2 className="text-4xl">{group.title}</h2>
            <dl className="text-[17px]">
              {group.rows.map((t) => (
                <div key={t.label} className="flex justify-between gap-4 border-b border-rule py-4">
                  <dt>{t.label}</dt>
                  <dd className="font-medium whitespace-nowrap">{t.price}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </section>

      <section className="bg-mist">
        <div className="mx-auto grid max-w-[1200px] items-center gap-12 px-6 py-20 lg:grid-cols-2 lg:py-28">
          <div className="relative aspect-[4/3]">
            <Image
              src="/images/univers/detail-rayure-manche.jpg"
              alt={c.image}
              fill
              sizes="(min-width: 1024px) 560px, 100vw"
              className="object-cover"
            />
          </div>
          <div className="flex flex-col gap-5">
            <h2 className="text-4xl leading-[1.1]">{c.quoteTitle}</h2>
            <p className="text-[17px] leading-relaxed text-body">{c.quoteText}</p>
            <p className="text-[17px] leading-relaxed text-body">{c.homeText}</p>
            <Link href={href(lang, "/#rdv")} className="btn btn-ink mt-2 self-start">{c.cta}</Link>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
