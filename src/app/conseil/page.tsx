import type { Metadata } from "next";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { Questionnaire } from "@/components/conseil/Questionnaire";
import { db } from "@/lib/db";

export const metadata: Metadata = {
  title: "Questionnaire conseil : trouvez votre costume",
  description:
    "Vingt questions sur l'occasion, votre activité et vos goûts. Vous repartez avec une proposition de coupe, de tissus et de finitions, à affiner avec le tailleur.",
};

export default async function ConseilPage() {
  const rows = await db.fabric.findMany({
    where: { online: true, usage: "costume" },
    orderBy: { sortOrder: "asc" },
    select: { id: true, slug: true, name: true, color: true, pattern: true, image: true, family: true, gamme: true, formal: true, light: true, bold: true },
  });
  // Le lien vers l'atelier porte l'identifiant public du tissu (slug), jamais l'identifiant interne.
  const fabrics = rows.map(({ slug, id, ...f }) => ({ ...f, id: slug ?? id }));

  return (
    <>
      <Header />
      <main className="bg-ink text-white">
        <h1 className="sr-only">Questionnaire conseil : trouvez votre costume</h1>
        <div className="mx-auto max-w-[1200px] px-6 py-12 lg:py-20">
          <Questionnaire fabrics={fabrics} />
        </div>
      </main>
      <Footer />
    </>
  );
}
