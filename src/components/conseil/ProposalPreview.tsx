"use client";

import { Suit3D } from "@/components/atelier/Suit3D";
import { model3dFor } from "@/components/atelier/models3d";
import type { AtelierFabric, Config } from "@/components/atelier/options";
import type { Proposal } from "@/lib/conseil";
import type { Lang } from "@/lib/i18n";

/**
 * Le costume proposé par le questionnaire, en 3D, dans le premier tissu suggéré.
 * Chargé seulement à l'affichage de la proposition, pour que le questionnaire reste léger.
 */
export default function ProposalPreview({ proposal, label, lang }: { proposal: Proposal; label: string; lang: Lang }) {
  const first = proposal.fabrics[0];
  const model = model3dFor(proposal.cut, proposal.sex);
  if (!first || !model) return null;

  const config: Config = {
    sex: proposal.sex,
    build: 1,
    skin: 1,
    cut: proposal.cut,
    fabricId: first.id,
    lapel: proposal.lapel,
    satin: proposal.cut === "smoking",
    btn: proposal.btn,
    lining: proposal.lining,
    neck: proposal.neck,
    initials: "",
    trouser: "droit",
    pleats: false,
    cuffs: false,
    trouserFabricId: null,
    shirt: 0,
    collar: "classique",
    tie: 0,
    shoes: "noir",
    shirtFabric: null,
    button: null,
    shirtButton: null,
  };
  const fabric: AtelierFabric = { ...first, colorName: null, book: null, priceCents: null };

  return (
    <Suit3D
      key={model.file}
      model={model}
      config={config}
      fabric={fabric}
      hasVest={false}
      lapel={{ shape: proposal.lapel, widthCm: null }}
      focus="ensemble"
      zoom={1}
      label={label}
      lang={lang}
      className="h-full w-full"
      fallback={null}
    />
  );
}
