import type { Metadata } from "next";
import Link from "next/link";
import { CampaignForm } from "@/components/gestion/InvitationForms";
import { Card, PageHeader } from "@/components/gestion/ui";
import { requireAdmin } from "@/lib/auth0";

export const metadata: Metadata = { title: "Nouvelle invitation" };

export default async function NewCampaignPage() {
  await requireAdmin();
  return (
    <>
      <PageHeader title="Nouvelle invitation" subtitle="Rien ne part tant que vous n'avez pas lancé l'envoi.">
        <Link href="/gestion/invitations" className="btn btn-outline">
          Retour
        </Link>
      </PageHeader>
      <Card>
        <CampaignForm />
      </Card>
    </>
  );
}
