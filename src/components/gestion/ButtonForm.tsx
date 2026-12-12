"use client";

import { startTransition, useActionState, useState } from "react";
import { saveButton } from "@/app/gestion/_actions/boutons";
import { FABRIC_COLORS } from "@/lib/constants";
import { FormMessage, SelectField, Submit, TextField } from "./fields";

export type ButtonValues = {
  id: string;
  name: string;
  reference: string;
  colorName: string | null;
  color: string;
  supplementCents: number | null;
  sortOrder: number;
  online: boolean;
  /** Image affichée : photo envoyée depuis la gestion, sinon celle de l'import. */
  image: string | null;
};

const MAX_SIDE = 600;
const comma = (n: number) => String(n).replace(".", ",");

/** Réduit la photo dans le navigateur : un bouton n'a pas besoin de plus de 600 px. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));
  return blob ?? file;
}

export function ButtonForm({ button }: { button: ButtonValues }) {
  const [state, action, pending] = useActionState(saveButton, {});
  const [preview, setPreview] = useState(button.image);
  const [preparing, setPreparing] = useState(false);
  const photoError = state.errors?.photo?.[0];

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const file = data.get("photo");
    if (file instanceof File && file.size > 0) {
      setPreparing(true);
      try {
        data.set("photo", await shrink(file), "photo.webp");
      } catch {
        // Format que le navigateur ne sait pas lire : la photo part telle quelle, le serveur la vérifie.
      } finally {
        setPreparing(false);
      }
    }
    startTransition(() => action(data));
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6" noValidate>
      <FormMessage state={state} />
      <input type="hidden" name="id" value={button.id} />
      <p className="border-l-2 border-gold bg-mist px-3 py-2 text-[15px]">
        Référence fournisseur : <strong>{button.reference}</strong>. Elle n&apos;apparaît jamais sur le site.
      </p>

      <div className="grid gap-6 sm:grid-cols-[180px_1fr]">
        <div className="flex flex-col gap-2">
          <div className="relative aspect-square border border-rule bg-mist">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element -- aperçu local avant envoi
              <img src={preview} alt="" className="absolute inset-[10%] size-[80%] rounded-full object-cover" />
            ) : (
              <span className="absolute inset-0 grid place-items-center text-sm text-slate">Aucune image</span>
            )}
          </div>
          <label htmlFor="button-photo" className="text-[15px] font-medium">
            Changer la photo
          </label>
          <input
            id="button-photo"
            type="file"
            name="photo"
            accept="image/jpeg,image/png,image/webp"
            aria-invalid={photoError ? true : undefined}
            aria-describedby={photoError ? "button-photo-err" : "button-photo-hint"}
            onChange={(e) => {
              const file = e.target.files?.[0];
              setPreview(file ? URL.createObjectURL(file) : button.image);
            }}
            className="text-sm file:mr-3 file:min-h-11 file:cursor-pointer file:border file:border-ink file:bg-white file:px-4 file:text-ink"
          />
          <p id="button-photo-hint" className="text-sm text-slate">
            Bouton vu de face, bien centré. Elle est réduite automatiquement avant l&apos;envoi.
          </p>
          {photoError ? (
            <p id="button-photo-err" role="alert" className="border-l-2 border-ink pl-2 text-sm font-medium text-ink">
              {photoError}
            </p>
          ) : null}
        </div>

        <div className="grid content-start gap-4 sm:grid-cols-2">
          <TextField label="Nom affiché sur le site" name="name" state={state} initial={button.name} required autoComplete="off" className="sm:col-span-2" />
          <SelectField
            label="Couleur"
            name="colorName"
            state={state}
            initial={button.colorName ?? ""}
            options={[{ value: "", label: "Non précisée" }, ...FABRIC_COLORS.map((c) => ({ value: c, label: c }))]}
          />
          <TextField label="Teinte" name="color" type="color" state={state} initial={button.color} className="[&_input]:p-1" />
          <TextField
            label="Supplément (€)"
            name="supplement"
            state={state}
            initial={button.supplementCents != null ? comma(button.supplementCents / 100) : ""}
            inputMode="decimal"
            autoComplete="off"
            hint="Facultatif"
          />
          <TextField
            label="Ordre d'affichage"
            name="sortOrder"
            state={state}
            initial={String(button.sortOrder)}
            inputMode="numeric"
            autoComplete="off"
            hint="Les plus petits nombres passent en premier"
          />
          <SelectField
            label="Sur le site"
            name="online"
            state={state}
            initial={String(button.online)}
            options={[
              { value: "false", label: "Masqué" },
              { value: "true", label: "En ligne" },
            ]}
          />
        </div>
      </div>

      <div>
        <Submit pending={pending || preparing}>Enregistrer</Submit>
      </div>
    </form>
  );
}
