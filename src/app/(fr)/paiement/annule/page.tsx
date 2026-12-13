import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Paiement interrompu" };

export default function CancelledPage() {
  return (
    <>
      <p className="eyebrow text-slate">Paiement</p>
      <h1 className="text-4xl leading-tight sm:text-5xl">Le paiement n'a pas abouti</h1>
      <p className="text-lg text-body">
        Aucun montant n'a été prélevé. Le lien que l'atelier vous a envoyé reste utilisable : vous pouvez le rouvrir
        quand vous le souhaitez. Une question ? Appelez l'atelier au{" "}
        <a href={site.phoneHref} className="link whitespace-nowrap">
          {site.phone}
        </a>
        .
      </p>
      <Link href="/" className="btn btn-outline">
        Retour à l'accueil
      </Link>
    </>
  );
}
