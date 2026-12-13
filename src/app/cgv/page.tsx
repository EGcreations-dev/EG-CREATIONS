import type { Metadata } from "next";
import { PageShell, Prose } from "@/components/site/PageShell";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Conditions générales de vente" };

// Projet de CGV : à faire relire par un juriste avant mise en ligne. Durées et acompte à confirmer par le client.
export default function CgvPage() {
  return (
    <PageShell eyebrow="Informations légales" title="Conditions générales de vente">
      <Prose>
        <p>
          Les présentes conditions s'appliquent aux vêtements sur mesure et aux retouches réalisés par {site.name},{" "}
          {site.street}, {site.postalCode} {site.city}.
        </p>
        <h2>Commande</h2>
        <p>
          La commande d'un vêtement sur mesure est conclue à l'issue du premier rendez-vous, après le choix du tissu et
          des finitions et la prise de vos mesures. Un récapitulatif vous est remis. Les créations composées sur le site
          et les propositions du questionnaire conseil sont des aides à la décision : elles ne constituent pas une
          commande.
        </p>
        <h2>Prix</h2>
        <p>
          Les prix sont indiqués en euros, toutes taxes comprises. Le prix d'un vêtement sur mesure dépend du tissu
          choisi ; il est fixé au moment de la commande. Les ajustements décidés à l'essayage sont compris.
        </p>
        <h2>Acompte et paiement</h2>
        <p>
          Un acompte de 50 % du prix est demandé à la commande. Il s'agit d'un acompte et non
          d'arrhes : la commande engage définitivement les deux parties. Le solde est réglé à la livraison. L'acompte
          et le solde se règlent à l'atelier, en espèces, par chèque ou par virement.
        </p>
        <p>
          Lorsque la commande est conclue à votre domicile ou sur votre lieu de travail, aucun paiement n'est encaissé
          avant un délai de sept jours, conformément à la loi.
        </p>
        <h2>Absence de droit de rétractation</h2>
        <p>
          Les vêtements confectionnés à vos mesures et selon vos choix sont des biens nettement personnalisés.
          Conformément à l'article L221-28 du Code de la consommation, ils ne peuvent pas faire l'objet d'un droit de
          rétractation.
        </p>
        <h2>Délais</h2>
        <p>
          Le délai de confection est indiqué à la commande : il est habituellement de 4 à 6 semaines. Si une date vous
          est impérative (mariage, cérémonie), signalez-la dès le premier rendez-vous.
        </p>
        <h2>Retouches</h2>
        <p>
          Le prix et la date de remise sont indiqués au dépôt du vêtement. Les vêtements non retirés sont conservés
          3 mois à compter de la date de remise prévue.
        </p>
        <h2>Garanties</h2>
        <p>
          Vous bénéficiez de la garantie légale de conformité (articles L217-3 et suivants du Code de la consommation)
          et de la garantie des vices cachés (articles 1641 et suivants du Code civil).
        </p>
        <h2>Litiges</h2>
        <p>
          En cas de désaccord, contactez d'abord l'atelier : {site.phone}, {site.email}. À défaut de solution, vous
          pouvez saisir gratuitement le médiateur de la consommation : <mark>nom et coordonnées du médiateur</mark>. Le droit
          français s'applique.
        </p>
      </Prose>
    </PageShell>
  );
}
