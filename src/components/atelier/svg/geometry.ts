import type { Config, CutId, LapelId } from "../options";

/** Toile jacket : 300 × 400. Ensemble complet : ourlet pantalon ≈ 752. */
export const JACKET_W = 300;
export const JACKET_H = 400;
export const CX = 150;

export const WAIST_Y = 300;
export const HIP_Y = 348;
export const CROTCH_Y = 408;
export const KNEE_Y = 548;
export const HEM_Y = 752;

/** Demi-largeurs jambe selon coupe pantalon. */
export const LEG: Record<Config["trouser"], { hip: number; knee: number; hem: number }> = {
  droit: { hip: 47, knee: 33, hem: 29 },
  fusele: { hip: 45, knee: 29, hem: 23 },
  large: { hip: 52, knee: 41, hem: 39 },
};

export type CutGeom = {
  /** Contour corps de veste (sans manches). */
  body: string;
  /** Manche gauche / droite. */
  sleeveL: string;
  sleeveR: string;
  /** Ouverture chemise (V). */
  opening: string;
  /** Ligne de boutonnage. */
  front: string;
  /** Boutons [x, y]. */
  buttons: [number, number][];
  /** Début / fin du V (pour col et gilet). */
  top: number;
  end: number;
  /** Poches : plaquées (blazer) ou passepoil. */
  pockets: "jet" | "patch" | "none";
  /** Emmanchure plus souple (blazer). */
  soft: boolean;
};

/** Géométries distinctes par coupe — pas une seule veste + boutons. */
export const CUTS: Record<CutId, CutGeom> = {
  droit: {
    top: 8,
    end: 188,
    soft: false,
    pockets: "jet",
    body: [
      "M76 52",
      "C90 26 120 16 150 16",
      "C180 16 210 26 224 52",
      "C238 88 240 145 236 205",
      "C232 270 224 335 218 390",
      "Q190 404 150 406",
      "Q110 404 82 390",
      "C76 335 68 270 64 205",
      "C60 145 62 88 76 52Z",
    ].join(" "),
    sleeveL: "M76 52 C58 66 44 108 40 165 C36 230 42 295 54 348 L82 350 C72 295 68 230 72 165 C74 112 78 78 90 56Z",
    sleeveR: "M224 52 C242 66 256 108 260 165 C264 230 258 295 246 348 L218 350 C228 295 232 230 228 165 C226 112 222 78 210 56Z",
    opening: "M116 10 Q150 22 184 10 Q176 95 150 188 Q124 95 116 10Z",
    front: "M150 188 Q148 260 149 355",
    buttons: [
      [150, 218],
      [150, 262],
    ],
  },
  croise: {
    top: 12,
    end: 162,
    soft: false,
    pockets: "jet",
    body: [
      "M74 50",
      "C86 26 120 16 150 16",
      "C180 16 214 26 226 50",
      "C242 82 246 140 242 200",
      "C238 265 232 330 226 388",
      "Q198 400 150 402",
      "Q102 400 74 388",
      "C68 330 62 265 58 200",
      "C54 140 58 82 74 50Z",
    ].join(" "),
    sleeveL: "M74 50 C56 62 44 100 38 155 C34 220 36 290 46 340 L76 344 C70 290 68 220 72 155 C74 105 76 72 86 54Z",
    sleeveR: "M226 50 C244 62 256 100 262 155 C266 220 264 290 254 340 L224 344 C230 290 232 220 228 155 C226 105 224 72 214 54Z",
    opening: "M118 12 Q150 24 182 12 Q174 88 122 162 Q128 90 118 12Z",
    front: "M122 162 Q116 250 120 360",
    buttons: [
      [98, 148],
      [198, 148],
      [108, 198],
      [188, 198],
      [112, 250],
      [184, 250],
    ],
  },
  smoking: {
    top: 6,
    end: 200,
    soft: false,
    pockets: "none",
    body: [
      "M80 46",
      "C90 24 120 14 150 14",
      "C180 14 210 24 220 46",
      "C234 76 236 128 232 188",
      "C228 250 224 318 220 386",
      "Q198 396 150 398",
      "Q102 396 80 386",
      "C76 318 72 250 68 188",
      "C64 128 66 76 80 46Z",
    ].join(" "),
    sleeveL: "M80 46 C64 56 50 92 44 148 C40 208 42 278 50 336 L78 340 C74 278 72 208 76 148 C78 98 80 68 88 50Z",
    sleeveR: "M220 46 C236 56 250 92 256 148 C260 208 258 278 250 336 L222 340 C226 278 228 208 224 148 C222 98 220 68 212 50Z",
    opening: "M118 8 Q150 20 182 8 Q174 100 150 200 Q126 100 118 8Z",
    front: "M150 200 Q148 270 149 350",
    buttons: [[150, 228]],
  },
  blazer: {
    top: 10,
    end: 186,
    soft: true,
    pockets: "patch",
    body: [
      "M82 52",
      "C92 32 120 20 150 20",
      "C180 20 208 32 218 52",
      "C230 84 232 136 228 196",
      "C224 255 220 320 216 382",
      "Q196 394 150 396",
      "Q104 394 84 382",
      "C80 320 76 255 72 196",
      "C68 136 70 84 82 52Z",
    ].join(" "),
    sleeveL: "M82 52 C68 64 54 100 48 152 C44 212 48 280 56 334 L82 338 C76 280 72 212 76 152 C78 104 80 74 90 56Z",
    sleeveR: "M218 52 C232 64 246 100 252 152 C256 212 252 280 244 334 L218 338 C224 280 228 212 224 152 C222 104 220 74 210 56Z",
    opening: "M118 12 Q150 24 182 12 Q174 96 150 186 Q126 96 118 12Z",
    front: "M150 186 Q148 255 149 335",
    buttons: [
      [150, 216],
      [150, 258],
    ],
  },
};

/**
 * Revers intégré à la gorge : ancré au col (top) et à la ligne de pli (end).
 * `width` = demi-largeur visuelle (19–42), dérivée des cm du style.
 */
export function lapelPath(kind: LapelId, side: -1 | 1, width: number, cut: CutId): string {
  const g = CUTS[cut];
  const top = g.top;
  const end = g.end;
  const x = (n: number) => CX + side * n;
  const foldX = cut === "croise" ? CX + side * -28 : CX;
  const foldY = cut === "croise" ? end + 4 : end + 2;
  const point = `${foldX} ${foldY}`;

  if (kind === "chale") {
    return [
      `M${x(34)} ${top}`,
      `Q${x(58 + width * 0.55)} ${top + 28} ${x(36 + width * 0.7)} ${top + 72}`,
      `Q${x(22 + width * 0.2)} ${top + 130} ${point}`,
      `Q${x(20)} ${top + 100} ${x(34)} ${top}Z`,
    ].join(" ");
  }

  if (kind === "pointe") {
    return [
      `M${x(34)} ${top}`,
      `Q${x(40)} ${top - 4} ${x(44 + width * 0.35)} ${top + 10}`,
      `L${x(48 + width * 0.55)} ${top + 22}`,
      `L${x(36 + width * 0.25)} ${top + 38}`,
      `Q${x(24 + width * 0.15)} ${top + 110} ${point}`,
      `Q${x(22)} ${top + 95} ${x(34)} ${top}Z`,
    ].join(" ");
  }

  // cranté
  return [
    `M${x(34)} ${top}`,
    `Q${x(40)} ${top - 2} ${x(42 + width * 0.3)} ${top + 14}`,
    `L${x(40 + width * 0.22)} ${top + 28}`,
    `L${x(46 + width * 0.45)} ${top + 42}`,
    `Q${x(26 + width * 0.2)} ${top + 115} ${point}`,
    `Q${x(22)} ${top + 98} ${x(34)} ${top}Z`,
  ].join(" ");
}

export function legAxis(side: -1 | 1, knee: number) {
  return CX + side * (knee + 4);
}

/** Jambe : n > 0 = extérieur. */
export function legPath(side: -1 | 1, leg: (typeof LEG)[Config["trouser"]]) {
  const c = legAxis(side, leg.knee);
  const x = (n: number) => c + side * n;
  return [
    `M${CX + side * 84} ${WAIST_Y}`,
    `C${CX + side * 82} ${WAIST_Y + 34} ${x(leg.hip)} ${HIP_Y} ${x(leg.hip - 2)} ${HIP_Y + 6}`,
    `C${x(leg.knee + 2)} ${HIP_Y + 68} ${x(leg.knee + 1)} ${KNEE_Y - 58} ${x(leg.knee)} ${KNEE_Y}`,
    `L${x(leg.hem)} ${HEM_Y}`,
    `Q${c} ${HEM_Y + 4} ${x(-leg.hem)} ${HEM_Y}`,
    `L${x(-leg.knee)} ${KNEE_Y}`,
    `C${x(-leg.knee - 1)} ${KNEE_Y - 48} ${CX + side * 6} ${CROTCH_Y + 20} ${CX} ${CROTCH_Y}`,
    `L${CX} ${WAIST_Y}Z`,
  ].join(" ");
}

export function shoePaths(side: -1 | 1, knee: number, hem: number) {
  const c = legAxis(side, knee) + side * 2;
  const toe = c + side * (hem + 12);
  const heel = c - side * (hem - 1);
  const soleY = HEM_Y + 22;
  const upper = [
    `M${heel} ${HEM_Y - 3}`,
    `Q${heel - side * 3} ${HEM_Y + 11} ${heel - side * 1} ${soleY - 1}`,
    `L${toe - side * 5} ${soleY}`,
    `Q${toe + side * 7} ${soleY - 1} ${toe + side * 1} ${HEM_Y + 9}`,
    `Q${toe - side * 3} ${HEM_Y} ${c + side * 5} ${HEM_Y - 7}`,
    `Q${c} ${HEM_Y - 12} ${heel} ${HEM_Y - 3}Z`,
  ].join(" ");
  const sole = [
    `M${heel - side * 1} ${soleY - 2}`,
    `L${toe - side * 4} ${soleY + 1}`,
    `Q${toe + side * 4} ${soleY + 3} ${toe - side * 1} ${soleY + 5}`,
    `L${heel - side * 2} ${soleY + 4}`,
    `Q${heel - side * 5} ${soleY + 1} ${heel - side * 1} ${soleY - 2}Z`,
  ].join(" ");
  const vamp = `M${c - side * 7} ${HEM_Y + 2} Q${c + side * 2} ${HEM_Y - 3} ${c + side * 13} ${HEM_Y + 6}`;
  return { c, upper, sole, vamp, laceY: [HEM_Y - 1, HEM_Y + 5, HEM_Y + 11] as const, toe, heel };
}
