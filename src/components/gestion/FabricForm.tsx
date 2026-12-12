"use client";

import { useActionState } from "react";
import { saveFabric } from "@/app/gestion/_actions/tissus";
import { CARE_OPTIONS, FABRIC_COLORS, FABRIC_FAMILIES, FABRIC_PATTERNS, FABRIC_USAGES } from "@/lib/constants";
import { FormMessage, SelectField, Submit, TextField } from "./fields";

export type FabricValues = {
  id: string;
  name: string;
  color: string;
  colorName: string | null;
  pattern: string;
  family: string;
  usage: string;
  care: string;
  gamme: string;
  bookId: string | null;
  suitPriceCents: number | null;
  reference: string | null;
  formal: number;
  light: number;
  bold: number;
};

const toOptions = (map: Record<string, string>) => Object.entries(map).map(([value, label]) => ({ value, label }));
const NOTES = [1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: String(n) }));

export function FabricForm({ fabric, books }: { fabric?: FabricValues; books: { value: string; label: string }[] }) {
  const [state, action, pending] = useActionState(saveFabric, {});
  // Après une erreur, les cases reprennent ce qui avait été coché.
  const care = state.values
    ? Object.keys(CARE_OPTIONS).filter((c) => state.values?.[`care-${c}`] === "on")
    : (fabric?.care.split(",") ?? []);
  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      <FormMessage state={state} />
      <input type="hidden" name="id" value={fabric?.id ?? ""} />

      {fabric?.reference ? (
        <p className="border-l-2 border-gold bg-mist px-3 py-2 text-[15px]">
          Référence fournisseur : <strong>{fabric.reference}</strong>. Elle n&apos;apparaît jamais sur le site.
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Nom affiché sur le site"
          name="name"
          state={state}
          initial={fabric?.name}
          required
          autoComplete="off"
        />
        <TextField
          label="Gamme"
          name="gamme"
          state={state}
          initial={fabric?.gamme}
          required
          autoComplete="off"
          hint="Par exemple : Super 120, lin et laine"
        />
        <SelectField
          label="Usage"
          name="usage"
          state={state}
          initial={fabric?.usage ?? "costume"}
          options={toOptions(FABRIC_USAGES)}
          hint="Un tissu de chemise n'est pas proposé pour la veste et le pantalon"
        />
        <SelectField
          label="Livre"
          name="bookId"
          state={state}
          initial={fabric?.bookId ?? ""}
          options={[{ value: "", label: "Hors livre" }, ...books]}
        />
        <TextField
          label="Prix de départ du costume (€)"
          name="suitPrice"
          state={state}
          initial={fabric?.suitPriceCents != null ? String(fabric.suitPriceCents / 100).replace(".", ",") : ""}
          inputMode="decimal"
          autoComplete="off"
          hint="Facultatif. Laissez vide pour ne pas afficher de prix"
        />
        <SelectField
          label="Couleur"
          name="colorName"
          state={state}
          initial={fabric?.colorName ?? ""}
          options={[{ value: "", label: "Non précisée" }, ...FABRIC_COLORS.map((c) => ({ value: c, label: c }))]}
          hint="Sert au filtre par couleur de l'atelier de création"
        />
        <TextField
          label="Teinte de l'échantillon"
          name="color"
          type="color"
          state={state}
          initial={fabric?.color ?? "#24314a"}
          className="[&_input]:p-1"
        />
        <SelectField
          label="Motif"
          name="pattern"
          state={state}
          initial={fabric?.pattern ?? "uni"}
          options={toOptions(FABRIC_PATTERNS)}
        />
        <SelectField
          label="Famille"
          name="family"
          state={state}
          initial={fabric?.family ?? "laine"}
          options={toOptions(FABRIC_FAMILIES)}
        />
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="eyebrow mb-1 text-slate">Entretien</legend>
        <div className="flex flex-wrap gap-x-6 gap-y-1">
          {Object.entries(CARE_OPTIONS).map(([value, label]) => (
            <label key={value} className="flex min-h-11 items-center gap-2.5">
              <input type="checkbox" name={`care-${value}`} defaultChecked={care.includes(value)} className="size-5 accent-ink" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-3">
        <legend className="eyebrow mb-1 text-slate">Notes de 1 à 5</legend>
        <p className="text-sm text-slate sm:col-span-3">
          Elles servent à conseiller le client dans l'atelier de création : 1 pour peu, 5 pour beaucoup.
        </p>
        <SelectField label="Formalité" name="formal" state={state} initial={String(fabric?.formal ?? 3)} options={NOTES} />
        <SelectField label="Légèreté" name="light" state={state} initial={String(fabric?.light ?? 3)} options={NOTES} />
        <SelectField label="Audace" name="bold" state={state} initial={String(fabric?.bold ?? 3)} options={NOTES} />
      </fieldset>

      <div>
        <Submit pending={pending}>{fabric ? "Enregistrer" : "Ajouter le tissu"}</Submit>
      </div>
    </form>
  );
}
