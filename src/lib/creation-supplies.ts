// Fournitures d'une création de l'atelier : tissus et boutons retrouvés d'après sa configuration.
// Réservé à l'outil de gestion : les objets renvoyés portent la référence fournisseur.
import { db } from "@/lib/db";

/**
 * Champs de la configuration (JSON du modèle Creation) qui désignent une fourniture. Les tissus y figurent
 * par leur identifiant public (slug) ; les créations plus anciennes, par l'identifiant interne du tissu.
 * Les boutons, par leur identifiant public.
 */
export type CreationSupplyKeys = {
  fabricId: string | null;
  trouserFabricId: string | null;
  shirtFabric: string | null;
  button: string | null;
  shirtButton: string | null;
};

/** Lecture tolérante : un champ absent, mal formé ou d'un autre type vaut null. */
export function supplyKeys(config: string): CreationSupplyKeys {
  let raw: Record<string, unknown> = {};
  try {
    const parsed: unknown = JSON.parse(config);
    if (parsed && typeof parsed === "object") raw = parsed as Record<string, unknown>;
  } catch {
    // configuration illisible : aucune fourniture
  }
  const text = (key: string) => {
    const value = raw[key];
    return typeof value === "string" && value.length > 0 && value.length <= 64 ? value : null;
  };
  return {
    fabricId: text("fabricId"),
    trouserFabricId: text("trouserFabricId"),
    shirtFabric: text("shirtFabric"),
    button: text("button"),
    shirtButton: text("shirtButton"),
  };
}

const fabricSelect = { id: true, slug: true, name: true, reference: true, color: true, pattern: true, image: true } as const;
const buttonSelect = { id: true, slug: true, name: true, reference: true } as const;

export type SupplyFabric = { id: string; slug: string | null; name: string; reference: string | null; color: string; pattern: string; image: string | null };
export type SupplyButton = { id: string; slug: string; name: string; reference: string };

export type CreationSupplies = {
  suitFabric: SupplyFabric | null;
  /** Tissu du pantalon s'il diffère de celui de la veste. */
  trouserFabric: SupplyFabric | null;
  shirtFabric: SupplyFabric | null;
  button: SupplyButton | null;
  shirtButton: SupplyButton | null;
};

/** Résout en une seule passe les fournitures de plusieurs créations, dans l'ordre des configurations données. */
export async function creationSupplies(configs: string[]): Promise<CreationSupplies[]> {
  const keys = configs.map(supplyKeys);
  const fabricKeys = [...new Set(keys.flatMap((k) => [k.fabricId, k.trouserFabricId, k.shirtFabric]).filter((k): k is string => k !== null))];
  const buttonKeys = [...new Set(keys.flatMap((k) => [k.button, k.shirtButton]).filter((k): k is string => k !== null))];
  const [fabrics, buttons] = await Promise.all([
    fabricKeys.length
      ? db.fabric.findMany({ where: { OR: [{ slug: { in: fabricKeys } }, { id: { in: fabricKeys } }] }, select: fabricSelect })
      : [],
    buttonKeys.length ? db.button.findMany({ where: { slug: { in: buttonKeys } }, select: buttonSelect }) : [],
  ]);
  const fabric = (key: string | null) => (key ? (fabrics.find((f) => f.slug === key) ?? fabrics.find((f) => f.id === key) ?? null) : null);
  const button = (key: string | null) => (key ? (buttons.find((b) => b.slug === key) ?? null) : null);
  return keys.map((k) => {
    const suitFabric = fabric(k.fabricId);
    const trouserFabric = fabric(k.trouserFabricId);
    return {
      suitFabric,
      trouserFabric: trouserFabric && trouserFabric.id !== suitFabric?.id ? trouserFabric : null,
      shirtFabric: fabric(k.shirtFabric),
      button: button(k.button),
      shirtButton: button(k.shirtButton),
    };
  });
}

/** Lignes « libellé, référence, nom » d'un récapitulatif, sans les fournitures absentes. */
export function supplyLines(s: {
  suitFabric?: { name: string; reference: string | null } | null;
  trouserFabric?: { name: string; reference: string | null } | null;
  shirtFabric?: { name: string; reference: string | null } | null;
  button?: { name: string; reference: string } | null;
  shirtButton?: { name: string; reference: string } | null;
}): { label: string; reference: string | null; name: string }[] {
  const lines: [string, { name: string; reference: string | null } | null | undefined][] = [
    ["Tissu du costume", s.suitFabric],
    ["Tissu du pantalon", s.trouserFabric],
    ["Tissu de la chemise", s.shirtFabric],
    ["Boutons du costume", s.button],
    ["Boutons de la chemise", s.shirtButton],
  ];
  return lines
    .filter((line): line is [string, { name: string; reference: string | null }] => Boolean(line[1]))
    .map(([label, item]) => ({ label, reference: item.reference, name: item.name }));
}
