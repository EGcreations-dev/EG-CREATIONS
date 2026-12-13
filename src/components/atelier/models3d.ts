import type { Config, CutId } from "./options";

export type Part =
  | "veste"
  | "pantalon"
  | "gilet"
  | "chemise"
  | "cravate"
  | "noeud"
  | "souliers"
  | "boutons"
  | "doublure"
  | "corps"
  | "garder";

/**
 * Modèles 3D de l'atelier, un fichier .glb par coupe, déposé dans public/models/
 * et compressé avec `npm run modele:optimiser`.
 * Une coupe absente de cette liste garde l'aperçu dessiné (JacketPreview).
 *
 * Les pièces sont reconnues au nom de leur maillage ou de leur matériau (PART_PATTERNS dans
 * Suit3D.tsx). Quand le logiciel d'origine donne des noms sans rapport (Pattern_12, Fabric_3...),
 * `parts` les attribue à la main : nom de maillage ou de matériau, en minuscules, vers la pièce.
 */
export type Model3D = {
  /** Chemin servi, par exemple "/models/costume-droit.glb". */
  file: string;
  /**
   * Répétitions de la photo du tissu par unité d'UV. Avec `metres`, c'est le nombre de photos par mètre
   * de tissu (7 = une photo tous les 14 cm), le même réglage pour tous les modèles.
   * Sans `metres`, il dépend des UV d'origine : `npm run modele:inspecter` donne leur étendue.
   */
  repeat: number;
  /**
   * Le modèle porte des coordonnées de tissu en mètres (TEXCOORD_1), ajoutées par
   * scripts/preparer-costume.mjs et scripts/assembler-veste.mjs. La photo du tissu les utilise ;
   * le relief et les plis du modèle gardent leurs UV d'origine.
   */
  metres?: boolean;
  /**
   * La veste n'a pas de doublure modélisée (une seule épaisseur de drap) : sa face intérieure est peinte
   * dans la couleur de doublure choisie. Suppose des panneaux orientés vers l'extérieur.
   */
  liningInside?: boolean;
  /** Revers tel qu'il est modélisé : les autres formes (pointe, châle) sont obtenues en le déformant. */
  lapel?: "crante" | "pointe";
  /** Attribution manuelle des pièces, prioritaire sur la reconnaissance par le nom. */
  parts?: Record<string, Part>;
  /** Pièce donnée aux maillages que ni `parts` ni les noms ne permettent de reconnaître. */
  defaultPart?: Part;
  /** Auteurs à citer (licence CC BY 4.0) : nom affiché et page du modèle d'origine. */
  credits?: { author: string; href: string }[];
};

const STYLE3D = { author: "Style3D CG", href: "https://sketchfab.com/3d-models/man-black-business-suit-7a669a06fb954d459985ccaa98672177" };
const SOULIERS = { author: "sxnneh", href: "https://sketchfab.com/3d-models/black-suit-aa409a429ecf4766b1c0e8c83fc15771" };

/**
 * Fichiers produits par les scripts du dossier scripts/ à partir des modèles Sketchfab (CC BY 4.0) :
 * preparer-costume.mjs (découpe en vêtements), assembler-veste.mjs (veste croisée),
 * ajouter-souliers.mjs, puis `npm run modele:optimiser`.
 */
export const MODELS_3D: Partial<Record<CutId, Model3D>> = {
  droit: { file: "/models/costume-droit.glb", repeat: 7, metres: true, liningInside: true, lapel: "crante", credits: [STYLE3D, SOULIERS] },
  croise: {
    file: "/models/costume-croise.glb",
    repeat: 7,
    metres: true,
    lapel: "pointe",
    credits: [
      STYLE3D,
      { author: "SathwikBannu", href: "https://sketchfab.com/3d-models/double-breasted-formal-blazer-9e19a3739042402ca7c27b7384923c22" },
      SOULIERS,
    ],
  },
};

/**
 * Tailleur pantalon femme, veste droite : « Suit female » d'Azeem ali (CC BY 4.0). L'avatar d'origine est
 * retiré, les bras baissés (scripts/poser-modele.mjs), puis le vêtement découpé comme les autres.
 */
export const MODEL_FEMME: Model3D = {
  file: "/models/costume-femme.glb",
  repeat: 7,
  metres: true,
  liningInside: true,
  lapel: "crante",
  credits: [{ author: "Azeem ali", href: "https://sketchfab.com/3d-models/suit-female-74e08d438bb441d8a449d2b992860309" }],
};

/** Même tailleur, habillé de la veste croisée (scripts/assembler-veste.mjs, un peu plus ample à la poitrine). */
export const MODEL_FEMME_CROISE: Model3D = {
  file: "/models/costume-femme-croise.glb",
  repeat: 7,
  metres: true,
  lapel: "pointe",
  credits: [
    ...(MODEL_FEMME.credits ?? []),
    { author: "SathwikBannu", href: "https://sketchfab.com/3d-models/double-breasted-formal-blazer-9e19a3739042402ca7c27b7384923c22" },
  ],
};

/** Modèles de la même silhouette (les autres coupes) : les seuls que l'atelier charge d'avance. */
export function siblingModels(model: Model3D): Model3D[] {
  const family = model === MODEL_FEMME || model === MODEL_FEMME_CROISE ? [MODEL_FEMME, MODEL_FEMME_CROISE] : Object.values(MODELS_3D);
  return family.filter((m): m is Model3D => Boolean(m) && m!.file !== model.file);
}

/** Le smoking et le blazer reprennent le modèle droit tant qu'ils n'ont pas le leur ; le croisé, jamais. */
export function model3dFor(cut: CutId, sex: Config["sex"] = "homme"): Model3D | null {
  if (sex === "femme") return cut === "croise" ? MODEL_FEMME_CROISE : MODEL_FEMME;
  const own = MODELS_3D[cut];
  if (own) return own;
  return cut === "smoking" || cut === "blazer" ? (MODELS_3D.droit ?? null) : null;
}
