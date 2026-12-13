"use client";

import { useState, useTransition } from "react";
import { deleteCreation } from "@/app/(fr)/mon-espace/actions";
import type { Lang } from "@/lib/i18n";

const COPY = {
  fr: {
    label: (title: string) => `Supprimer la création ${title}`,
    delete: "Supprimer",
    failed: "La suppression n'a pas abouti.",
    pending: "Suppression en cours…",
    confirm: "Supprimer définitivement ?",
    retry: "Réessayer",
    yes: "Oui, supprimer",
    cancel: "Annuler",
  },
  en: {
    label: (title: string) => `Delete the design ${title}`,
    delete: "Delete",
    failed: "The design could not be deleted.",
    pending: "Deleting…",
    confirm: "Delete for good?",
    retry: "Try again",
    yes: "Yes, delete",
    cancel: "Cancel",
  },
} as const;

const action = "min-h-11 cursor-pointer py-2 underline underline-offset-4 disabled:cursor-wait disabled:opacity-60";

/** Suppression en deux temps : un premier clic demande confirmation, sans fenêtre du navigateur. */
export function DeleteCreationButton({ id, title, lang = "fr" }: { id: string; title: string; lang?: Lang }) {
  const t = COPY[lang];
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState(false);
  // Après « Annuler », le focus revient sur « Supprimer » au lieu de se perdre en haut de page.
  const [cancelled, setCancelled] = useState(false);
  const [pending, startTransition] = useTransition();

  if (!confirming) {
    return (
      <button
        type="button"
        autoFocus={cancelled}
        aria-label={t.label(title)}
        onClick={() => setConfirming(true)}
        className={`${action} text-silver hover:text-white`}
      >
        {t.delete}
      </button>
    );
  }

  return (
    <div role="group" aria-label={t.label(title)} className="flex flex-wrap items-center gap-x-5">
      <span className="text-silver" role="status">
        {failed ? t.failed : pending ? t.pending : t.confirm}
      </span>
      <button
        type="button"
        autoFocus
        disabled={pending}
        onClick={() => {
          setFailed(false);
          startTransition(async () => {
            try {
              await deleteCreation(id);
            } catch {
              setFailed(true);
            }
          });
        }}
        className={`${action} text-white hover:text-gold`}
      >
        {failed ? t.retry : t.yes}
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          setConfirming(false);
          setCancelled(true);
        }}
        className={`${action} text-silver hover:text-white`}
      >
        {t.cancel}
      </button>
    </div>
  );
}
