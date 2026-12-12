import type { CutId } from "./options";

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

/** Le smoking et le blazer reprennent le modèle droit tant qu'ils n'ont pas le leur ; le croisé, jamais. */
export function model3dFor(cut: CutId): Model3D | null {
  const own = MODELS_3D[cut];
  if (own) return own;
  return cut === "smoking" || cut === "blazer" ? (MODELS_3D.droit ?? null) : null;
}
