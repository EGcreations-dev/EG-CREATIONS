import type { Metadata } from "next";
import { PageShell, Prose } from "@/components/site/PageShell";
import { alternates, type Lang } from "@/lib/i18n";
import { site } from "@/lib/site";

const META = {
  fr: { title: "Politique de confidentialité", eyebrow: "Vos données" },
  en: { title: "Privacy policy", eyebrow: "Your data" },
};

export function confidentialiteMetadata(lang: Lang): Metadata {
  return { title: META[lang].title, alternates: alternates(lang, "/confidentialite") };
}

export function ConfidentialitePage({ lang }: { lang: Lang }) {
  return (
    <PageShell lang={lang} eyebrow={META[lang].eyebrow} title={META[lang].title}>
      <Prose>{lang === "en" ? <English /> : <French />}</Prose>
    </PageShell>
  );
}

function French() {
  return (
    <>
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
    </>
  );
}

function English() {
  return (
    <>
      <p>
        {site.name} collects only the information needed to welcome you and to make your orders. It is never sold or
        passed on.
      </p>
      <h2>What we collect</h2>
      <ul>
        <li>Appointment requests: name, phone, email, address for home visits, and your message.</li>
        <li>Style questionnaire: your answers, only if you attach them to an appointment request.</li>
        <li>Client account: email address and name, to keep the designs you create in the design studio.</li>
        <li>Client record at the workshop: contact details, measurements, orders and alterations.</li>
      </ul>
      <h2>Why, and for how long</h2>
      <p>
        This data is used to arrange your appointments, make your garments and keep our accounts. Your measurements
        are kept to make your next orders easier, for 3 years after your last order. Invoices are kept for 10 years,
        as the law requires.
      </p>
      <h2>Our service providers</h2>
      <p>
        Site hosting: Vercel. Database: Neon. Account sign-in: Auth0. Email delivery: Resend. They act on our
        instructions and in compliance with the GDPR.
      </p>
      <h2>Your rights</h2>
      <p>
        You may ask to see, correct or delete your data, including your measurements, by writing to{" "}
        <a className="link" href={`mailto:${site.email}`}>{site.email}</a>. You may also lodge a complaint with the
        CNIL, the French data protection authority (cnil.fr).
      </p>
      <h2>Cookies</h2>
      <p>
        This site uses only the cookies it needs to work (signing in to your account). No advertising or audience
        measurement cookies are set.
      </p>
    </>
  );
}
