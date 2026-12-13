import type { Metadata } from "next";
import Link from "next/link";
import { requireCustomer } from "@/lib/auth0";
import { fabricSwatchStyle } from "@/lib/constants";
import { db } from "@/lib/db";
import { hour, longDate, shortDate } from "@/lib/format";
import { alternates, href, LOCALE, type Lang } from "@/lib/i18n";
import { localizedCreations } from "@/lib/creation-i18n";
import { site } from "@/lib/site";
import { hours } from "@/lib/site-en";
import { AtelierHeader } from "@/components/atelier/AtelierHeader";
import { DeleteCreationButton } from "@/components/atelier/DeleteCreationButton";
import { OrderTracking } from "@/components/site/OrderTracking";

const TZ = "Europe/Paris";

const COPY = {
  fr: {
    meta: {
      title: "Mon espace",
      description: "Suivez vos commandes en cours et retrouvez les costumes composés dans l'atelier de création.",
    },
    eyebrow: "Espace client",
    hello: (name: string) => `Bonjour ${name}`,
    intro: "Suivez l'avancement de vos commandes et retrouvez les costumes composés dans l'atelier.",
    inProgress: "En cours",
    creationsCount: "Créations",
    newCreation: "Nouvelle création",
    book: "Prendre rendez-vous",
    nextFitting: "Prochain essayage",
    fittingLine: (d: Date, piece: string) => `${longDate(d)} à ${hour(d)}, ${piece.toLowerCase()}`,
    orders: "Mes commandes",
    noOrder: (email: string) =>
      `Aucune commande en cours n'est rattachée à ${email}. Si vous avez commandé à l'atelier, donnez cette adresse à ${site.tailor} : votre commande apparaîtra ici.`,
    unverified: "Confirmez votre adresse e-mail (lien reçu à l'inscription) pour voir ici l'avancement de vos commandes.",
    creations: "Mes créations",
    noCreation: "Aucune création pour l'instant",
    noCreationText:
      "Composez votre costume dans l'atelier : coupe, tissu, revers, boutons et doublure. Vous le retrouverez ici, prêt à être envoyé au tailleur.",
    openAtelier: "Ouvrir l'atelier",
    fabric: (name: string) => `Tissu ${name}`,
    fabricGone: "Tissu retiré de la collection",
    sent: (date: string) => `Envoyée le ${date}`,
    draft: "Brouillon",
    edited: (date: string) => `Modifiée le ${date}`,
    reopen: "Rouvrir",
    workshop: "L'atelier",
  },
  en: {
    meta: {
      title: "My account",
      description: "Follow your orders in progress and find the suits you have designed in the design studio.",
    },
    eyebrow: "Client account",
    hello: (name: string) => `Hello ${name}`,
    intro: "Follow the progress of your orders and find the suits you have designed in the studio.",
    inProgress: "In progress",
    creationsCount: "Designs",
    newCreation: "New design",
    book: "Book an appointment",
    nextFitting: "Next fitting",
    fittingLine: (d: Date, piece: string) => {
      const day = new Intl.DateTimeFormat(LOCALE.en, { weekday: "long", day: "numeric", month: "long", timeZone: TZ }).format(d);
      const time = new Intl.DateTimeFormat(LOCALE.en, { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: TZ }).format(d);
      return `${day} at ${time}, ${piece.toLowerCase()}`;
    },
    orders: "My orders",
    noOrder: (email: string) =>
      `No order in progress is linked to ${email}. If you have ordered at the workshop, give this address to ${site.tailor}: your order will appear here.`,
    unverified: "Confirm your email address (link sent when you signed up) to follow the progress of your orders here.",
    creations: "My designs",
    noCreation: "No designs yet",
    noCreationText:
      "Design your suit in the studio: cut, cloth, lapels, buttons and lining. You will find it here, ready to send to the tailor.",
    openAtelier: "Open the studio",
    fabric: (name: string) => `Cloth: ${name}`,
    fabricGone: "Cloth no longer in the collection",
    sent: (date: string) => `Sent on ${date}`,
    draft: "Draft",
    edited: (date: string) => `Last edited on ${date}`,
    reopen: "Reopen",
    workshop: "The workshop",
  },
};

export function monEspaceMetadata(lang: Lang): Metadata {
  return { ...COPY[lang].meta, robots: { index: false }, alternates: alternates(lang, "/mon-espace") };
}

const dateIn = (lang: Lang, d: Date) =>
  lang === "fr" ? shortDate(d) : new Intl.DateTimeFormat(LOCALE[lang], { dateStyle: "long", timeZone: TZ }).format(d);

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

  const inProgress = orders.filter((o) => o.step !== "livre");
  // Prochain essayage à venir, toutes commandes confondues : il est mis en avant en haut de page.
  const now = new Date();
  const nextFitting = orders
    .filter((o) => o.fittingAt && o.fittingAt > now)
    .sort((a, b) => a.fittingAt!.getTime() - b.fittingAt!.getTime())[0];
  const firstName = customer.demo ? "" : customer.name.split(/[\s@]/)[0];

  return (
    <div className="flex min-h-screen flex-col bg-night text-white">
      <AtelierHeader customer={customer} current="espace" lang={lang} />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-4 py-8 lg:px-8 lg:py-14">
        {/* En-tête : salutation, chiffres clés et les deux actions du client. */}
        <section className="flex flex-col gap-6 border-b border-line pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-3">
            <p className="eyebrow text-gold">{c.eyebrow}</p>
            <h1 className="text-4xl lg:text-6xl">{firstName ? c.hello(firstName) : c.meta.title}</h1>
            <p className="max-w-xl text-lg leading-relaxed text-silver">{c.intro}</p>
          </div>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <dl className="flex gap-8 whitespace-nowrap">
              <div>
                <dt className="text-[13px] tracking-wide text-silver uppercase">{c.inProgress}</dt>
                <dd className="mt-1 font-serif text-5xl leading-none text-gold">{inProgress.length}</dd>
              </div>
              <div>
                <dt className="text-[13px] tracking-wide text-silver uppercase">{c.creationsCount}</dt>
                <dd className="mt-1 font-serif text-5xl leading-none text-gold">{creations.length}</dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-3">
              <Link href={href(lang, "/atelier")} className="btn btn-gold">
                {c.newCreation}
              </Link>
              <Link href={href(lang, "/#rdv")} className="btn btn-ghost">
                {c.book}
              </Link>
            </div>
          </div>
        </section>

        {nextFitting?.fittingAt && (
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-l-2 border-gold bg-ink px-5 py-4 text-lg">
            <span className="eyebrow text-gold">{c.nextFitting}</span>
            <span>{c.fittingLine(nextFitting.fittingAt, nextFitting.piece)}</span>
          </p>
        )}

        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-12">
          <div className="flex min-w-0 flex-col gap-12">
            <section aria-labelledby="commandes" className="flex flex-col gap-5">
              <h2 id="commandes" className="text-3xl">{c.orders}</h2>
              {orders.length > 0 ? (
                <ul className="flex flex-col gap-5">
                  {orders.map((order) => (
                    <OrderTracking key={order.id} order={order} lang={lang} />
                  ))}
                </ul>
              ) : (
                <p className="border border-line bg-ink p-5 text-[17px] leading-relaxed text-silver lg:p-7">
                  {customer.verified || customer.demo ? c.noOrder(customer.email) : c.unverified}
                </p>
              )}
            </section>

            <section aria-labelledby="creations" className="flex flex-col gap-5">
              <h2 id="creations" className="text-3xl">{c.creations}</h2>
              {creations.length === 0 ? (
                <div className="flex flex-col items-start gap-5 border border-line bg-ink p-6 lg:p-10">
                  <h3 className="text-2xl">{c.noCreation}</h3>
                  <p className="max-w-xl text-lg leading-relaxed text-silver">{c.noCreationText}</p>
                  <Link href={href(lang, "/atelier")} className="btn btn-gold">
                    {c.openAtelier}
                  </Link>
                </div>
              ) : (
                <ul className="grid gap-5 sm:grid-cols-2">
                  {creations.map((creation) => {
                    const key = fabricIdOf(creation.config);
                    const fabric = fabrics.find((f) => f.slug === key) ?? fabrics.find((f) => f.id === key);
                    return (
                      <li key={creation.id} className="flex flex-col border border-line bg-ink">
                        {/* Bandeau du tissu choisi ; le statut se lit dessus. */}
                        <div
                          role="img"
                          aria-label={fabric ? c.fabric(fabric.name) : c.fabricGone}
                          className="relative h-28 border-b border-line bg-panel bg-cover"
                          style={fabric && fabricSwatchStyle(fabric.color, fabric.pattern, fabric.image)}
                        >
                          <span className={`absolute top-3 left-3 px-2.5 py-1 text-[12px] tracking-wide ${creation.sentAt ? "bg-gold text-ink" : "bg-night/85 text-silver"}`}>
                            {creation.sentAt ? c.sent(dateIn(lang, creation.sentAt)) : c.draft}
                          </span>
                        </div>
                        <div className="flex flex-1 flex-col gap-3 p-5">
                          <h3 className="text-2xl break-words">{creation.title}</h3>
                          <p className="line-clamp-3 text-[15px] leading-relaxed break-words text-silver">{creation.summary}</p>
                          <p className="text-[13px] text-silver/80">{c.edited(dateIn(lang, creation.updatedAt))}</p>
                          <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-line pt-3 text-[15px]">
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
            </section>
          </div>

          {/* L'atelier : où venir, quand, comment joindre Eric. */}
          <aside aria-labelledby="atelier" className="flex flex-col gap-5 self-start border border-line bg-ink p-6 lg:sticky lg:top-8">
            <h2 id="atelier" className="text-2xl">{c.workshop}</h2>
            <address className="flex flex-col gap-1 text-[15px] leading-relaxed not-italic text-silver">
              <span className="text-white">{site.name}</span>
              <span>{site.street}</span>
              <span>
                {site.postalCode} {site.city}
              </span>
            </address>
            <p className="text-[15px] leading-relaxed text-silver">{hours(lang, site.hours)}</p>
            <div className="flex flex-col gap-1 border-t border-line pt-4 text-[15px]">
              <a href={site.phoneHref} className={link}>
                {site.phone}
              </a>
              <a href={`mailto:${site.email}`} className={link}>
                {site.email}
              </a>
            </div>
            <Link href={href(lang, "/#rdv")} className="btn btn-ghost w-full">
              {c.book}
            </Link>
          </aside>
        </div>
      </main>
    </div>
  );
}
