"use client";

import { useState, useTransition } from "react";
import { deleteCreation } from "@/app/mon-espace/actions";

const action = "min-h-11 cursor-pointer py-2 underline underline-offset-4 disabled:cursor-wait disabled:opacity-60";

/** Suppression en deux temps : un premier clic demande confirmation, sans fenêtre du navigateur. */
export function DeleteCreationButton({ id, title }: { id: string; title: string }) {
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
        aria-label={`Supprimer la création ${title}`}
        onClick={() => setConfirming(true)}
        className={`${action} text-silver hover:text-white`}
      >
        Supprimer
      </button>
    );
  }

  return (
    <div role="group" aria-label={`Supprimer la création ${title}`} className="flex flex-wrap items-center gap-x-5">
      <span className="text-silver" role="status">
        {failed ? "La suppression n'a pas abouti." : pending ? "Suppression en cours…" : "Supprimer définitivement ?"}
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
        {failed ? "Réessayer" : "Oui, supprimer"}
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
        Annuler
      </button>
    </div>
  );
}
