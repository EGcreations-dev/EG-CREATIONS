import type { Metadata } from "next";
import { PageShell, Prose } from "@/components/site/PageShell";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Mentions légales" };

// Les passages surlignés (<mark>) attendent les identifiants de l'entreprise, que seul le client peut fournir.
export default function MentionsLegalesPage() {
  return (
    <PageShell eyebrow="Informations légales" title="Mentions légales">
      <Prose>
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
      </Prose>
    </PageShell>
  );
}
