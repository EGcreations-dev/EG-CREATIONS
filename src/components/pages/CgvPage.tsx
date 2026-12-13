import type { Metadata } from "next";
import { PageShell, Prose } from "@/components/site/PageShell";
import { alternates, type Lang } from "@/lib/i18n";
import { site } from "@/lib/site";

const META = {
  fr: { title: "Conditions générales de vente", eyebrow: "Informations légales" },
  en: { title: "Terms of sale", eyebrow: "Legal information" },
};

export function cgvMetadata(lang: Lang): Metadata {
  return { title: META[lang].title, alternates: alternates(lang, "/cgv") };
}

// Projet de CGV : à faire relire par un juriste avant mise en ligne. Durées et acompte à confirmer par le client.
// La version anglaise est une traduction de courtoisie : la version française fait foi.
export function CgvPage({ lang }: { lang: Lang }) {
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
    </>
  );
}

function English() {
  return (
    <>
      <p>
        These terms apply to the bespoke garments and alterations made by {site.name}, {site.street},{" "}
        {site.postalCode} {site.city}. This English version is a courtesy translation: the French version prevails.
      </p>
      <h2>Orders</h2>
      <p>
        An order for a bespoke garment is placed at the end of the first appointment, once the cloth and finishes have
        been chosen and your measurements taken. You are given a summary. Designs composed on the site and the
        suggestions of the style questionnaire are aids to your decision: they do not constitute an order.
      </p>
      <h2>Prices</h2>
      <p>
        Prices are shown in euros, including all taxes. The price of a bespoke garment depends on the cloth chosen; it
        is set when the order is placed. Adjustments decided at the fitting are included.
      </p>
      <h2>Deposit and settlement</h2>
      <p>
        A deposit of 50% of the price is requested when the order is placed. It is a binding deposit (acompte), not a
        refundable one (arrhes): the order is final for both parties. The balance is settled on delivery. The deposit
        and the balance are settled at the workshop, in cash, by cheque or by bank transfer.
      </p>
      <p>
        When the order is placed at your home or your place of work, nothing is collected before a period of seven
        days has passed, as the law requires.
      </p>
      <h2>No right of withdrawal</h2>
      <p>
        Garments made to your measurements and to your specifications are clearly personalised goods. Under article
        L221-28 of the French Consumer Code, they are not subject to a right of withdrawal.
      </p>
      <h2>Lead times</h2>
      <p>
        The making time is given when you order: it is usually 4 to 6 weeks. If a date matters to you (a wedding, a
        ceremony), please mention it at the first appointment.
      </p>
      <h2>Alterations</h2>
      <p>
        The price and the date the garment will be ready are given when you bring it in. Garments not collected are
        kept for 3 months from the planned date.
      </p>
      <h2>Guarantees</h2>
      <p>
        You benefit from the legal guarantee of conformity (articles L217-3 and following of the French Consumer Code)
        and the guarantee against hidden defects (articles 1641 and following of the French Civil Code).
      </p>
      <h2>Disputes</h2>
      <p>
        In the event of a disagreement, please contact the workshop first: {site.phone}, {site.email}. If no solution
        is found, you may refer the matter free of charge to the consumer mediator:{" "}
        <mark>name and contact details of the mediator</mark>. French law applies.
      </p>
    </>
  );
}
