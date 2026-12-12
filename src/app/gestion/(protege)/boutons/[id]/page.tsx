import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ButtonForm } from "@/components/gestion/ButtonForm";
import { Card, CardLink, PageHeader } from "@/components/gestion/ui";
import { requireAdmin, supplierRef } from "@/lib/auth0";
import { BUTTON_CATEGORIES, buttonImage } from "@/lib/constants";
import { labelOf } from "@/components/gestion/util";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Modifier un bouton" };

export default async function EditButtonPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const button = await db.button.findUnique({
    where: { id },
    omit: { photo: true },
  });
  if (!button) notFound();

  return (
    <>
      <PageHeader title={button.name} subtitle={`${labelOf(BUTTON_CATEGORIES, button.category)}, ${button.online ? "en ligne" : "masqué"}`}>
        <CardLink href="/gestion/boutons">Retour aux boutons</CardLink>
      </PageHeader>
      <Card className="max-w-3xl">
        <ButtonForm
          button={{
            id: button.id,
            name: button.name,
            reference: supplierRef(button.reference),
            colorName: button.colorName,
            color: button.color,
            supplementCents: button.supplementCents,
            sortOrder: button.sortOrder,
            online: button.online,
            image: buttonImage({ ...button, hasPhoto: button.photoType != null }),
          }}
        />
      </Card>
    </>
  );
}
