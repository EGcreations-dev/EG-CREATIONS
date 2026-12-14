import type { Metadata } from "next";
import Link from "next/link";
import { addClientsToContacts } from "@/app/gestion/_actions/invitations";
import { ActionButton } from "@/components/gestion/ActionButton";
import { ImportForm } from "@/components/gestion/InvitationForms";
import { Card, CardLink, Empty, PageHeader, Pill, TD, TH } from "@/components/gestion/ui";
import { CAMPAIGN_STATUS as STATUS } from "@/components/gestion/invitation-status";
import { requireAdmin } from "@/lib/auth0";
import { db } from "@/lib/db";
import { shortDate } from "@/lib/format";
import { DAILY_CAP, channelReady } from "@/lib/invitations";
import { smsCredits } from "@/lib/sms";

export const metadata: Metadata = { title: "Invitations" };

export default async function InvitationsPage() {
  await requireAdmin();
  const [total, withEmail, withPhone, optedOut, campaigns, credits] = await Promise.all([
    db.contact.count(),
    db.contact.count({ where: { email: { not: null }, optOutEmailAt: null } }),
    db.contact.count({ where: { phone: { startsWith: "+336" }, optOutSmsAt: null } }).then(async (n) =>
      n + (await db.contact.count({ where: { phone: { startsWith: "+337" }, optOutSmsAt: null } })),
    ),
    db.contact.count({ where: { OR: [{ optOutEmailAt: { not: null } }, { optOutSmsAt: { not: null } }] } }),
    db.campaign.findMany({ orderBy: { createdAt: "desc" }, include: { sends: { select: { status: true } } } }),
    smsCredits(),
  ]);

  return (
    <>
      <PageHeader title="Invitations" subtitle="Inviter vos contacts sur le nouveau site, par e-mail et par SMS">
        <Link href="/gestion/invitations/nouvelle" className="btn btn-ink">
          Nouvelle invitation
        </Link>
      </PageHeader>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Carnet de contacts" aside={<CardLink href="/gestion/invitations/contacts">Voir les contacts</CardLink>}>
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              ["Contacts", total],
              ["Joignables par e-mail", withEmail],
              ["Joignables par SMS", withPhone],
              ["Désinscrits", optedOut],
            ].map(([label, n]) => (
              <div key={label} className="flex flex-col">
                <dt className="text-sm text-slate">{label}</dt>
                <dd className="font-serif text-[30px] leading-tight">{n}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-wrap items-start gap-3 border-t border-rule pt-4">
            <ActionButton action={addClientsToContacts} fields={{}}>
              Ajouter les fiches clients
            </ActionButton>
          </div>
          <div className="border-t border-rule pt-4">
            <ImportForm />
          </div>
        </Card>

        <Card title="Envoi">
          <ul className="flex flex-col gap-3 text-[15px]">
            <li>
              <strong>E-mail :</strong>{" "}
              {channelReady("email") ? `prêt, ${DAILY_CAP.email} invitations par jour au plus, entre 8 h et 21 h.` : "non configuré (Resend)."}
            </li>
            <li>
              <strong>SMS :</strong>{" "}
              {channelReady("sms")
                ? `prêt${credits !== null ? `, ${credits} crédits OVH restants` : ""}. Du lundi au samedi, de 8 h à 20 h, hors jours fériés.`
                : "pas encore configuré : il faut les accès à l'API SMS d'OVH."}
            </li>
            <li className="text-slate">
              Les messages partent par petits lots toutes les 10 minutes. Chacun peut se désinscrire : par le lien en bas de
              l’e-mail, ou en répondant STOP au SMS.
            </li>
          </ul>
        </Card>
      </div>

      <Card title="Vos invitations">
        {campaigns.length === 0 ? (
          <Empty>Aucune invitation pour l’instant. Commencez par importer vos contacts, puis créez une invitation.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-rule">
                  <th className={TH}>Invitation</th>
                  <th className={TH}>Canaux</th>
                  <th className={TH}>Statut</th>
                  <th className={TH}>Envoyés</th>
                  <th className={TH}>Créée le</th>
                </tr>
              </thead>
              <tbody>
                {campaigns.map((c) => {
                  const sent = c.sends.filter((s) => s.status === "envoye").length;
                  const s = STATUS[c.status] ?? STATUS.brouillon;
                  return (
                    <tr key={c.id} className="border-b border-rule last:border-0">
                      <td className={TD}>
                        <Link href={`/gestion/invitations/${c.id}`} className="link">
                          {c.name}
                        </Link>
                      </td>
                      <td className={TD}>{[c.emailBody && "E-mail", c.smsBody && "SMS"].filter(Boolean).join(" et ")}</td>
                      <td className={TD}>
                        <Pill tone={s.tone}>{s.label}</Pill>
                      </td>
                      <td className={TD}>{c.sends.length ? `${sent} / ${c.sends.length}` : "–"}</td>
                      <td className={TD}>{shortDate(c.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
