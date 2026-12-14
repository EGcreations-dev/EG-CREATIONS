import type { Metadata } from "next";
import Link from "next/link";
import { deleteContact } from "@/app/gestion/_actions/invitations";
import { ActionButton } from "@/components/gestion/ActionButton";
import { Card, Empty, PageHeader, TD, TH } from "@/components/gestion/ui";
import { requireAdmin } from "@/lib/auth0";
import { db } from "@/lib/db";
import { formatPhone } from "@/lib/phone";

export const metadata: Metadata = { title: "Contacts des invitations" };

const LIMIT = 300;

export default async function ContactsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdmin();
  const q = ((await searchParams).q ?? "").trim().slice(0, 80);
  const words = q.split(/\s+/).filter(Boolean);
  const where = {
    AND: words.map((w) => ({
      OR: [
        { name: { contains: w, mode: "insensitive" as const } },
        { email: { contains: w.toLowerCase() } },
        { phone: { contains: w.replace(/^0/, "") } },
      ],
    })),
  };
  const [count, contacts] = await Promise.all([
    db.contact.count({ where }),
    db.contact.findMany({ where, orderBy: [{ name: "asc" }, { email: "asc" }], take: LIMIT }),
  ]);

  return (
    <>
      <PageHeader title="Contacts" subtitle={`${count} contact${count > 1 ? "s" : ""}`}>
        <Link href="/gestion/invitations" className="btn btn-outline">
          Retour aux invitations
        </Link>
      </PageHeader>

      <Card>
        <form action="/gestion/invitations/contacts" role="search" className="flex flex-wrap items-end gap-3">
          <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-1.5">
            <label htmlFor="q" className="text-[15px] font-medium">
              Rechercher par nom, e-mail ou téléphone
            </label>
            <input id="q" name="q" type="search" defaultValue={q} className="field" autoComplete="off" />
          </div>
          <button type="submit" className="btn btn-outline">
            Rechercher
          </button>
        </form>

        {contacts.length === 0 ? (
          <Empty>{q ? "Aucun contact ne correspond à cette recherche." : "Aucun contact : importez un fichier depuis la page des invitations."}</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-rule">
                  <th className={TH}>Nom</th>
                  <th className={TH}>E-mail</th>
                  <th className={TH}>Téléphone</th>
                  <th className={TH}>Origine</th>
                  <th className={TH}>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {contacts.map((c) => (
                  <tr key={c.id} className="border-b border-rule align-top last:border-0">
                    <td className={TD}>{c.name ?? "–"}</td>
                    <td className={TD}>
                      {c.email ?? "–"}
                      {c.optOutEmailAt ? <span className="block text-sm text-slate">désinscrit des e-mails</span> : null}
                    </td>
                    <td className={TD}>
                      {formatPhone(c.phone) || "–"}
                      {c.optOutSmsAt ? <span className="block text-sm text-slate">désinscrit des SMS</span> : null}
                    </td>
                    <td className={TD}>{c.source === "client" ? "Fiche client" : "Import"}</td>
                    <td className={`${TD} text-right`}>
                      <ActionButton action={deleteContact} fields={{ id: c.id }}>
                        Supprimer
                      </ActionButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {count > LIMIT ? <p className="pt-3 text-sm text-slate">Les {LIMIT} premiers sont affichés : affinez la recherche.</p> : null}
          </div>
        )}
      </Card>
    </>
  );
}
