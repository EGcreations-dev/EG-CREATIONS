import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Acompte reçu" };

// Page d'accueil après paiement : elle ne crédite rien, seul le webhook Stripe fait foi.
export default function ThanksPage() {
  return (
    <>
      <p className="eyebrow text-slate">Paiement</p>
      <h1 className="text-4xl leading-tight sm:text-5xl">
        Merci, votre acompte est <em>bien reçu</em>
      </h1>
      <p className="text-lg text-body">
        Votre commande sur mesure est lancée. L'atelier vous confirme la suite par téléphone ou e-mail, et Stripe vous
        envoie le reçu de votre paiement.
      </p>
      <Link href="/" className="btn btn-ink">
        Retour à l'accueil
      </Link>
    </>
  );
}
