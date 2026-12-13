import type { Metadata } from "next";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { Questionnaire } from "@/components/conseil/Questionnaire";
import { db } from "@/lib/db";
import { alternates, type Lang } from "@/lib/i18n";

const META = {
  fr: {
    title: "Questionnaire conseil : trouvez votre costume",
    description:
      "Une vingtaine de questions qui s'adaptent à vos réponses : l'occasion, votre quotidien, vos goûts. Vous repartez avec une proposition de coupe, de tissus et de finitions, visible en 3D et à affiner avec le tailleur.",
  },
  en: {
    title: "Style questionnaire: find your suit",
    description:
      "Around twenty questions that adapt to your answers: the occasion, your daily life, your taste. You come away with a suggested cut, cloths and finishes, shown in 3D and to refine with the tailor.",
  },
} as const;

export function conseilMetadata(lang: Lang): Metadata {
  return { ...META[lang], alternates: alternates(lang, "/conseil") };
}

export async function ConseilPage({ lang }: { lang: Lang }) {
  const rows = await db.fabric.findMany({
    where: { online: true, usage: "costume" },
    orderBy: { sortOrder: "asc" },
    select: { id: true, slug: true, name: true, color: true, pattern: true, image: true, family: true, gamme: true, formal: true, light: true, bold: true },
  });
  // Le lien vers l'atelier porte l'identifiant public du tissu (slug), jamais l'identifiant interne.
  const fabrics = rows.map(({ slug, id, ...f }) => ({ ...f, id: slug ?? id }));

  return (
    <>
      <Header lang={lang} />
      <main className="bg-ink text-white">
        <h1 className="sr-only">{META[lang].title}</h1>
        <div className="mx-auto max-w-[1200px] px-6 py-12 lg:py-20">
          <Questionnaire fabrics={fabrics} lang={lang} />
        </div>
      </main>
      <Footer lang={lang} />
    </>
  );
}
