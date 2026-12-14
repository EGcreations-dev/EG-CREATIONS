import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteCampaign, launchCampaign, setCampaignRunning } from "@/app/gestion/_actions/invitations";
import { ActionButton } from "@/components/gestion/ActionButton";
import { CampaignForm, TestForm } from "@/components/gestion/InvitationForms";
import { CAMPAIGN_STATUS } from "@/components/gestion/invitation-status";
import { Card, PageHeader, Pill, TD, TH } from "@/components/gestion/ui";
import { requireAdmin } from "@/lib/auth0";
import { db } from "@/lib/db";
import { DAILY_CAP, channelReady } from "@/lib/invitations";
import { atelierEmail } from "@/lib/mail";
import { formatPhone } from "@/lib/phone";

export const metadata: Metadata = { title: "Invitation" };

const SEND_STATUS: Record<string, string> = { attente: "En attente", envoi: "En cours", envoye: "Envoyés", echec: "Échecs", ignore: "Ignorés" };

export default async function CampaignPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const campaign = await db.campaign.findUnique({ where: { id } });
  if (!campaign) notFound();
  const status = CAMPAIGN_STATUS[campaign.status] ?? CAMPAIGN_STATUS.brouillon;
  const draft = campaign.status === "brouillon";

  // Brouillon : combien de contacts recevront l'invitation. Lancée : où en est l'envoi.
  const [reachEmail, reachSms, counts, failures] = await Promise.all([
    campaign.emailBody ? db.contact.count({ where: { email: { not: null }, optOutEmailAt: null } }) : 0,
    campaign.smsBody
      ? db.contact.count({ where: { OR: [{ phone: { startsWith: "+336" } }, { phone: { startsWith: "+337" } }], optOutSmsAt: null } })
      : 0,
    db.campaignSend.groupBy({ by: ["channel", "status"], where: { campaignId: id }, _count: true }),
    db.campaignSend.findMany({
      where: { campaignId: id, status: "echec" },
      include: { contact: { select: { name: true, email: true, phone: true } } },
      orderBy: { createdAt: "asc" },
      take: 30,
    }),
  ]);
  const n = (channel: string, s: string) => counts.find((c) => c.channel === channel && c.status === s)?._count ?? 0;
  const channels = [campaign.emailBody && "email", campaign.smsBody && "sms"].filter(Boolean) as ("email" | "sms")[];

  return (
    <>
      <PageHeader title={campaign.name} subtitle={<Pill tone={status.tone}>{status.label}</Pill>}>
        <Link href="/gestion/invitations" className="btn btn-outline">
          Retour aux invitations
        </Link>
      </PageHeader>

      {draft ? (
        <>
          <Card title="Message">
            <CampaignForm campaign={campaign} />
          </Card>
          <Card title="Essai">
            <p className="text-[15px] text-slate">
              Recevez l’invitation telle que vos contacts la verront, avec le prénom « Eric ». Aucun contact ne la reçoit.
            </p>
            <TestForm id={campaign.id} hasEmail={!!campaign.emailBody} hasSms={!!campaign.smsBody} defaultEmail={atelierEmail()} />
          </Card>
          <Card title="Lancer l'envoi">
            <ul className="flex flex-col gap-2 text-[15px]">
              {campaign.emailBody ? (
                <li>
                  E-mail : <strong>{reachEmail}</strong> contacts, soit environ {Math.max(1, Math.ceil(reachEmail / DAILY_CAP.email))} jour
                  {reachEmail > DAILY_CAP.email ? "s" : ""} d’envoi ({DAILY_CAP.email} par jour).
                  {!channelReady("email") ? " Attention : l’envoi d’e-mails n’est pas configuré." : ""}
                </li>
              ) : null}
              {campaign.smsBody ? (
                <li>
                  SMS : <strong>{reachSms}</strong> portables.
                  {!channelReady("sms") ? " Attention : les SMS ne sont pas encore configurés, ils attendront." : ""}
                </li>
              ) : null}
            </ul>
            <div className="flex flex-wrap gap-3">
              <ActionButton action={launchCampaign} fields={{ id: campaign.id }} variant="ink">
                Lancer l&apos;envoi
              </ActionButton>
              <ActionButton action={deleteCampaign} fields={{ id: campaign.id }}>
                Supprimer le brouillon
              </ActionButton>
            </div>
          </Card>
        </>
      ) : (
        <>
          <Card title="Avancement">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-rule">
                    <th className={TH}>Canal</th>
                    {Object.values(SEND_STATUS).map((l) => (
                      <th key={l} className={TH}>
                        {l}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {channels.map((ch) => (
                    <tr key={ch} className="border-b border-rule last:border-0">
                      <td className={TD}>{ch === "email" ? "E-mail" : "SMS"}</td>
                      {Object.keys(SEND_STATUS).map((s) => (
                        <td key={s} className={TD}>
                          {n(ch, s)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-sm text-slate">
              Envoi par lots toutes les 10 minutes : e-mails de 8 h à 21 h ({DAILY_CAP.email} par jour au plus), SMS du lundi au samedi
              de 8 h à 20 h. Rechargez la page pour voir l’avancement.
            </p>
            <div className="flex flex-wrap gap-3">
              {campaign.status === "en_cours" ? (
                <ActionButton action={setCampaignRunning} fields={{ id: campaign.id, run: "false" }}>
                  Suspendre l&apos;envoi
                </ActionButton>
              ) : null}
              {campaign.status === "suspendue" ? (
                <ActionButton action={setCampaignRunning} fields={{ id: campaign.id, run: "true" }} variant="ink">
                  Reprendre l&apos;envoi
                </ActionButton>
              ) : null}
              {campaign.status !== "en_cours" ? (
                <ActionButton action={deleteCampaign} fields={{ id: campaign.id }}>
                  Supprimer l&apos;invitation
                </ActionButton>
              ) : null}
            </div>
          </Card>

          {failures.length ? (
            <Card title="Échecs">
              <ul className="flex flex-col gap-2 text-[15px]">
                {failures.map((f) => (
                  <li key={f.id}>
                    {f.contact.name ?? (f.channel === "email" ? f.contact.email : formatPhone(f.contact.phone))} ({f.channel === "email" ? "e-mail" : "SMS"}) :{" "}
                    <span className="text-slate">{f.error}</span>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          <Card title="Message envoyé">
            {campaign.emailBody ? (
              <div className="flex flex-col gap-2">
                <p className="eyebrow text-slate">E-mail : {campaign.subject}</p>
                <p className="whitespace-pre-line text-[15px]">{campaign.emailBody}</p>
              </div>
            ) : null}
            {campaign.smsBody ? (
              <div className="flex flex-col gap-2 border-t border-rule pt-4">
                <p className="eyebrow text-slate">SMS</p>
                <p className="text-[15px]">{campaign.smsBody}</p>
              </div>
            ) : null}
          </Card>
        </>
      )}
    </>
  );
}
