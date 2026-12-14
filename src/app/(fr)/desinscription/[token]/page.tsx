import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { unsubscribe } from "@/lib/unsubscribe";

export const metadata: Metadata = { title: "Désinscription" };
export const dynamic = "force-dynamic";

async function unsubscribeAction(formData: FormData) {
  "use server";
  const token = String(formData.get("token") ?? "");
  const channel = formData.get("channel") === "sms" ? "sms" : formData.get("channel") === "email" ? "email" : "tout";
  await unsubscribe(token, channel);
  redirect(`/desinscription/${token}?fait=${channel}`);
}

const DONE: Record<string, string> = {
  email: "Vous ne recevrez plus nos e-mails.",
  sms: "Vous ne recevrez plus nos SMS.",
  tout: "Vous ne recevrez plus nos e-mails ni nos SMS.",
};

/** Page ouverte depuis le lien en bas des invitations. Un clic suffit, sans compte ni mot de passe. */
export default async function UnsubscribePage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ fait?: string }>;
}) {
  const { token } = await params;
  const { fait } = await searchParams;
  const contact = /^[a-z0-9]{10,40}$/i.test(token)
    ? await db.contact.findUnique({ where: { token }, select: { email: true, phone: true } })
    : null;

  if (!contact) {
    return (
      <>
        <h1 className="text-4xl leading-tight">Lien introuvable</h1>
        <p className="text-lg text-body">
          Ce lien de désinscription n’est pas valable. Écrivez-nous ou appelez l’atelier : nous vous retirons de la liste aussitôt.
        </p>
        <Link href="/" className="btn btn-outline">
          Retour à l’accueil
        </Link>
      </>
    );
  }

  if (fait && DONE[fait]) {
    return (
      <>
        <h1 className="text-4xl leading-tight">C’est fait</h1>
        <p className="text-lg text-body">{DONE[fait]} Merci de nous avoir suivis jusqu’ici.</p>
        <Link href="/" className="btn btn-outline">
          Retour à l’accueil
        </Link>
      </>
    );
  }

  return (
    <>
      <h1 className="text-4xl leading-tight">Ne plus recevoir nos messages</h1>
      <p className="text-lg text-body">Choisissez ce que vous ne souhaitez plus recevoir de la part d’E-G Création.</p>
      <div className="flex flex-col gap-3">
        {[
          ...(contact.email ? [["email", "Ne plus recevoir les e-mails"]] : []),
          ...(contact.phone ? [["sms", "Ne plus recevoir les SMS"]] : []),
          ...(contact.email && contact.phone ? [["tout", "Ni e-mails ni SMS"]] : []),
        ].map(([channel, label], i) => (
          <form key={channel} action={unsubscribeAction}>
            <input type="hidden" name="token" value={token} />
            <input type="hidden" name="channel" value={channel} />
            <button type="submit" className={`btn w-full ${i === 0 ? "btn-ink" : "btn-outline"}`}>
              {label}
            </button>
          </form>
        ))}
      </div>
    </>
  );
}
