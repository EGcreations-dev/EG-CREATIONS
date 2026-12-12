"use client";

import { useId, type CSSProperties } from "react";
import { patternKind } from "@/lib/constants";
import {
  BUTTONS,
  LININGS,
  SHIRTS,
  SHOES,
  TIES,
  hasSatin,
  type AtelierButton,
  type AtelierFabric,
  type AtelierStyle,
  type Config,
  type LapelId,
} from "./options";
import {
  CUTS,
  CX,
  CROTCH_Y,
  HEM_Y,
  HIP_Y,
  KNEE_Y,
  LEG,
  WAIST_Y,
  lapelPath,
  legAxis,
  legPath,
  shoePaths,
} from "./svg/geometry";

/** Mélange deux couleurs hex (t = 0 : a, t = 1 : b). */
function mix(a: string, b: string, t: number): string {
  const ca = a.slice(1).match(/../g)!.map((h) => parseInt(h, 16));
  const cb = b.slice(1).match(/../g)!.map((h) => parseInt(h, 16));
  return `#${ca.map((v, i) => Math.round(v + (cb[i] - v) * t).toString(16).padStart(2, "0")).join("")}`;
}

/** Motif tissu : photo en pavage miroir, sinon trait dessiné. `rotate` pour manches / revers. */
function Cloth({
  id,
  fabric,
  rotate = 0,
  scale = 1,
}: {
  id: string;
  fabric: AtelierFabric;
  rotate?: number;
  scale?: number;
}) {
  const kind = patternKind(fabric.pattern);
  const w = (fabric.image ? 56 : 12) * scale;
  const h = w;
  return (
    <pattern
      id={id}
      width={fabric.image ? w * 2 : w}
      height={fabric.image ? h * 2 : h}
      patternUnits="userSpaceOnUse"
      patternTransform={rotate ? `rotate(${rotate} ${CX} 200)` : undefined}
    >
      <rect width="100%" height="100%" fill={fabric.color} />
      {fabric.image ? (
        <g>
          <image id={`${id}-s`} href={fabric.image} width={w} height={h} preserveAspectRatio="xMidYMid slice" />
          <use href={`#${id}-s`} transform={`translate(${w * 2} 0) scale(-1 1)`} />
          <use href={`#${id}-s`} transform={`translate(0 ${h * 2}) scale(1 -1)`} />
          <use href={`#${id}-s`} transform={`translate(${w * 2} ${h * 2}) scale(-1 -1)`} />
        </g>
      ) : kind === "brocart" ? (
        <circle cx={w / 2} cy={h / 2} r={w * 0.14} fill="#c2a36b" opacity=".5" />
      ) : (
        <path
          d={kind === "raye" ? `M${w * 0.15} 0v${h}` : kind === "carreaux" ? `M${w * 0.15} 0v${h}M0 ${h * 0.15}h${w}` : ""}
          stroke="white"
          opacity=".28"
          strokeWidth={Math.max(0.8, w * 0.06)}
        />
      )}
    </pattern>
  );
}

/** Pastille d'un bouton de la collection : la photo détourée remplit le cercle qui la porte. */
function ButtonFace({ id, button }: { id: string; button: AtelierButton }) {
  return (
    <pattern id={id} patternContentUnits="objectBoundingBox" width="1" height="1">
      <rect width="1" height="1" fill={button.color} />
      {button.image && <image href={button.image} width="1" height="1" preserveAspectRatio="xMidYMid slice" />}
    </pattern>
  );
}

/** Bas de manche : les deux points du segment droit qui ferme le tracé (« x1 y1 Lx2 y2 »). */
function sleeveHem(d: string): [number, number, number, number] | null {
  const m = d.match(/(\d+(?:\.\d+)?) (\d+(?:\.\d+)?) L(\d+(?:\.\d+)?) (\d+(?:\.\d+)?)/);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])] : null;
}

/**
 * Aperçu SVG multicouche (brief DA) : silhouette anatomique, revers intégrés,
 * motifs par pièce, volume par dégradés. Mode `full` = pantalon + souliers.
 */
export function JacketPreview({
  config,
  fabric,
  trouserFabric,
  full = false,
  lapel,
  vest,
  shirtFabric = null,
  button: chosenButton = null,
  shirtButton = null,
  className,
  style,
  detail = false,
  decorative = false,
}: {
  config: Config;
  fabric: AtelierFabric;
  trouserFabric?: AtelierFabric | null;
  full?: boolean;
  lapel: AtelierStyle | null;
  vest: AtelierStyle | null;
  /** Tissu de chemise, boutons de veste et de chemise choisis dans la collection. */
  shirtFabric?: AtelierFabric | null;
  button?: AtelierButton | null;
  shirtButton?: AtelierButton | null;
  className?: string;
  style?: CSSProperties;
  detail?: boolean;
  decorative?: boolean;
}) {
  const prefix = useId().replace(/[^a-z0-9]/gi, "");
  const id = (name: string) => `${prefix}-${name}`;
  const paint = (name: string) => `url(#${id(name)})`;

  const cut = config.cut;
  const geom = CUTS[cut];
  const lining = LININGS[config.lining].color;
  const tie = TIES[config.tie].color;
  // Un tissu de chemise de la collection remplace la couleur unie de base.
  const shirt: { label: string; color: string; stripe?: string | null } = shirtFabric
    ? { label: shirtFabric.name, color: shirtFabric.color }
    : SHIRTS[config.shirt];
  const shirtTexture = Boolean(shirtFabric?.image);
  const button = chosenButton ? paint("btnFace") : (BUTTONS[config.btn].color ?? fabric.color);
  const shirtBtn = shirtButton ? paint("shirtBtnFace") : mix(shirt.color, "#ffffff", 0.5);
  const satin = hasSatin(config);
  const lapelKind = (lapel?.shape ?? config.lapel) as LapelId;
  const width = Math.min(
    42,
    Math.max(19, (lapel?.widthCm ?? (lapel?.name.toLowerCase().includes("large") ? 11 : 8.9)) * 3.2),
  );
  const widthScale = [0.94, 1, 1.07][config.build] * (config.sex === "femme" ? 0.92 : 1);
  const { top, end, opening } = geom;

  const [vestClose, vestNeck, vestCount] = (vest?.shape ?? "").split("-");
  const vestRows = Math.min(5, Math.max(1, (Number(vestCount) || 3) / (vestClose === "croise" ? 2 : 1)));

  const leg = LEG[config.trouser];
  const cutName = cut === "croise" ? "croisée" : cut;
  const pants = trouserFabric ?? fabric;
  const shoeColor = SHOES[config.shoes].color;
  const stroke = "#252A2D";

  return (
    <svg
      role={decorative ? undefined : "img"}
      aria-hidden={decorative || undefined}
      aria-label={
        decorative
          ? undefined
          : full
            ? `Aperçu de l'ensemble : veste ${cutName} en ${fabric.name}, pantalon en ${pants.name}, chemise ${shirt.label.toLowerCase()}`
            : `Aperçu de la veste en ${fabric.name}, coupe ${cutName}`
      }
      viewBox={detail ? "100 -8 100 120" : full ? `-28 -20 356 ${HEM_Y + 64}` : "-14 -18 328 430"}
      className={className}
      style={style}
    >
      <defs>
        <clipPath id={id("opening")}>
          <path d={opening} />
        </clipPath>
        <clipPath id={id("torso")}>
          <path d={geom.body} />
        </clipPath>
        <clipPath id={id("sl")}>
          <path d={geom.sleeveL} />
        </clipPath>
        <clipPath id={id("sr")}>
          <path d={geom.sleeveR} />
        </clipPath>
        <Cloth id={id("cloth")} fabric={fabric} />
        <Cloth id={id("sleeveL")} fabric={fabric} rotate={-8} scale={0.92} />
        <Cloth id={id("sleeveR")} fabric={fabric} rotate={8} scale={0.92} />
        <Cloth id={id("lapelCloth")} fabric={fabric} rotate={cut === "croise" ? -4 : 0} scale={0.85} />
        {full && pants !== fabric && <Cloth id={id("tcloth")} fabric={pants} />}
        {full && (
          <>
            <clipPath id={id("legs")}>
              <path d={legPath(-1, leg)} />
              <path d={legPath(1, leg)} />
            </clipPath>
            <linearGradient id={id("leg")} x1="0" y1="0" x2="1" y2="0">
              <stop stopColor="#000" stopOpacity=".48" />
              <stop offset=".22" stopColor="#000" stopOpacity=".12" />
              <stop offset=".42" stopColor="#fff" stopOpacity=".13" />
              <stop offset=".58" stopColor="#fff" stopOpacity=".05" />
              <stop offset=".78" stopColor="#000" stopOpacity=".1" />
              <stop offset="1" stopColor="#000" stopOpacity=".46" />
            </linearGradient>
            <linearGradient id={id("thigh")} x2="0" y2="1">
              <stop stopColor="#000" stopOpacity=".16" />
              <stop offset=".55" stopColor="#000" stopOpacity="0" />
              <stop offset="1" stopColor="#000" stopOpacity=".08" />
            </linearGradient>
            <linearGradient id={id("under")} x2="0" y2="1">
              <stop stopColor="#000" stopOpacity=".38" />
              <stop offset=".55" stopColor="#000" stopOpacity=".1" />
              <stop offset="1" stopColor="#000" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={id("shoe")} x2="0" y2="1">
              <stop stopColor={mix(shoeColor, "#ffffff", 0.2)} />
              <stop offset=".45" stopColor={shoeColor} />
              <stop offset="1" stopColor={mix(shoeColor, "#000000", 0.35)} />
            </linearGradient>
            <linearGradient id={id("sole")} x2="0" y2="1">
              <stop stopColor={mix(shoeColor, "#000000", 0.4)} />
              <stop offset="1" stopColor="#090807" />
            </linearGradient>
            <filter id={id("soft")} x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur stdDeviation="2.4" />
            </filter>
            <radialGradient id={id("floor")} cx=".5" cy=".4" r=".55">
              <stop stopColor="#17212B" stopOpacity=".32" />
              <stop offset="1" stopColor="#17212B" stopOpacity="0" />
            </radialGradient>
          </>
        )}
        {shirt.stripe && (
          <pattern id={id("stripe")} width="3.6" height="4" patternUnits="userSpaceOnUse">
            <rect width=".9" height="4" fill={shirt.stripe} />
          </pattern>
        )}
        <linearGradient id={id("silk")} x2=".9" y2=".25">
          <stop stopColor="#0a0c10" />
          <stop offset=".4" stopColor="#3a3d46" />
          <stop offset=".55" stopColor="#1c1e24" />
          <stop offset="1" stopColor="#08090d" />
        </linearGradient>
        <linearGradient id={id("roll")}>
          <stop stopColor="#000" stopOpacity=".3" />
          <stop offset=".3" stopColor="#fff" stopOpacity=".12" />
          <stop offset=".65" stopColor="#fff" stopOpacity=".03" />
          <stop offset="1" stopColor="#000" stopOpacity=".28" />
        </linearGradient>
        <linearGradient id={id("torsoVol")} x1="0" y1="0" x2="1" y2="0">
          <stop stopColor="#000" stopOpacity=".34" />
          <stop offset=".2" stopColor="#000" stopOpacity=".08" />
          <stop offset=".4" stopColor="#fff" stopOpacity=".1" />
          <stop offset=".62" stopColor="#fff" stopOpacity=".04" />
          <stop offset=".82" stopColor="#000" stopOpacity=".1" />
          <stop offset="1" stopColor="#000" stopOpacity=".36" />
        </linearGradient>
        <linearGradient id={id("sleeveVol")} x1="0" y1="0" x2="1" y2="0">
          <stop stopColor="#000" stopOpacity=".4" />
          <stop offset=".35" stopColor="#fff" stopOpacity=".08" />
          <stop offset=".7" stopColor="#000" stopOpacity=".06" />
          <stop offset="1" stopColor="#000" stopOpacity=".38" />
        </linearGradient>
        <linearGradient id={id("topLight")} x2="0" y2="1">
          <stop stopColor="#fff" stopOpacity=".14" />
          <stop offset=".45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".12" />
        </linearGradient>
        <linearGradient id={id("hemShade")} x2="0" y2="1">
          <stop stopColor="#000" stopOpacity="0" />
          <stop offset=".5" stopColor="#000" stopOpacity=".06" />
          <stop offset="1" stopColor="#000" stopOpacity=".22" />
        </linearGradient>
        {shirtFabric?.image && <Cloth id={id("shirtCloth")} fabric={shirtFabric} scale={0.45} />}
        {chosenButton && <ButtonFace id={id("btnFace")} button={chosenButton} />}
        {shirtButton && <ButtonFace id={id("shirtBtnFace")} button={shirtButton} />}
        <linearGradient id={id("shirt")}>
          <stop stopColor={mix(shirt.color, "#3d3830", 0.22)} />
          <stop offset=".35" stopColor={mix(shirt.color, "#ffffff", 0.28)} />
          <stop offset=".7" stopColor={shirt.color} />
          <stop offset="1" stopColor={mix(shirt.color, "#3d3830", 0.26)} />
        </linearGradient>
      </defs>

      {full && <ellipse cx={CX} cy={HEM_Y + 28} rx="120" ry="14" fill={paint("floor")} />}

      <g transform={`translate(${CX} 0) scale(${widthScale} 1) translate(${-CX} 0)`}>
        {full && (
          <g>
            {([-1, 1] as const).map((side) => {
              const s = shoePaths(side, leg.knee, leg.hem);
              return (
                <g key={side}>
                  <ellipse cx={s.c + side * 4} cy={HEM_Y + 24} rx={leg.hem + 14} ry="5.5" fill="#17212B" opacity=".2" />
                  <path d={s.sole} fill={paint("sole")} />
                  <path d={s.upper} fill={paint("shoe")} />
                  <path d={s.vamp} fill="none" stroke="#000" strokeOpacity=".32" strokeWidth="1.05" />
                  <path
                    d={`M${s.c - side * 6} ${HEM_Y + 1} Q${s.c + side * 4} ${HEM_Y - 6} ${s.c + side * 16} ${HEM_Y + 5}`}
                    fill="none"
                    stroke="#fff"
                    strokeOpacity=".2"
                    strokeWidth="1.3"
                  />
                  {s.laceY.map((y, i) => (
                    <path
                      key={y}
                      d={`M${s.c - side * 3} ${y} L${s.c + side * 5} ${y + 1}`}
                      stroke="#fff"
                      strokeOpacity={0.16 - i * 0.03}
                      strokeWidth="1"
                      strokeLinecap="round"
                    />
                  ))}
                </g>
              );
            })}

            <g clipPath={paint("legs")}>
              <rect
                x="35"
                y={WAIST_Y - 4}
                width="230"
                height={HEM_Y - WAIST_Y + 14}
                fill={paint(pants !== fabric ? "tcloth" : "cloth")}
              />
              {([-1, 1] as const).map((side) => {
                const c = legAxis(side, leg.knee);
                const half = Math.max(leg.hip, leg.knee) + 10;
                return (
                  <g key={side}>
                    <rect x={c - half} y={WAIST_Y} width={half * 2} height={HEM_Y - WAIST_Y + 8} fill={paint("leg")} />
                    <rect x={c - half} y={WAIST_Y} width={half * 2} height={KNEE_Y - WAIST_Y} fill={paint("thigh")} />
                  </g>
                );
              })}
              <rect x="40" y="320" width="220" height="110" fill={paint("under")} />
              <ellipse cx={CX} cy="392" rx="96" ry="32" fill="#000" opacity=".2" filter={paint("soft")} />
              <ellipse cx={CX} cy="370" rx="78" ry="18" fill="#000" opacity=".1" filter={paint("soft")} />
              {([-1, 1] as const).map((side) => {
                const c = legAxis(side, leg.knee);
                const drift = side * (leg.hem - leg.knee) * 0.35;
                return (
                  <g key={side} fill="none">
                    <path d={`M${c} ${CROTCH_Y} L${c + drift} ${HEM_Y}`} stroke="#fff" strokeOpacity=".12" strokeWidth="1.5" />
                    <path
                      d={`M${c + 1.5} ${CROTCH_Y} L${c + drift + 1.5} ${HEM_Y}`}
                      stroke="#000"
                      strokeOpacity=".2"
                      strokeWidth="1"
                    />
                    {config.pleats && (
                      <path
                        d={`M${c - side * 12} ${CROTCH_Y - 6} Q${c - side * 10} ${HIP_Y + 55} ${c - side * 6} ${KNEE_Y - 40}`}
                        stroke="#000"
                        strokeOpacity=".3"
                        strokeWidth="1.1"
                      />
                    )}
                    {config.cuffs ? (
                      <>
                        <rect x={c - leg.hem - 6} y={HEM_Y - 18} width={(leg.hem + 6) * 2} height="20" fill="#000" fillOpacity=".1" />
                        <path
                          d={`M${c - leg.hem - 6} ${HEM_Y - 18} H${c + leg.hem + 6}`}
                          stroke="#000"
                          strokeOpacity=".45"
                          strokeWidth="1.2"
                        />
                      </>
                    ) : (
                      <path
                        d={`M${c - leg.hem + 3} ${HEM_Y - 9} Q${c} ${HEM_Y - 16} ${c + leg.hem - 3} ${HEM_Y - 9}`}
                        stroke="#000"
                        strokeOpacity=".2"
                        strokeWidth="2"
                      />
                    )}
                  </g>
                );
              })}
            </g>
            {([-1, 1] as const).map((side) => (
              <path key={side} d={legPath(side, leg)} fill="none" stroke={stroke} strokeOpacity=".16" strokeWidth=".9" />
            ))}
          </g>
        )}

        {/* Poignets de chemise : 1,5 cm qui dépasse de la manche */}
        {[geom.sleeveL, geom.sleeveR].map((d) => {
          const hem = sleeveHem(d);
          if (!hem) return null;
          const [x1, y1, x2, y2] = hem;
          const cuff = `M${x1 + 1} ${y1 - 4} L${x2 - 1} ${y2 - 4} L${x2 - 1.5} ${y2 + 4.5} L${x1 + 1.5} ${y1 + 4.5}Z`;
          return (
            <g key={d}>
              <path d={cuff} fill={shirtTexture ? paint("shirtCloth") : shirt.color} />
              <path d={cuff} fill={mix(shirt.color, "#3d3830", 0.5)} opacity=".18" stroke={mix(shirt.color, "#000000", 0.3)} strokeWidth=".5" />
            </g>
          );
        })}

        {/* Manches sous le corps pour emmanchures crédibles */}
        <g clipPath={paint("sl")}>
          <rect x="20" y="40" width="90" height="320" fill={paint("sleeveL")} />
          <rect x="20" y="40" width="90" height="320" fill={paint("sleeveVol")} />
        </g>
        <g clipPath={paint("sr")}>
          <rect x="190" y="40" width="90" height="320" fill={paint("sleeveR")} />
          <rect x="190" y="40" width="90" height="320" fill={paint("sleeveVol")} transform="scale(-1 1) translate(-300 0)" />
        </g>
        <path d={geom.sleeveL} fill="none" stroke={stroke} strokeOpacity=".18" strokeWidth=".85" />
        <path d={geom.sleeveR} fill="none" stroke={stroke} strokeOpacity=".18" strokeWidth=".85" />

        {/* Corps de veste */}
        <g clipPath={paint("torso")}>
          <rect width="300" height="400" fill={paint("cloth")} />
          <rect width="300" height="400" fill={paint("torsoVol")} />
          <rect width="300" height="400" fill={paint("topLight")} />
          <rect x="55" y="340" width="190" height="60" fill={paint("hemShade")} />
        </g>
        <path d={geom.body} fill="none" stroke={stroke} strokeOpacity=".2" strokeWidth=".9" />

        {/* Chemise / col / cravate */}
        <path d={opening} fill={paint("shirt")} />
        {shirtTexture && <path d={opening} fill={paint("shirtCloth")} opacity=".78" />}
        {shirt.stripe && <path d={opening} fill={paint("stripe")} opacity=".55" />}
        <g clipPath={paint("opening")}>
          {Array.from({ length: 6 }, (_, i) => top + 36 + i * 15)
            .filter((y) => y < end - 4)
            .map((y) => (
              <circle key={y} cx="150" cy={y} r={shirtButton ? 1.9 : 1.3} fill={shirtBtn} stroke="#000" strokeOpacity=".2" strokeWidth=".3" />
            ))}
        </g>
        <path
          d={`M122 ${top + 1} Q150 ${top + 10} 178 ${top + 1} Q162 ${top + 24} 150 ${top + 24} Q138 ${top + 18} 122 ${top + 1}Z`}
          fill={mix(shirt.color, "#3d3830", 0.1)}
        />
        {config.neck === "cravate" && (
          <g clipPath={paint("opening")}>
            <path d={`M142 ${top + 20}h16l-4 11 11 ${end - top - 20}-15 16-15-16 12-${end - top - 20}Z`} fill={tie} />
            <path d={`M150 ${top + 31}h4l11 ${end - top - 20}-15 16Z`} fill="#000" opacity=".15" />
          </g>
        )}
        <path
          d={
            config.collar === "italien"
              ? `M114 ${top}l7 -4 28 20-24 12Z M186 ${top}l-7 -4-28 20 24 12Z`
              : config.collar === "casse"
                ? `M138 ${top + 12}l-10 7 9 3Z M162 ${top + 12}l10 7-9 3Z`
                : `M116 ${top}l6 -3 28 22-16 16Z M184 ${top}l-6 -3-28 22 16 16Z`
          }
          fill={paint(shirtTexture ? "shirtCloth" : "shirt")}
          stroke={mix(shirt.color, "#000000", 0.3)}
          strokeWidth=".6"
        />
        {config.collar === "boutonne" && (
          <g fill={mix(shirt.color, "#000000", 0.3)}>
            <circle cx="136" cy={top + 34} r="1.2" />
            <circle cx="164" cy={top + 34} r="1.2" />
          </g>
        )}
        {config.neck === "noeud" && (
          <g>
            <path d={`M132 ${top + 14}q10 0 18 6 8-6 18-6v14q-10 0-18-6-8 6-18 6Z`} fill={tie} />
            <path d={`M146 ${top + 18}h8v6h-8Z`} fill={tie} stroke="#000" strokeOpacity=".3" strokeWidth=".5" />
          </g>
        )}

        {vest && (
          <g>
            <path
              d={vestNeck === "u" ? `M126 68 Q150 170 174 68 L150 ${end + 2}Z` : `M126 68 L150 128 174 68 150 ${end + 2}Z`}
              fill={paint("cloth")}
              stroke={stroke}
              strokeOpacity=".32"
            />
            {Array.from({ length: vestRows }, (_, i) =>
              (vestClose === "croise" ? [147, 153] : [150]).map((x) => (
                <circle key={`${i}:${x}`} cx={x} cy={132 + i * 5} r="1.6" fill={button} />
              )),
            )}
          </g>
        )}

        <path d={geom.front} stroke={stroke} strokeOpacity=".28" strokeWidth="1.1" fill="none" />

        {/* Revers intégrés */}
        {([-1, 1] as const).map((side) => {
          const d = lapelPath(lapelKind, side, width, cut);
          return (
            <g key={side}>
              <path d={d} fill="#000" opacity=".16" transform={`translate(${side * 1.6} 2.2)`} filter={full ? paint("soft") : undefined} />
              <path d={d} fill={satin ? paint("silk") : paint("lapelCloth")} />
              <path d={d} fill={paint("roll")} stroke={stroke} strokeOpacity=".22" strokeWidth=".6" />
              {/* Ombre de gorge : le revers s'enfonce dans la chemise */}
              <path
                d={d}
                fill="none"
                stroke="#000"
                strokeOpacity=".18"
                strokeWidth="2.4"
                clipPath={paint("opening")}
              />
            </g>
          );
        })}

        {/* Poches */}
        {geom.pockets === "jet" && (
          <g stroke={stroke} strokeOpacity=".28" strokeWidth=".8" fill="#000" fillOpacity=".08">
            <path d="M72 278 h48 v5 h-48Z M180 278 h48 v5 h-48Z" />
          </g>
        )}
        {geom.pockets === "patch" && (
          <g fill={paint("cloth")} stroke={stroke} strokeOpacity=".3" strokeWidth=".7">
            <path d="M70 268 h52 v42 h-52Z M178 268 h52 v42 h-52Z" />
            <path d="M70 268 h52" strokeOpacity=".4" />
            <path d="M178 268 h52" strokeOpacity=".4" />
          </g>
        )}

        {/* Pochette */}
        <path d="M192 118l6-7 4 2 5-5 6 8Z" fill={lining} />
        <path d="M188 118l28-4 v3.5 l-28 5Z" fill={paint("cloth")} stroke={stroke} strokeWidth=".5" strokeOpacity=".4" />

        {/* Pinces (sauf smoking très formel) */}
        {cut !== "smoking" && (
          <g stroke={stroke} strokeOpacity=".14" strokeWidth=".9" fill="none">
            <path d="M108 210 Q104 270 106 330" />
            <path d="M192 210 Q196 270 194 330" />
          </g>
        )}

        {/* Bande satin smoking */}
        {cut === "smoking" && full && (
          <g opacity=".55">
            {([-1, 1] as const).map((side) => {
              const c = legAxis(side, leg.knee);
              return (
                <path
                  key={side}
                  d={`M${c + side * (leg.knee - 2)} ${WAIST_Y + 20} L${c + side * (leg.hem - 2)} ${HEM_Y}`}
                  stroke={paint("silk")}
                  strokeWidth="3.2"
                  fill="none"
                />
              );
            })}
          </g>
        )}

        {geom.buttons.map(([x, y]) => (
          <g key={`${x}-${y}`}>
            <ellipse cx={x + 0.3} cy={y + 1.5} rx="3.8" ry="2" fill="#000" opacity=".25" />
            <circle cx={x} cy={y} r="3.7" fill={satin && cut === "smoking" ? paint("silk") : button} stroke="#29251f" strokeWidth=".6" />
            <path d={`M${x - 2.2} ${y - 0.7}q.5-1.8 2.3-1.9`} fill="none" stroke="#fff" opacity=".5" strokeWidth=".6" />
            <path d={`M${x - 0.8} ${y}h1.6`} stroke="#191619" strokeWidth="1.1" strokeLinecap="round" />
          </g>
        ))}
      </g>
    </svg>
  );
}
