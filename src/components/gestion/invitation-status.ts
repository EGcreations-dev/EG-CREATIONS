import type { Tone } from "./util";

/** Statuts d'une invitation, avec leur pastille. */
export const CAMPAIGN_STATUS: Record<string, { label: string; tone: Tone }> = {
  brouillon: { label: "Brouillon", tone: "wait" },
  en_cours: { label: "Envoi en cours", tone: "work" },
  suspendue: { label: "Suspendue", tone: "fit" },
  terminee: { label: "Terminée", tone: "done" },
};
