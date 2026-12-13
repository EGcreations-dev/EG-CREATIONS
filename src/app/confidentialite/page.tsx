import type { Metadata } from "next";
import { PageShell, Prose } from "@/components/site/PageShell";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Politique de confidentialité" };

export default function ConfidentialitePage() {
  return (
    <PageShell eyebrow="Vos données" title="Politique de confidentialité">
      <Prose>
        <p>
          {site.name} recueille uniquement les informations utiles pour vous recevoir et réaliser vos commandes. Elles
          ne sont ni vendues ni cédées.
        </p>
        <h2>Ce que nous recueillons</h2>
        <ul>
          <li>Demande de rendez-vous : nom, téléphone, e-mail, adresse en cas de déplacement à domicile, votre message.</li>
          <li>Questionnaire conseil : vos réponses, seulement si vous les joignez à une demande de rendez-vous.</li>
          <li>Compte client : adresse e-mail et nom, pour garder vos créations de l'atelier de création.</li>
          <li>Fiche client à l'atelier : coordonnées, mensurations, commandes et retouches.</li>
        </ul>
        <h2>Pourquoi, et pendant combien de temps</h2>
        <p>
          Ces données servent à organiser vos rendez-vous, confectionner vos vêtements et tenir notre comptabilité. Les
          mensurations sont conservées pour faciliter vos commandes suivantes, pendant
          3 ans après votre dernière commande. Les factures sont conservées 10
          ans, comme la loi l'impose.
        </p>
        <h2>Nos prestataires</h2>
        <p>
          Hébergement du site : Vercel. Base de données : Neon. Connexion aux comptes : Auth0. Envoi des e-mails :
          Resend. Ils agissent sur
          nos instructions et dans le respect du RGPD.
        </p>
        <h2>Vos droits</h2>
        <p>
          Vous pouvez demander à consulter, corriger ou supprimer vos données, y compris vos mensurations, en écrivant
          à <a className="link" href={`mailto:${site.email}`}>{site.email}</a>. Vous pouvez aussi adresser une
          réclamation à la CNIL (cnil.fr).
        </p>
        <h2>Cookies</h2>
        <p>
          Ce site n'utilise que les cookies nécessaires à son fonctionnement (connexion à votre compte). Aucun cookie
          publicitaire ni de mesure d'audience n'est déposé.
        </p>
      </Prose>
    </PageShell>
  );
}
