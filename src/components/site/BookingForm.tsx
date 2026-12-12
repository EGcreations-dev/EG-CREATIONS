"use client";

import { useActionState, useEffect, useState } from "react";
import { bookAppointment, takenSlots, type BookingState } from "@/app/actions";
import { NEEDS, PLACES, PUBLIC_NEEDS, type Need, type Place } from "@/lib/constants";
import { BOOKING_SLOTS } from "@/lib/site";

/** Clé de sessionStorage où le questionnaire conseil dépose son compte rendu. */
export const PROFIL_KEY = "eg-profil-conseil";

type Props = {
  minDay: string;
  maxDay: string;
  defaultNeed?: Need;
  /** Création de l'atelier à joindre (déjà vérifiée côté serveur). */
  creation?: { id: string; summary: string };
  /** Modèle de la maison demandé depuis la grille. */
  model?: string;
};

function Pills<T extends string>(props: {
  legend: string;
  name: string;
  options: [T, string][];
  value: T;
  onChange: (v: T) => void;
  error?: string;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 font-medium">{props.legend}</legend>
      <div className="flex flex-wrap gap-2">
        {props.options.map(([id, label]) => (
          <label
            key={id}
            className={`flex min-h-11 cursor-pointer items-center border px-4 text-[15px] transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gold ${
              props.value === id ? "border-ink bg-ink text-white" : "border-field bg-white hover:border-ink"
            }`}
          >
            <input
              type="radio"
              name={props.name}
              value={id}
              checked={props.value === id}
              onChange={() => props.onChange(id)}
              className="sr-only"
            />
            {label}
          </label>
        ))}
      </div>
      {props.error && <p className="text-sm text-red-800">{props.error}</p>}
    </fieldset>
  );
}

export function BookingForm({ minDay, maxDay, defaultNeed = "costume", creation, model }: Props) {
  const [state, action, pending] = useActionState<BookingState, FormData>(bookAppointment, { status: "idle" });
  const [need, setNeed] = useState<Need>(defaultNeed);
  const [place, setPlace] = useState<Place>("atelier");
  const [day, setDay] = useState("");
  const [taken, setTaken] = useState<string[]>([]);
  const [profil, setProfil] = useState("");

  useEffect(() => {
    setProfil(sessionStorage.getItem(PROFIL_KEY) ?? "");
  }, []);

  // Une création envoyée depuis l'atelier arrive ici par une redirection de server action, qui perd
  // l'ancre #rdv : on descend jusqu'au formulaire, après le défilement en haut de page du routeur.
  const creationId = creation?.id;
  useEffect(() => {
    if (!creationId) return;
    const timer = setTimeout(() => document.getElementById("rdv")?.scrollIntoView(), 50);
    return () => clearTimeout(timer);
  }, [creationId]);

  useEffect(() => {
    if (!day) return;
    let stale = false;
    takenSlots(day).then((t) => !stale && setTaken(t));
    return () => {
      stale = true;
    };
  }, [day]);

  useEffect(() => {
    if (state.status === "done") sessionStorage.removeItem(PROFIL_KEY);
  }, [state.status]);

  if (state.status === "done") {
    return (
      <div role="status" className="flex flex-col gap-4 border border-rule bg-white p-8 sm:p-10">
        <p className="eyebrow text-slate">Demande envoyée</p>
        <h3 className="text-3xl">Merci, c'est noté.</h3>
        {state.when && (
          <p className="text-[17px] leading-relaxed text-body">
            Votre demande pour le {state.when}, {state.place}, est bien arrivée à l'atelier. Eric vous rappelle pour la
            confirmer.
          </p>
        )}
      </div>
    );
  }

  const err = state.status === "error" ? state.errors : {};
  const old = state.status === "error" ? state.values : {};
  const free = BOOKING_SLOTS.filter((s) => !taken.includes(s));

  return (
    <form action={action} noValidate className="flex flex-col gap-6 border border-rule bg-white p-6 sm:p-10">
      {(creation || model || profil) && (
        <div className="flex flex-col gap-2 border-l-2 border-gold bg-paper p-4 text-[15px] text-body">
          {creation && (
            <p>
              <span className="font-medium text-ink">Votre création sera jointe : </span>
              {creation.summary}
            </p>
          )}
          {model && (
            <p>
              <span className="font-medium text-ink">Modèle demandé : </span>
              {model}
            </p>
          )}
          {profil && (
            <p className="flex flex-wrap items-center gap-x-3">
              <span className="font-medium text-ink">Vos réponses au questionnaire conseil seront jointes.</span>
              <button
                type="button"
                className="link"
                onClick={() => {
                  sessionStorage.removeItem(PROFIL_KEY);
                  setProfil("");
                }}
              >
                Ne pas les joindre
              </button>
            </p>
          )}
        </div>
      )}
      {creation && <input type="hidden" name="creationId" value={creation.id} />}
      <input type="hidden" name="profil" value={profil} />

      <Pills
        legend="Votre besoin"
        name="need"
        options={PUBLIC_NEEDS.map((n) => [n, NEEDS[n]])}
        value={need}
        onChange={setNeed}
        error={err.need}
      />
      <Pills
        legend="Lieu du rendez-vous"
        name="place"
        options={Object.entries(PLACES) as [Place, string][]}
        value={place}
        onChange={setPlace}
        error={err.place}
      />
      {place === "domicile" && (
        <label className="flex flex-col gap-2 font-medium">
          Adresse du rendez-vous
          <input name="address" defaultValue={old.address} autoComplete="street-address" className="field" aria-invalid={!!err.address} />
          {err.address && <span className="text-sm font-normal text-red-800">{err.address}</span>}
        </label>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-2 font-medium">
          Date
          <input
            type="date"
            name="day"
            min={minDay}
            max={maxDay}
            value={day}
            onChange={(e) => setDay(e.target.value)}
            className="field"
            aria-invalid={!!err.day}
          />
          {err.day && <span className="text-sm font-normal text-red-800">{err.day}</span>}
        </label>
        <label className="flex flex-col gap-2 font-medium">
          Heure
          <select name="time" defaultValue={old.time} className="field" disabled={!day || free.length === 0} aria-invalid={!!err.time}>
            {!day && <option value="">Choisissez d'abord une date</option>}
            {day && free.length === 0 && <option value="">Plus de créneau ce jour-là</option>}
            {day && free.map((s) => <option key={s} value={s}>{s.replace(":", "h")}</option>)}
          </select>
          {err.time && <span className="text-sm font-normal text-red-800">{err.time}</span>}
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-2 font-medium">
          Nom
          <input name="name" defaultValue={old.name} autoComplete="name" className="field" aria-invalid={!!err.name} />
          {err.name && <span className="text-sm font-normal text-red-800">{err.name}</span>}
        </label>
        <label className="flex flex-col gap-2 font-medium">
          Téléphone
          <input type="tel" name="phone" defaultValue={old.phone} autoComplete="tel" className="field" aria-invalid={!!err.phone} />
          {err.phone && <span className="text-sm font-normal text-red-800">{err.phone}</span>}
        </label>
      </div>
      <label className="flex flex-col gap-2 font-medium">
        <span>E-mail <span className="font-normal text-slate">(facultatif)</span></span>
        <input type="email" name="email" defaultValue={old.email} autoComplete="email" className="field" aria-invalid={!!err.email} />
        {err.email && <span className="text-sm font-normal text-red-800">{err.email}</span>}
      </label>
      <label className="flex flex-col gap-2 font-medium">
        <span>Un mot pour le tailleur <span className="font-normal text-slate">(facultatif)</span></span>
        <textarea name="message" rows={3} defaultValue={old.message ?? (model ? `Je suis intéressé par le modèle ${model}.` : "")} className="field" />
      </label>

      {/* Piège à robots : invisible et hors tabulation. */}
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <label>
          Ne pas remplir
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <label className="flex items-start gap-3 text-[15px] text-body">
        <input type="checkbox" name="consent" className="mt-1 size-5 shrink-0 accent-ink" />
        <span>
          J'accepte que mes coordonnées servent à organiser ce rendez-vous. Voir la{" "}
          <a href="/confidentialite" className="link">politique de confidentialité</a>.
          {err.consent && <span className="block text-sm text-red-800">{err.consent}</span>}
        </span>
      </label>

      <button type="submit" disabled={pending} className="btn btn-ink min-h-14">
        {pending ? "Envoi en cours" : "Demander ce créneau"}
      </button>
      <p className="text-sm text-slate">Sans engagement et sans paiement. Eric vous rappelle pour confirmer.</p>
    </form>
  );
}
