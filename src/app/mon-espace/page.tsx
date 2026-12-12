import type { Metadata } from "next";
import Link from "next/link";
import { requireCustomer } from "@/lib/auth0";
import { fabricSwatchStyle } from "@/lib/constants";
import { db } from "@/lib/db";
import { shortDate } from "@/lib/format";
import { AtelierHeader } from "@/components/atelier/AtelierHeader";
import { DeleteCreationButton } from "@/components/atelier/DeleteCreationButton";
import { OrderTracking } from "@/components/site/OrderTracking";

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

  return (
    <div className="flex min-h-screen flex-col bg-night text-white">
      <AtelierHeader customer={customer} current="espace" />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-8 lg:py-12">
        <div>
          <p className="eyebrow text-gold">Espace client</p>
          <h1 className="text-4xl lg:text-5xl">Mon espace</h1>
        </div>

        <section aria-labelledby="commandes" className="flex flex-col gap-4">
          <h2 id="commandes" className="text-3xl">Mes commandes</h2>
          {orders.length > 0 ? (
            <ul className="flex flex-col gap-4">
              {orders.map((order) => (
                <OrderTracking key={order.id} order={order} />
              ))}
            </ul>
          ) : (
            <p className="max-w-xl border border-line bg-ink p-4 text-[17px] leading-relaxed text-silver lg:p-6">
              {customer.verified || customer.demo
                ? `Aucune commande en cours n'est rattachée à ${customer.email}. Si vous avez commandé à l'atelier, donnez cette adresse à Eric : votre commande apparaîtra ici.`
                : "Confirmez votre adresse e-mail (lien reçu à l'inscription) pour voir ici l'avancement de vos commandes."}
            </p>
          )}
        </section>

        <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-3xl">Mes créations</h2>
          {creations.length > 0 && (
            <Link href="/atelier" className="btn btn-gold">
              Nouvelle création
            </Link>
          )}
        </div>

        {creations.length === 0 ? (
          <section className="flex flex-col items-start gap-5 border border-line bg-ink p-6 lg:p-10">
            <h3 className="text-2xl">Aucune création pour l&apos;instant</h3>
            <p className="max-w-xl text-lg leading-relaxed text-silver">
              Composez votre costume dans l&apos;atelier : coupe, tissu, revers, boutons et doublure. Vous le
              retrouverez ici, prêt à être envoyé au tailleur.
            </p>
            <Link href="/atelier" className="btn btn-gold">
              Ouvrir l&apos;atelier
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
                    aria-label={fabric ? `Tissu ${fabric.name}` : "Tissu retiré de la collection"}
                    className="size-14 shrink-0 border border-edge bg-panel lg:size-20"
                    style={fabric && fabricSwatchStyle(fabric.color, fabric.pattern, fabric.image)}
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <h3 className="break-words text-2xl lg:text-[28px]">{creation.title}</h3>
                      <p className={`text-[15px] ${creation.sentAt ? "text-gold" : "text-silver"}`}>
                        {creation.sentAt ? `Envoyée au tailleur le ${shortDate(creation.sentAt)}` : "Brouillon"}
                      </p>
                    </div>
                    <p className="break-words text-[17px] leading-normal">{creation.summary}</p>
                    <p className="text-[15px] text-silver">Modifiée le {shortDate(creation.updatedAt)}</p>
                    <div className="flex flex-wrap items-center gap-x-6 text-base">
                      <Link href={`/atelier?creation=${creation.id}`} className={link}>
                        Rouvrir dans l&apos;atelier
                      </Link>
                      <Link href={`/?creation=${creation.id}#rdv`} className={link}>
                        Prendre rendez-vous avec cette création
                      </Link>
                      <DeleteCreationButton id={creation.id} title={creation.title} />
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
