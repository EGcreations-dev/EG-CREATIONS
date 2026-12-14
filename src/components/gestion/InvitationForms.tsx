"use client";

import { useActionState, useId, useState } from "react";
import { importContacts, saveCampaign, sendTest } from "@/app/gestion/_actions/invitations";
import { DEFAULT_EMAIL_BODY, DEFAULT_SMS, DEFAULT_SUBJECT, smsParts } from "@/lib/invitations-text";
import { FormMessage, Submit, TextField } from "./fields";

/** Import d'un carnet d'adresses : CSV (Gmail, Outlook, tableur) ou vCard (téléphone). */
export function ImportForm() {
  const [state, action, pending] = useActionState(importContacts, {});
  const id = useId();
  return (
    <form action={action} className="flex flex-col gap-3" noValidate>
      <FormMessage state={state} />
      <div className="flex flex-col gap-1.5">
        <label htmlFor={id} className="text-[15px] font-medium">
          Fichier de contacts
        </label>
        <input id={id} name="fichier" type="file" accept=".csv,.vcf,.txt,text/csv,text/vcard" className="field" aria-describedby={`${id}-hint`} />
        <p id={`${id}-hint`} className="text-sm text-slate">
          CSV exporté de Gmail, Outlook ou d’un tableur, ou fichier .vcf du téléphone. Les doublons sont ignorés.
        </p>
      </div>
      <div>
        <button type="submit" disabled={pending} className="btn btn-ink">
          {pending ? "Import en cours…" : "Importer les contacts"}
        </button>
      </div>
    </form>
  );
}

type CampaignValues = { id: string; name: string; subject: string | null; emailBody: string | null; smsBody: string | null };

function SmsCounter({ text }: { text: string }) {
  const { length, parts, unicode } = smsParts(text);
  return (
    <p className="text-sm text-slate" aria-live="polite">
      {length} caractères, soit {parts} SMS par contact{unicode ? " (caractères spéciaux : 70 par SMS)" : ""}. OVH ajoute la
      mention « STOP » à la fin, environ 15 caractères.
    </p>
  );
}

/** Rédaction de l'invitation : e-mail, SMS ou les deux. {prenom} est remplacé par le prénom du contact. */
export function CampaignForm({ campaign }: { campaign?: CampaignValues }) {
  const [state, action, pending] = useActionState(saveCampaign, {});
  const v = state.values;
  const [useEmail, setUseEmail] = useState(v ? !!v.useEmail : campaign ? !!campaign.emailBody : true);
  const [useSms, setUseSms] = useState(v ? !!v.useSms : campaign ? !!campaign.smsBody : true);
  const [sms, setSms] = useState(v?.smsBody ?? campaign?.smsBody ?? DEFAULT_SMS);
  const ids = { email: useId(), body: useId(), sms: useId(), smsChk: useId() };
  const channelError = state.errors?.useEmail?.[0];
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <FormMessage state={state} />
      <input type="hidden" name="id" value={campaign?.id ?? ""} />
      <TextField label="Nom de l'invitation (pour vous)" name="name" state={state} initial={campaign?.name ?? "Nouveau site, décembre"} required />

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-[15px] font-medium">Envoyer par</legend>
        <label className="flex min-h-11 items-center gap-3">
          <input type="checkbox" name="useEmail" value="1" checked={useEmail} onChange={(e) => setUseEmail(e.target.checked)} className="size-5" />
          E-mail
        </label>
        <label className="flex min-h-11 items-center gap-3">
          <input type="checkbox" name="useSms" value="1" checked={useSms} onChange={(e) => setUseSms(e.target.checked)} className="size-5" />
          SMS (portables en 06 et 07)
        </label>
        {channelError ? (
          <p role="alert" className="border-l-2 border-ink pl-2 text-sm font-medium text-ink">
            {channelError}
          </p>
        ) : null}
      </fieldset>

      {useEmail ? (
        <div className="flex flex-col gap-4 border-l-2 border-rule pl-4">
          <TextField label="Objet de l'e-mail" name="subject" state={state} initial={campaign?.subject ?? DEFAULT_SUBJECT} />
          <div className="flex flex-col gap-1.5">
            <label htmlFor={ids.body} className="text-[15px] font-medium">
              Message de l&apos;e-mail
            </label>
            <textarea
              id={ids.body}
              name="emailBody"
              rows={14}
              maxLength={5000}
              defaultValue={v?.emailBody ?? campaign?.emailBody ?? DEFAULT_EMAIL_BODY}
              aria-describedby={`${ids.body}-hint`}
              aria-invalid={state.errors?.emailBody ? true : undefined}
              className="field"
            />
            <p id={`${ids.body}-hint`} className="text-sm text-slate">
              {"{prenom}"} devient le prénom du contact. Un bouton « Découvrir le site », l’adresse de l’atelier et le lien de
              désinscription sont ajoutés en bas.
            </p>
            {state.errors?.emailBody ? (
              <p role="alert" className="border-l-2 border-ink pl-2 text-sm font-medium text-ink">
                {state.errors.emailBody[0]}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      {useSms ? (
        <div className="flex flex-col gap-1.5 border-l-2 border-rule pl-4">
          <label htmlFor={ids.sms} className="text-[15px] font-medium">
            Texte du SMS
          </label>
          <textarea
            id={ids.sms}
            name="smsBody"
            rows={4}
            maxLength={300}
            value={sms}
            onChange={(e) => setSms(e.target.value)}
            aria-invalid={state.errors?.smsBody ? true : undefined}
            className="field"
          />
          <SmsCounter text={sms} />
          {state.errors?.smsBody ? (
            <p role="alert" className="border-l-2 border-ink pl-2 text-sm font-medium text-ink">
              {state.errors.smsBody[0]}
            </p>
          ) : null}
        </div>
      ) : null}

      <div>
        <Submit pending={pending}>{campaign ? "Enregistrer" : "Créer l'invitation"}</Submit>
      </div>
    </form>
  );
}

/** Essai : l'invitation part vers l'atelier (et un portable), avec le prénom « Eric ». */
export function TestForm({ id, hasEmail, hasSms, defaultEmail }: { id: string; hasEmail: boolean; hasSms: boolean; defaultEmail: string }) {
  const [state, action, pending] = useActionState(sendTest, {});
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormMessage state={state} />
      <input type="hidden" name="id" value={id} />
      <div className="grid gap-4 sm:grid-cols-2">
        {hasEmail ? <TextField label="Adresse d'essai" name="testEmail" type="email" state={state} initial={defaultEmail} /> : null}
        {hasSms ? <TextField label="Portable d'essai" name="testPhone" type="tel" state={state} hint="06 ou 07" /> : null}
      </div>
      <div>
        <button type="submit" disabled={pending} className="btn btn-outline">
          {pending ? "Envoi…" : "M'envoyer un essai"}
        </button>
      </div>
    </form>
  );
}
