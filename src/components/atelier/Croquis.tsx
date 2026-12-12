import type { CutId, LapelId } from "./options";

/**
 * Croquis de tailleur au trait, pour les vignettes de choix (coupe, revers).
 * Le côté gauche est dessiné, le droit en est le miroir.
 */
export function Croquis({
  cut,
  lapel,
  lapelWidth = 9,
  className,
}: {
  cut: CutId;
  lapel?: LapelId;
  /** Largeur du revers en cm : élargit la pointe du revers. */
  lapelWidth?: number;
  className?: string;
}) {
  const shape: LapelId = lapel ?? (cut === "smoking" ? "chale" : cut === "croise" ? "pointe" : "crante");
  const db = cut === "croise";
  const breakY = db ? 66 : 60;
  const breakX = db ? 58 : 50;
  const w = Math.max(-4, Math.min(6, (lapelWidth - 9) * 1.6));
  const satin = cut === "smoking";

  // Revers gauche : bord extérieur, du col jusqu'au point de cassure.
  const lapelPath =
    shape === "chale"
      ? `M39 10 C${30 - w} 18 ${28 - w} 32 ${32 - w} 42 C36 52 44 58 ${breakX} ${breakY} L${breakX - 2} ${breakY} L40 12 Z`
      : shape === "pointe"
        ? `M39 10 L32 14 L31 22 L35 24.5 L${22 - w} 19 C${25 - w} 38 38 54 ${breakX} ${breakY} L40 12 Z`
        : `M39 10 L32 14 L31 23 L35 25.5 L33.5 27.5 L${27 - w} 26.5 C${29 - w} 42 40 54 ${breakX} ${breakY} L40 12 Z`;

  const half = (
    <>
      {/* Manche */}
      <path d="M17 17 C10 20 8 34 7 98 L15 99.5 L16.5 58" />
      {/* Épaule, emmanchure et côté */}
      <path d="M39 10 L17 17 C14 40 14 70 15 112" />
      {/* Poches */}
      {cut === "blazer" ? (
        <path d="M20 84 h16 v15 h-16 Z M70 44 h8 v8 h-8 Z" />
      ) : (
        <path d="M20 88 L36 88.5 M20 88 v4 h16 v-3.5 M68 44 L78 43.5" />
      )}
    </>
  );

  return (
    <svg viewBox="0 0 100 120" fill="none" stroke="currentColor" strokeWidth={1.1} strokeLinejoin="round" strokeLinecap="round" className={className} aria-hidden>
      {/* Chemise et cravate ou nœud */}
      <path d="M40 11 L50 26 L60 11" strokeWidth={0.8} />
      {cut === "smoking" ? (
        <path d="M44 27 L50 30 L56 27 L56 33 L50 30 L44 33 Z" fill="currentColor" />
      ) : (
        <path d="M48.5 27 L51.5 27 L53 52 L50 56 L47 52 Z" fill="currentColor" fillOpacity={0.15} />
      )}
      {half}
      <g transform="translate(100 0) scale(-1 1)">{half}</g>
      {/* Revers */}
      <path d={lapelPath} fill={satin ? "currentColor" : "var(--color-paper, #fbfaf7)"} fillOpacity={satin ? 0.85 : 1} />
      <g transform="translate(100 0) scale(-1 1)">
        <path d={lapelPath.replaceAll(`${breakX} ${breakY}`, `${100 - breakX} ${breakY}`)} fill={satin ? "currentColor" : "var(--color-paper, #fbfaf7)"} fillOpacity={satin ? 0.85 : 1} />
      </g>
      {/* Bord du devant et bas */}
      {db ? (
        <path d={`M${breakX} ${breakY} L${breakX} 112 L15 112 M85 112 L${breakX} 112`} />
      ) : (
        <path d={`M${breakX} ${breakY} L50 104 Q49.5 111 44 112.5 L15 112 M85 112 L56 112.5 Q50.5 111 50 104`} />
      )}
      {/* Boutons */}
      {(db
        ? [
            [42, 72],
            [58, 72],
            [42, 84],
            [58, 84],
            [42, 96],
            [58, 96],
          ]
        : cut === "smoking"
          ? [[50, 70]]
          : [
              [50, 70],
              [50, 84],
            ]
      ).map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={1.6} fill="currentColor" stroke="none" />
      ))}
    </svg>
  );
}
