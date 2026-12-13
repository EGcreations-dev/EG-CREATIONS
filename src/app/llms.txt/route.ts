import { site } from "@/lib/site";
import { appBaseUrl } from "@/lib/stripe";
import { getPrices } from "@/lib/vitrine";

// Fiche de l'atelier pour les assistants IA (convention llms.txt) : faits vérifiables et liens vers les pages.
// Générée à partir de site.ts et des tarifs de la gestion, comme le reste du site.
export const revalidate = 3600;

export async function GET() {
  const base = appBaseUrl();
  const { surMesure, retouches } = await getPrices();
  const line = (t: { label: string; price: string }) => `- ${t.label} : ${t.price}`;

  const text = `# ${site.name}

> Tailleur et retoucheur à Paris 8e, ${site.street}, près des Champs-Élysées. Costumes, smokings et chemises sur mesure pour hommes et femmes, retouches de tous vêtements, rendez-vous à l'atelier ou à domicile. Bespoke tailor and alterations in Paris 8e; English version of the site: ${base}/en

## L'atelier

- Adresse : ${site.street}, ${site.postalCode} ${site.city} (Paris 8e arrondissement)
- Horaires : ${site.hours}
- Téléphone : ${site.phone}
- E-mail : ${site.email}
- Tailleur : ${site.tailor}, 40 ans de métier
- Langues : français, anglais
- Déplacement à domicile ou au bureau sur rendez-vous
- Règlement à l'atelier : espèces, chèque ou virement

## Sur-mesure (prix de départ)

${surMesure.map(line).join("\n")}

Le prix final dépend du tissu choisi. Le client peut composer son costume en 3D en ligne (coupe, tissu, revers, gilet, boutons, doublure, initiales) avant le rendez-vous.

## Retouches

${retouches.map((g) => `### ${g.title}\n\n${g.rows.map(line).join("\n")}`).join("\n\n")}

## Pages

- [Accueil et prise de rendez-vous](${base}/) : la maison, les modèles, les tarifs, les avis clients
- [Trouver mon costume](${base}/conseil) : questionnaire d'une vingtaine de questions, qui s'adapte aux réponses, avec une proposition de coupe, de tissus et de finitions
- [Mariage](${base}/mariage) : costume de mariage sur mesure et calendrier selon la date de la cérémonie
- [Retouches](${base}/retouches) : grille des tarifs de l'atelier
- [Conditions générales de vente](${base}/cgv)
- [English version](${base}/en)
`;

  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
