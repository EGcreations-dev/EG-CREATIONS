// Créations de l'atelier telles qu'affichées sur le site anglais. En base, le résumé et le titre par
// défaut sont en français (le tailleur les lit) : en anglais, on les recalcule depuis la composition.
// Lecture seule ; aucune référence fournisseur n'est lue ni renvoyée.
import { db } from "@/lib/db";
import type { Lang } from "@/lib/i18n";
import { configSchema, defaultTitle, summarize, type AtelierStyle, type Config } from "@/components/atelier/options";

type Stored = { title: string; summary: string; config: string };

function parse(json: string): Config | null {
  try {
    return configSchema.safeParse(JSON.parse(json)).data ?? null;
  } catch {
    return null;
  }
}

/**
 * Titre et résumé dans la langue du client. En français : les valeurs enregistrées, telles quelles.
 * En anglais : le résumé est recalculé ; le titre aussi s'il est encore le titre proposé par défaut,
 * sinon on garde celui que le client a choisi. Les noms de tissus, de styles et de boutons restent
 * ceux de la base. En cas de doute (tissu retiré, composition illisible), la valeur enregistrée reste.
 */
export async function localizedCreations<T extends Stored>(creations: T[], lang: Lang): Promise<T[]> {
  if (lang === "fr" || creations.length === 0) return creations;
  try {
    const configs = creations.map((c) => parse(c.config));
    const valid = configs.filter((c): c is Config => c !== null);
    const fabricKeys = [...new Set(valid.flatMap((c) => [c.fabricId, c.trouserFabricId, c.shirtFabric]).filter((k): k is string => Boolean(k)))];
    const styleIds = [...new Set(valid.flatMap((c) => [c.lapelStyle, c.vest]).filter((k): k is string => Boolean(k)))];
    const buttonSlugs = [...new Set(valid.flatMap((c) => [c.button, c.shirtButton]).filter((k): k is string => Boolean(k)))];

    const [fabrics, styles, buttons] = await Promise.all([
      fabricKeys.length
        ? db.fabric.findMany({
            where: { OR: [{ slug: { in: fabricKeys } }, { id: { in: fabricKeys } }] },
            select: { id: true, slug: true, name: true },
          })
        : [],
      styleIds.length
        ? db.style.findMany({
            where: { id: { in: styleIds } },
            select: { id: true, category: true, name: true, description: true, widthCm: true, shape: true, compatible: true },
          })
        : [],
      buttonSlugs.length ? db.button.findMany({ where: { slug: { in: buttonSlugs } }, select: { slug: true, name: true } }) : [],
    ]);

    const fabricOf = (key: string | null | undefined) =>
      key ? (fabrics.find((f) => f.slug === key) ?? fabrics.find((f) => f.id === key) ?? null) : null;
    const styleOf = (id: string | null | undefined, category: string): AtelierStyle | null => {
      const s = styles.find((x) => x.id === id && x.category === category);
      return s ? { ...s, compatible: s.compatible.split(",").filter(Boolean) } : null;
    };
    const buttonOf = (slug: string | null | undefined) => (slug ? (buttons.find((b) => b.slug === slug) ?? null) : null);

    return creations.map((creation, i) => {
      const config = configs[i];
      const fabric = config && fabricOf(config.fabricId);
      if (!config || !fabric) return creation;
      const trouserFabric = config.trouserFabricId && config.trouserFabricId !== config.fabricId ? fabricOf(config.trouserFabricId) : null;
      const summary = summarize(
        config,
        fabric,
        {
          lapel: styleOf(config.lapelStyle, "revers"),
          vest: styleOf(config.vest, "gilet"),
          trouserFabric,
          shirtFabric: fabricOf(config.shirtFabric),
          button: buttonOf(config.button),
          shirtButton: buttonOf(config.shirtButton),
        },
        "en",
      );
      const title = creation.title === defaultTitle(config, fabric) ? defaultTitle(config, fabric, "en") : creation.title;
      return { ...creation, title, summary };
    });
  } catch (error) {
    console.error("Créations : traduction impossible, valeurs enregistrées affichées :", error);
    return creations;
  }
}
