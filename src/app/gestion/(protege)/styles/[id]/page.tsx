import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StyleForm } from "@/components/gestion/StyleForm";
import { Card, CardLink, PageHeader } from "@/components/gestion/ui";
import { requireAdmin, supplierRef } from "@/lib/auth0";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Modifier un style" };

export default async function EditStylePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const style = await db.style.findUnique({ where: { id } });
  if (!style) notFound();

  return (
    <>
      <PageHeader title={style.name} subtitle={style.online ? "En ligne" : "Masqué"}>
        <CardLink href="/gestion/styles">Retour aux styles</CardLink>
      </PageHeader>
      <Card className="max-w-3xl">
        <StyleForm style={{ ...style, reference: supplierRef(style.reference) }} />
      </Card>
    </>
  );
}
