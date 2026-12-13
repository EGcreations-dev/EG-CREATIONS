import type { Metadata } from "next";
import { PageShell, Prose } from "@/components/site/PageShell";
import { alternates, type Lang } from "@/lib/i18n";
import { site } from "@/lib/site";

const META = {
  fr: { title: "Mentions légales", eyebrow: "Informations légales" },
  en: { title: "Legal notice", eyebrow: "Legal information" },
};

export function mentionsLegalesMetadata(lang: Lang): Metadata {
  return { title: META[lang].title, alternates: alternates(lang, "/mentions-legales") };
}

// Les passages surlignés (<mark>) attendent les identifiants de l'entreprise, que seul le client peut fournir.
export function MentionsLegalesPage({ lang }: { lang: Lang }) {
  return (
    <PageShell lang={lang} eyebrow={META[lang].eyebrow} title={META[lang].title}>
      <Prose>{lang === "en" ? <English /> : <French />}</Prose>
    </PageShell>
  );
}

function French() {
  return (
    <>
      <h2>Éditeur du site</h2>
      <p>
        {site.name}, entreprise de tailleur sur mesure exploitée par <mark>nom de l'exploitant et forme juridique</mark>
        <br />
        {site.street}, {site.postalCode} {site.city}
        <br />
        SIRET : <mark>à compléter</mark>. Numéro de TVA intracommunautaire : <mark>à compléter</mark>
        <br />
        Téléphone : {site.phone}. E-mail : {site.email}
        <br />
        Directeur de la publication : l'exploitant de {site.name}
      </p>
      <h2>Hébergement</h2>
      <p>
        Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, États-Unis. Contact : vercel.com/contact.
        <br />
        Base de données : Neon Inc., San Francisco, États-Unis (neon.tech).
      </p>
      <h2>Propriété intellectuelle</h2>
      <p>
        Les textes, photographies et créations présentés sur ce site appartiennent à {site.name} ou à leurs auteurs.
        Toute reproduction sans accord écrit est interdite.
      </p>
      <h2>Médiation de la consommation</h2>
      <p>
        En cas de litige, vous pouvez recourir gratuitement à un médiateur de la consommation :{" "}
        <mark>nom et coordonnées du médiateur à compléter</mark>.
      </p>
    </>
  );
}

function English() {
  return (
    <>
      <h2>Site publisher</h2>
      <p>
        {site.name}, a bespoke tailoring business operated by <mark>name of the operator and legal form</mark>
        <br />
        {site.street}, {site.postalCode} {site.city}, France
        <br />
        SIRET: <mark>to be completed</mark>. EU VAT number: <mark>to be completed</mark>
        <br />
        Phone: {site.phone}. Email: {site.email}
        <br />
        Publication director: the operator of {site.name}
      </p>
      <h2>Hosting</h2>
      <p>
        Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, United States. Contact: vercel.com/contact.
        <br />
        Database: Neon Inc., San Francisco, United States (neon.tech).
      </p>
      <h2>Intellectual property</h2>
      <p>
        The texts, photographs and designs shown on this site belong to {site.name} or to their authors. Any
        reproduction without written consent is prohibited.
      </p>
      <h2>Consumer mediation</h2>
      <p>
        In the event of a dispute, you may refer the matter free of charge to a consumer mediator:{" "}
        <mark>name and contact details of the mediator to be completed</mark>.
      </p>
    </>
  );
}
