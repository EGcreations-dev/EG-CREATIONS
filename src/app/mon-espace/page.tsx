import type { Metadata } from "next";
import Link from "next/link";
import { requireCustomer } from "@/lib/auth0";
import { fabricSwatchStyle } from "@/lib/constants";
import { db } from "@/lib/db";
import { hour, longDate, shortDate } from "@/lib/format";
import { AtelierHeader } from "@/components/atelier/AtelierHeader";
import { DeleteCreationButton } from "@/components/atelier/DeleteCreationButton";
import { OrderTracking } from "@/components/site/OrderTracking";
import { site } from "@/lib/site";

// Page personnelle : jamais prérendue ni mise en cache.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mon espace",
  description: "Suivez vos commandes en cours et retrouvez les costumes composés dans l'atelier de création.",
  robots: { index: false },
};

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

export default async function MonEspacePage() {
  const customer = await requireCustomer("/mon-espace");

  const creations = await db.creation.findMany({
    where: { userSub: customer.sub },
    orderBy: { updatedAt: "desc" },
  });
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
      <AtelierHeader customer={customer} current="espace" />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-4 py-8 lg:px-8 lg:py-14">
        {/* En-tête : salutation, chiffres clés et les deux actions du client. */}
        <section className="flex flex-col gap-6 border-b border-line pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-3">
            <p className="eyebrow text-gold">Espace client</p>
            <h1 className="text-4xl lg:text-6xl">{firstName ? `Bonjour ${firstName}` : "Mon espace"}</h1>
            <p className="max-w-xl text-lg leading-relaxed text-silver">
              Suivez l&apos;avancement de vos commandes et retrouvez les costumes composés dans l&apos;atelier.
            </p>
          </div>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <dl className="flex gap-8 whitespace-nowrap">
              <div>
                <dt className="text-[13px] tracking-wide text-silver uppercase">En cours</dt>
                <dd className="mt-1 font-serif text-5xl leading-none text-gold">{inProgress.length}</dd>
              </div>
              <div>
                <dt className="text-[13px] tracking-wide text-silver uppercase">Créations</dt>
                <dd className="mt-1 font-serif text-5xl leading-none text-gold">{creations.length}</dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-3">
              <Link href="/atelier" className="btn btn-gold">
                Nouvelle création
              </Link>
              <Link href="/#rdv" className="btn btn-ghost">
                Prendre rendez-vous
              </Link>
            </div>
          </div>
        </section>

        {nextFitting?.fittingAt && (
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-l-2 border-gold bg-ink px-5 py-4 text-lg">
            <span className="eyebrow text-gold">Prochain essayage</span>
            <span>
              {longDate(nextFitting.fittingAt)} à {hour(nextFitting.fittingAt)}, {nextFitting.piece.toLowerCase()}
            </span>
          </p>
        )}

        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-12">
          <div className="flex min-w-0 flex-col gap-12">
            <section aria-labelledby="commandes" className="flex flex-col gap-5">
              <h2 id="commandes" className="text-3xl">Mes commandes</h2>
              {orders.length > 0 ? (
                <ul className="flex flex-col gap-5">
                  {orders.map((order) => (
                    <OrderTracking key={order.id} order={order} />
                  ))}
                </ul>
              ) : (
                <p className="border border-line bg-ink p-5 text-[17px] leading-relaxed text-silver lg:p-7">
                  {customer.verified || customer.demo
                    ? `Aucune commande en cours n'est rattachée à ${customer.email}. Si vous avez commandé à l'atelier, donnez cette adresse à ${site.tailor} : votre commande apparaîtra ici.`
                    : "Confirmez votre adresse e-mail (lien reçu à l'inscription) pour voir ici l'avancement de vos commandes."}
                </p>
              )}
            </section>

            <section aria-labelledby="creations" className="flex flex-col gap-5">
              <h2 id="creations" className="text-3xl">Mes créations</h2>
              {creations.length === 0 ? (
                <div className="flex flex-col items-start gap-5 border border-line bg-ink p-6 lg:p-10">
                  <h3 className="text-2xl">Aucune création pour l&apos;instant</h3>
                  <p className="max-w-xl text-lg leading-relaxed text-silver">
                    Composez votre costume dans l&apos;atelier : coupe, tissu, revers, boutons et doublure. Vous le
                    retrouverez ici, prêt à être envoyé au tailleur.
                  </p>
                  <Link href="/atelier" className="btn btn-gold">
                    Ouvrir l&apos;atelier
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
                          aria-label={fabric ? `Tissu ${fabric.name}` : "Tissu retiré de la collection"}
                          className="relative h-28 border-b border-line bg-panel bg-cover"
                          style={fabric && fabricSwatchStyle(fabric.color, fabric.pattern, fabric.image)}
                        >
                          <span className={`absolute top-3 left-3 px-2.5 py-1 text-[12px] tracking-wide ${creation.sentAt ? "bg-gold text-ink" : "bg-night/85 text-silver"}`}>
                            {creation.sentAt ? `Envoyée le ${shortDate(creation.sentAt)}` : "Brouillon"}
                          </span>
                        </div>
                        <div className="flex flex-1 flex-col gap-3 p-5">
                          <h3 className="text-2xl break-words">{creation.title}</h3>
                          <p className="line-clamp-3 text-[15px] leading-relaxed break-words text-silver">{creation.summary}</p>
                          <p className="text-[13px] text-silver/80">Modifiée le {shortDate(creation.updatedAt)}</p>
                          <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-line pt-3 text-[15px]">
                            <Link href={`/atelier?creation=${creation.id}`} className={link}>
                              Rouvrir
                            </Link>
                            <Link href={`/?creation=${creation.id}#rdv`} className={link}>
                              Prendre rendez-vous
                            </Link>
                            <DeleteCreationButton id={creation.id} title={creation.title} />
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
            <h2 id="atelier" className="text-2xl">L&apos;atelier</h2>
            <address className="flex flex-col gap-1 text-[15px] leading-relaxed not-italic text-silver">
              <span className="text-white">{site.name}</span>
              <span>{site.street}</span>
              <span>
                {site.postalCode} {site.city}
              </span>
            </address>
            <p className="text-[15px] leading-relaxed text-silver">{site.hours}</p>
            <div className="flex flex-col gap-1 border-t border-line pt-4 text-[15px]">
              <a href={site.phoneHref} className={link}>
                {site.phone}
              </a>
              <a href={`mailto:${site.email}`} className={link}>
                {site.email}
              </a>
            </div>
            <Link href="/#rdv" className="btn btn-ghost w-full">
              Prendre rendez-vous
            </Link>
          </aside>
        </div>
      </main>
    </div>
  );
}
