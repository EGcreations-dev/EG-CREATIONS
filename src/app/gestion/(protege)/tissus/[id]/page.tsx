import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FabricForm } from "@/components/gestion/FabricForm";
import { Card, CardLink, PageHeader } from "@/components/gestion/ui";
import { requireAdmin, supplierRef } from "@/lib/auth0";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Modifier un tissu" };

export default async function EditFabricPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [fabric, books] = await Promise.all([
    db.fabric.findUnique({ where: { id } }),
    db.book.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  if (!fabric) notFound();

  return (
    <>
      <PageHeader title={fabric.name} subtitle={fabric.online ? "En ligne" : "Masqué"}>
        <CardLink href="/gestion/tissus">Retour au catalogue</CardLink>
      </PageHeader>
      <Card className="max-w-3xl">
        <FabricForm fabric={{ ...fabric, reference: supplierRef(fabric.reference) }} books={books.map((b) => ({ value: b.id, label: `${b.name}, ${b.gamme}` }))} />
      </Card>
    </>
  );
}
