import type { Metadata } from "next";
import Link from "next/link";
import { requireCustomer } from "@/lib/auth0";
import { fabricSwatchStyle } from "@/lib/constants";
import { db } from "@/lib/db";
import { shortDate } from "@/lib/format";
import { alternates, href, LOCALE, type Lang } from "@/lib/i18n";
import { localizedCreations } from "@/lib/creation-i18n";
import { AtelierHeader } from "@/components/atelier/AtelierHeader";
import { DeleteCreationButton } from "@/components/atelier/DeleteCreationButton";
import { OrderTracking } from "@/components/site/OrderTracking";

const COPY = {
  fr: {
    meta: {
      title: "Mon espace",
      description: "Suivez vos commandes en cours et retrouvez les costumes composés dans l'atelier de création.",
    },
    eyebrow: "Espace client",
    orders: "Mes commandes",
    noOrder: (email: string) =>
      `Aucune commande en cours n'est rattachée à ${email}. Si vous avez commandé à l'atelier, donnez cette adresse à Eric : votre commande apparaîtra ici.`,
    unverified: "Confirmez votre adresse e-mail (lien reçu à l'inscription) pour voir ici l'avancement de vos commandes.",
    creations: "Mes créations",
    newCreation: "Nouvelle création",
    noCreation: "Aucune création pour l'instant",
    noCreationText:
      "Composez votre costume dans l'atelier : coupe, tissu, revers, boutons et doublure. Vous le retrouverez ici, prêt à être envoyé au tailleur.",
    openAtelier: "Ouvrir l'atelier",
    fabric: (name: string) => `Tissu ${name}`,
    fabricGone: "Tissu retiré de la collection",
    sent: (date: string) => `Envoyée au tailleur le ${date}`,
    draft: "Brouillon",
    edited: (date: string) => `Modifiée le ${date}`,
    reopen: "Rouvrir dans l'atelier",
    book: "Prendre rendez-vous avec cette création",
  },
  en: {
    meta: {
      title: "My account",
      description: "Follow your orders in progress and find the suits you have designed in the design studio.",
    },
    eyebrow: "Client account",
    orders: "My orders",
    noOrder: (email: string) =>
      `No order in progress is linked to ${email}. If you have ordered at the workshop, give this address to Eric: your order will appear here.`,
    unverified: "Confirm your email address (link sent when you signed up) to follow the progress of your orders here.",
    creations: "My designs",
    newCreation: "New design",
    noCreation: "No designs yet",
    noCreationText:
      "Design your suit in the studio: cut, cloth, lapels, buttons and lining. You will find it here, ready to send to the tailor.",
    openAtelier: "Open the studio",
    fabric: (name: string) => `Cloth: ${name}`,
    fabricGone: "Cloth no longer in the collection",
    sent: (date: string) => `Sent to the tailor on ${date}`,
    draft: "Draft",
    edited: (date: string) => `Last edited on ${date}`,
    reopen: "Reopen in the studio",
    book: "Book an appointment with this design",
  },
};

export function monEspaceMetadata(lang: Lang): Metadata {
  return { ...COPY[lang].meta, robots: { index: false }, alternates: alternates(lang, "/mon-espace") };
}

const dateIn = (lang: Lang, d: Date) =>
  lang === "fr" ? shortDate(d) : new Intl.DateTimeFormat(LOCALE[lang], { dateStyle: "long", timeZone: "Europe/Paris" }).format(d);

/** Lit l'identifiant du tissu dans le JSON enregistré, sans supposer qu'il est bien formé. */
function fabricIdOf(config: string): string | null {
  try {
    const id: unknown = JSON.parse(config)?.fabricId;
    return typeof id === "string" ? id : null;
  } catch {
    return null;
  }
}

const link = "inline-flex min-h-11 items-center py-2 text-gold underline underline-offset-4 hover:text-white";

export async function MonEspacePage({ lang }: { lang: Lang }) {
  const c = COPY[lang];
  const customer = await requireCustomer(href(lang, "/mon-espace"));

  // Titres et résumés enregistrés en français (pour le tailleur) : recalculés en anglais si besoin.
  const creations = await localizedCreations(
    await db.creation.findMany({
      where: { userSub: customer.sub },
      orderBy: { updatedAt: "desc" },
    }),
    lang,
  );
  // Les commandes sont celles de la fiche client qui porte la même adresse e-mail, une fois celle-ci vérifiée :
  // sans vérification, n'importe qui pourrait s'inscrire avec l'adresse d'un autre. En démonstration, un exemple.
  const orders =
    customer.demo || (customer.verified && customer.email)
      ? await db.order.findMany({
          where: customer.demo ? {} : { client: { email: { equals: customer.email, mode: "insensitive" } } },
          orderBy: { updatedAt: "desc" },
          take: customer.demo ? 2 : 20,
        })
      : [];

  const fabricIds = creations.map((c) => fabricIdOf(c.config)).filter((id) => id !== null);
  const fabrics = fabricIds.length
    ? // Le tissu est désigné par son identifiant public, ou par son identifiant interne dans les anciennes créations.
      await db.fabric.findMany({
        where: { OR: [{ slug: { in: fabricIds } }, { id: { in: fabricIds } }] },
        select: { id: true, slug: true, name: true, color: true, pattern: true, image: true },
      })
    : [];

  return (
    <div className="flex min-h-screen flex-col bg-night text-white">
      <AtelierHeader customer={customer} current="espace" lang={lang} />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-8 lg:py-12">
        <div>
          <p className="eyebrow text-gold">{c.eyebrow}</p>
          <h1 className="text-4xl lg:text-5xl">{c.meta.title}</h1>
        </div>

        <section aria-labelledby="commandes" className="flex flex-col gap-4">
          <h2 id="commandes" className="text-3xl">{c.orders}</h2>
          {orders.length > 0 ? (
            <ul className="flex flex-col gap-4">
              {orders.map((order) => (
                <OrderTracking key={order.id} order={order} lang={lang} />
              ))}
            </ul>
          ) : (
            <p className="max-w-xl border border-line bg-ink p-4 text-[17px] leading-relaxed text-silver lg:p-6">
              {customer.verified || customer.demo ? c.noOrder(customer.email) : c.unverified}
            </p>
          )}
        </section>

        <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-3xl">{c.creations}</h2>
          {creations.length > 0 && (
            <Link href={href(lang, "/atelier")} className="btn btn-gold">
              {c.newCreation}
            </Link>
          )}
        </div>

        {creations.length === 0 ? (
          <section className="flex flex-col items-start gap-5 border border-line bg-ink p-6 lg:p-10">
            <h3 className="text-2xl">{c.noCreation}</h3>
            <p className="max-w-xl text-lg leading-relaxed text-silver">{c.noCreationText}</p>
            <Link href={href(lang, "/atelier")} className="btn btn-gold">
              {c.openAtelier}
            </Link>
          </section>
        ) : (
          <ul className="flex flex-col gap-4">
            {creations.map((creation) => {
              const key = fabricIdOf(creation.config);
              const fabric = fabrics.find((f) => f.slug === key) ?? fabrics.find((f) => f.id === key);
              return (
                <li key={creation.id} className="flex gap-4 border border-line bg-ink p-4 lg:gap-6 lg:p-6">
                  <div
                    role="img"
                    aria-label={fabric ? c.fabric(fabric.name) : c.fabricGone}
                    className="size-14 shrink-0 border border-edge bg-panel lg:size-20"
                    style={fabric && fabricSwatchStyle(fabric.color, fabric.pattern, fabric.image)}
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <h3 className="break-words text-2xl lg:text-[28px]">{creation.title}</h3>
                      <p className={`text-[15px] ${creation.sentAt ? "text-gold" : "text-silver"}`}>
                        {creation.sentAt ? c.sent(dateIn(lang, creation.sentAt)) : c.draft}
                      </p>
                    </div>
                    <p className="break-words text-[17px] leading-normal">{creation.summary}</p>
                    <p className="text-[15px] text-silver">{c.edited(dateIn(lang, creation.updatedAt))}</p>
                    <div className="flex flex-wrap items-center gap-x-6 text-base">
                      <Link href={href(lang, `/atelier?creation=${creation.id}`)} className={link}>
                        {c.reopen}
                      </Link>
                      <Link href={href(lang, `/?creation=${creation.id}#rdv`)} className={link}>
                        {c.book}
                      </Link>
                      <DeleteCreationButton id={creation.id} title={creation.title} lang={lang} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </div>
  );
}
