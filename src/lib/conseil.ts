// Questionnaire conseil : un parcours qui s'adapte aux réponses (une vingtaine de questions selon le profil),
// en 5 thèmes, puis une proposition expliquée. La proposition oriente le client ; le tailleur l'affine au rendez-vous.
// Module partagé navigateur / serveur.
import { patternKind } from "./constants";
import type { Lang } from "./i18n";

type Effect = {
  formal?: number;
  light?: number;
  bold?: number;
  /** Votes pour un choix, sous la forme "axe:valeur" (ex. "cut:croise"). Un "-" devant retire un vote. */
  votes?: string[];
};

/** `detail` : précision affichée sous le libellé ; `why` : raison reprise dans la proposition. */
export type Option = { id: string; label: string; detail?: string; fx?: Effect; why?: string };
/**
 * `when` : la question n'apparaît que si chaque réponse citée fait partie des valeurs données
 * (ex. { occasion: ["marie"] }). `hint` : phrase d'accompagnement sous la question.
 */
export type Question = { id: string; label: string; hint?: string; when?: Record<string, string[]>; options: Option[] };
export type Theme = { id: string; title: string; intro: string; questions: Question[] };

const CEREMONIES = ["marie", "proche", "invite", "soiree"];

export const THEMES: Theme[] = [
  {
    id: "occasion",
    title: "Votre projet",
    intro: "Commençons par ce que ce costume va vivre.",
    questions: [
      {
        id: "sexe",
        label: "Ce costume est pour…",
        options: [
          { id: "homme", label: "Un homme" },
          { id: "femme", label: "Une femme", detail: "Tailleur pantalon ou tailleur jupe" },
        ],
      },
      {
        id: "occasion",
        label: "Pour quelle occasion ?",
        hint: "Les questions suivantes dépendent de votre réponse.",
        options: [
          { id: "marie", label: "Mon mariage", fx: { formal: 2, bold: 1, votes: ["family:ceremonie", "lapel:pointe"] }, why: "Pour votre mariage, on cherche une pièce habillée, qui vous distingue des invités sans vous déguiser." },
          { id: "proche", label: "Le mariage d'un proche", detail: "Témoin, parent, membre de la famille", fx: { formal: 2, votes: ["family:ceremonie", "tone:blue"] } },
          { id: "invite", label: "Une cérémonie où je suis invité", detail: "Mariage, baptême, communion, fête de famille", fx: { formal: 1, votes: ["family:laine", "tone:blue"] }, why: "Invité à une cérémonie : une tenue soignée que vous reporterez ensuite facilement." },
          { id: "travail", label: "Le travail au quotidien", fx: { formal: 1, bold: -1, votes: ["family:laine", "cut:droit", "pattern:uni"] }, why: "Pour le travail, la priorité va à un costume sobre, qui tient la journée et se porte souvent." },
          { id: "entretien", label: "Un entretien, une prise de poste", fx: { formal: 1, bold: -1, votes: ["family:laine", "cut:droit", "pattern:uni", "tone:blue"] }, why: "Pour un entretien ou une prise de poste, un costume impeccable et sans fantaisie inspire confiance." },
          { id: "soiree", label: "Une soirée habillée, un gala", fx: { formal: 2, votes: ["cut:smoking", "cut:smoking", "lapel:chale", "neck:noeud", "tone:dark"] }, why: "Pour une soirée habillée, le smoking reste la référence." },
          { id: "plaisir", label: "Le plaisir de bien m'habiller", fx: { formal: -1, bold: 1 }, why: "Sans contrainte d'occasion, on peut se permettre un tissu avec plus de caractère." },
        ],
      },
      // Mariage du client
      {
        id: "delai",
        label: "Dans combien de temps a lieu le mariage ?",
        hint: "La confection demande 4 à 6 semaines, essayages compris.",
        when: { occasion: ["marie"] },
        options: [
          { id: "urgent", label: "Moins de deux mois", why: "Le mariage approche : prenez rendez-vous rapidement, la confection demande 4 à 6 semaines." },
          { id: "ideal", label: "Entre deux et six mois", why: "Vous êtes dans les temps : deux essayages laissent le temps d'ajuster chaque détail." },
          { id: "large", label: "Plus de six mois", why: "Vous avez le temps de choisir votre tissu sans hâte, et même de le faire venir." },
        ],
      },
      {
        id: "moment",
        label: "La cérémonie a lieu…",
        when: { occasion: ["marie"] },
        options: [
          { id: "jour-dehors", label: "En journée, en plein air", detail: "Jardin, domaine, bord de mer", fx: { light: 1, votes: ["tone:light", "tone:blue"] } },
          { id: "jour-dedans", label: "En journée, à la mairie ou à l'église", fx: { formal: 1, votes: ["family:laine", "tone:blue"] } },
          { id: "soir", label: "Le soir, avec une réception habillée", fx: { formal: 2, votes: ["cut:smoking", "cut:smoking", "tone:dark"] }, why: "Une cérémonie du soir permet le smoking, la tenue la plus habillée qui soit." },
          { id: "longue", label: "Du matin jusqu'au bout de la nuit", fx: { votes: ["cut:croise"] }, why: "Pour une très longue journée, une coupe qui reste nette du matin au soir, sans que vous ayez à y penser." },
        ],
      },
      {
        id: "ambiance",
        label: "L'esprit de votre mariage ?",
        when: { occasion: ["marie"] },
        options: [
          { id: "champetre", label: "Champêtre, bohème", fx: { formal: -1, light: 1, votes: ["family:lin", "tone:light", "lapel:crante"] }, why: "Un mariage champêtre appelle des tons clairs et une matière qui respire." },
          { id: "classique", label: "Classique et élégant", fx: { formal: 1, votes: ["tone:blue", "pattern:uni"] } },
          { id: "chic", label: "Très habillé, tenue de soirée", fx: { formal: 2, votes: ["cut:smoking", "lapel:chale", "neck:noeud"] } },
          { id: "soleil", label: "À l'étranger, au soleil", fx: { light: 2, votes: ["family:lin", "tone:light"] }, why: "Au soleil, un tissu léger vous gardera frais toute la journée." },
        ],
      },
      // Mariage d'un proche
      {
        id: "role",
        label: "Votre place ce jour-là ?",
        when: { occasion: ["proche"] },
        options: [
          { id: "temoin", label: "Témoin", fx: { bold: 1 } },
          { id: "parent", label: "Père ou mère des mariés", fx: { formal: 1, bold: -1, votes: ["tone:dark", "pattern:uni"] }, why: "Parent des mariés : une élégance sobre, qui accompagne sans voler la vedette." },
          { id: "famille", label: "Frère, sœur ou proche de la famille" },
        ],
      },
      {
        id: "accord",
        label: "Faut-il vous accorder avec le marié ?",
        when: { occasion: ["proche"] },
        options: [
          { id: "assortis", label: "Oui, nous porterons tous le même tissu", why: "Pour un cortège assorti, Eric peut habiller le marié et ses témoins dans le même tissu : venez ensemble au rendez-vous." },
          { id: "couleur", label: "Juste la même couleur", fx: { votes: ["pattern:uni"] } },
          { id: "libre", label: "Non, je suis libre" },
        ],
      },
      // Invitation, soirée
      {
        id: "carton",
        label: "L'invitation précise-t-elle une tenue ?",
        when: { occasion: ["invite", "soiree"] },
        options: [
          { id: "ville", label: "Tenue de ville" },
          { id: "cocktail", label: "Tenue de cocktail", fx: { formal: 1, bold: 1 } },
          { id: "blacktie", label: "Smoking exigé (black tie)", fx: { formal: 2, votes: ["cut:smoking", "cut:smoking", "cut:smoking", "neck:noeud"] }, why: "Le carton demande le smoking : c'est le code le plus strict, on le respecte à la lettre." },
          { id: "rien", label: "Rien de précisé" },
        ],
      },
      // Plaisir
      {
        id: "envie",
        label: "Qu'est-ce qui vous ferait plaisir ?",
        when: { occasion: ["plaisir"] },
        options: [
          { id: "piece", label: "Une pièce forte, qui se remarque", fx: { bold: 2 } },
          { id: "parfait", label: "Le classique parfait, qui me manque encore", fx: { bold: -1, votes: ["pattern:uni", "tone:blue"] } },
          { id: "veste", label: "Une veste à porter avec un jean", fx: { formal: -1, votes: ["cut:blazer", "cut:blazer", "neck:ouvert"] }, why: "Une veste seule se porte avec un jean comme avec un pantalon de flanelle : c'est la pièce la plus polyvalente." },
        ],
      },
      {
        id: "saison",
        label: "À quelle saison le porterez-vous surtout ?",
        options: [
          { id: "ete", label: "Printemps et été", fx: { light: 2, votes: ["family:lin", "tone:light"] }, why: "Aux beaux jours, un tissu léger et respirant change tout." },
          { id: "hiver", label: "Automne et hiver", fx: { light: -2, votes: ["family:laine", "tone:dark"] }, why: "Pour la saison froide, une laine plus dense tombe mieux et tient chaud." },
          { id: "annee", label: "Toute l'année", fx: { votes: ["family:laine"] }, why: "Pour un port toute l'année, une laine de poids moyen est le choix sûr." },
        ],
      },
      {
        id: "frequence",
        label: "Combien de fois pensez-vous le porter ?",
        when: { occasion: ["invite", "travail", "entretien", "soiree", "plaisir"] },
        options: [
          { id: "une", label: "Pour une grande occasion", fx: { bold: 1 } },
          { id: "parfois", label: "Quelques fois par an" },
          { id: "semaine", label: "Chaque semaine", fx: { bold: -1, votes: ["family:laine"] } },
          { id: "quotidien", label: "Presque tous les jours", fx: { bold: -2, votes: ["family:laine", "pattern:uni"] }, why: "Porté presque tous les jours, il doit être résistant et facile à associer." },
        ],
      },
    ],
  },
  {
    id: "activite",
    title: "Votre quotidien",
    intro: "Votre quotidien décide autant que vos goûts.",
    questions: [
      {
        id: "code",
        label: "Quel est le code vestimentaire de votre métier ?",
        when: { occasion: ["travail", "entretien"] },
        options: [
          { id: "strict", label: "Très formel", detail: "Finance, droit, direction", fx: { formal: 2, bold: -1, votes: ["tone:dark", "pattern:uni"] }, why: "Dans un milieu très formel, les tons sombres et unis sont attendus." },
          { id: "business", label: "Costume courant, sans rigidité", detail: "Conseil, commerce, immobilier", fx: { formal: 1, votes: ["tone:blue"] } },
          { id: "creatif", label: "Libre ou créatif", detail: "Communication, mode, création", fx: { formal: -1, bold: 1, votes: ["cut:blazer"] }, why: "Dans un métier sans code strict, une veste qui se porte aussi dépareillée vous servira plus." },
          { id: "public", label: "Au contact du public", detail: "Hôtellerie, restauration, accueil", fx: { formal: 1, votes: ["tone:dark", "family:laine"] }, why: "Au contact du public toute la journée, il faut une laine résistante qui garde sa tenue." },
        ],
      },
      {
        id: "voyage",
        label: "Vous déplacez-vous souvent avec votre costume ?",
        when: { occasion: ["travail", "entretien"] },
        options: [
          { id: "souvent", label: "Oui, train et avion régulièrement", fx: { votes: ["family:laine", "-family:lin"] }, why: "En déplacement, la laine se froisse bien moins que le lin." },
          { id: "parfois", label: "De temps en temps" },
          { id: "rarement", label: "Rarement" },
        ],
      },
      {
        id: "journee",
        label: "Comment se passe votre journée en costume ?",
        when: { occasion: ["travail", "entretien"] },
        options: [
          { id: "assis", label: "Surtout assis", fx: { votes: ["cut:droit"] }, why: "Assis une bonne partie du temps, une veste droite reste plus confortable qu'un croisé." },
          { id: "debout", label: "Debout, en représentation", fx: { votes: ["cut:croise"] }, why: "Debout et en représentation, le croisé donne de la prestance." },
          { id: "mixte", label: "Un peu des deux" },
        ],
      },
      {
        id: "apres",
        label: "Et après ce jour-là ?",
        hint: "Un costume sur mesure se garde des années : autant qu'il serve.",
        when: { occasion: CEREMONIES },
        options: [
          { id: "travail", label: "Je le porterai aussi au travail", fx: { bold: -1, votes: ["pattern:uni", "tone:blue", "-cut:smoking"] }, why: "Vous voulez le reporter au travail : on reste sur un tissu sobre, qui ne fait pas « costume de cérémonie »." },
          { id: "soirees", label: "Pour d'autres soirées et cérémonies" },
          { id: "separes", label: "Veste et pantalon, chacun de leur côté", fx: { votes: ["pattern:uni", "cut:droit"] }, why: "Pour porter veste et pantalon séparément, un uni s'associe avec tout." },
          { id: "unique", label: "Non, il est pour ce jour-là", fx: { bold: 1 } },
        ],
      },
      {
        id: "temperature",
        label: "Côté température, vous êtes plutôt…",
        options: [
          { id: "chaud", label: "Vite trop chaud", fx: { light: 2 }, why: "Vous avez vite chaud : on privilégie les tissus légers." },
          { id: "neutre", label: "Ni l'un ni l'autre" },
          { id: "froid", label: "Frileux", fx: { light: -2 } },
        ],
      },
    ],
  },
  {
    id: "style",
    title: "Votre style",
    intro: "Aucune bonne ou mauvaise réponse : dites ce qui vous ressemble.",
    questions: [
      {
        id: "temperament",
        label: "Comment aimez-vous être habillé ?",
        options: [
          { id: "discret", label: "Discret, sans faute", fx: { bold: -2 } },
          { id: "classique", label: "Élégant et classique", fx: { bold: -1 } },
          { id: "affirme", label: "Avec une touche personnelle", fx: { bold: 1 } },
          { id: "remarque", label: "J'aime qu'on me remarque", fx: { bold: 2 }, why: "Vous aimez être remarqué : on ose la couleur ou le motif." },
        ],
      },
      {
        id: "couleurs",
        label: "Vers quelles couleurs allez-vous naturellement ?",
        options: [
          { id: "bleus", label: "Les bleus", detail: "Du marine au bleu nuit", fx: { votes: ["tone:blue", "tone:blue"] } },
          { id: "gris", label: "Les gris", detail: "Du gris perle à l'anthracite", fx: { votes: ["tone:dark", "tone:dark", "pattern:uni"] } },
          { id: "sombres", label: "Le noir et les tons très sombres", fx: { formal: 1, votes: ["tone:dark", "tone:dark"] } },
          { id: "clairs", label: "Les tons clairs et naturels", detail: "Beige, sable, crème", fx: { light: 1, votes: ["tone:light", "tone:light"] } },
          { id: "profonds", label: "Les tons profonds", detail: "Vert bouteille, bordeaux, brun", fx: { bold: 1, votes: ["tone:vivid", "tone:dark"] } },
          { id: "francs", label: "Les couleurs franches", fx: { bold: 2, votes: ["tone:vivid", "tone:vivid"] } },
        ],
      },
      {
        id: "motifs",
        label: "Et les motifs ?",
        options: [
          { id: "uni", label: "Uni", fx: { votes: ["pattern:uni", "pattern:uni"] } },
          { id: "discret", label: "Un motif discret, qui se voit de près", fx: { votes: ["pattern:raye", "pattern:carreaux"] } },
          { id: "rayures", label: "Rayures", detail: "Fines, tennis ou craie", fx: { votes: ["pattern:raye", "pattern:raye", "family:motif"] } },
          { id: "carreaux", label: "Carreaux", detail: "Prince-de-galles, fenêtre", fx: { votes: ["pattern:carreaux", "pattern:carreaux", "family:motif"] } },
          { id: "brode", label: "Brodé ou brocart", fx: { bold: 1, votes: ["pattern:brocart", "pattern:brocart", "family:ceremonie"] } },
          { id: "ouvert", label: "Je me laisse conseiller" },
        ],
      },
      {
        id: "inspiration",
        label: "Quelle allure vous parle le plus ?",
        options: [
          { id: "anglais", label: "Le classique anglais", detail: "Structuré, épaules marquées", fx: { formal: 1, votes: ["cut:droit", "lapel:crante"] } },
          { id: "italien", label: "L'élégance italienne", detail: "Souple, revers généreux", fx: { votes: ["cut:croise", "lapel:pointe"] }, why: "L'allure italienne que vous aimez, c'est le croisé à revers en pointe." },
          { id: "moderne", label: "Moderne et épuré", fx: { votes: ["cut:droit", "lapel:crante", "btn:ton"] } },
          { id: "decontracte", label: "Décontracté chic, sans cravate", fx: { formal: -1, votes: ["cut:blazer", "neck:ouvert"] } },
          { id: "soiree", label: "L'esprit soirée", fx: { votes: ["cut:smoking", "lapel:chale"] } },
        ],
      },
    ],
  },
  {
    id: "silhouette",
    title: "Votre silhouette",
    intro: "Pour orienter la coupe. Les vraies mesures sont prises à l'atelier, en 17 points.",
    questions: [
      {
        id: "coupe",
        label: "Vous préférez…",
        when: { sexe: ["femme"] },
        options: [
          { id: "pantalon", label: "Un tailleur pantalon" },
          { id: "jupe", label: "Un tailleur jupe" },
          { id: "deux", label: "Les deux, avec la même veste", why: "Une veste, un pantalon et une jupe dans le même tissu : trois tenues autour d'une seule pièce maîtresse." },
        ],
      },
      {
        id: "carrure",
        label: "Votre carrure ?",
        options: [
          { id: "fine", label: "Fine", fx: { votes: ["cut:croise"] }, why: "Sur une carrure fine, le croisé étoffe le buste." },
          { id: "standard", label: "Standard" },
          { id: "athletique", label: "Athlétique ou forte", fx: { votes: ["cut:droit", "lapel:pointe"] }, why: "Sur une carrure marquée, une veste droite allonge la ligne." },
        ],
      },
      {
        id: "taille",
        label: "Votre taille ?",
        when: { sexe: ["homme"] },
        options: [
          { id: "petit", label: "Moins de 1,72 m", fx: { votes: ["pattern:raye", "cut:droit"] }, why: "Les lignes verticales et la veste droite allongent la silhouette." },
          { id: "moyen", label: "Entre 1,72 m et 1,85 m" },
          { id: "grand", label: "Plus de 1,85 m", fx: { votes: ["pattern:carreaux", "cut:croise"] } },
        ],
      },
      {
        id: "taille_f",
        label: "Votre taille ?",
        when: { sexe: ["femme"] },
        options: [
          { id: "petite", label: "Moins de 1,60 m", fx: { votes: ["pattern:raye", "cut:droit"] }, why: "Les lignes verticales et la veste droite allongent la silhouette." },
          { id: "moyenne", label: "Entre 1,60 m et 1,72 m" },
          { id: "grande", label: "Plus de 1,72 m", fx: { votes: ["pattern:carreaux", "cut:croise"] } },
        ],
      },
      {
        id: "aisance",
        label: "Comment aimez-vous porter vos vestes ?",
        options: [
          { id: "ajuste", label: "Près du corps" },
          { id: "equilibre", label: "Ni serré ni ample" },
          { id: "aise", label: "Avec de l'aisance" },
        ],
      },
    ],
  },
  {
    id: "finitions",
    title: "Les finitions",
    intro: "Les détails qui font que ce costume est le vôtre.",
    questions: [
      {
        id: "col",
        label: "Au col, vous portez…",
        when: { sexe: ["homme"] },
        options: [
          { id: "cravate", label: "Une cravate", fx: { votes: ["neck:cravate", "neck:cravate"] } },
          { id: "noeud", label: "Un nœud papillon", fx: { votes: ["neck:noeud", "neck:noeud"] } },
          { id: "ouvert", label: "Le col ouvert", fx: { formal: -1, votes: ["neck:ouvert", "neck:ouvert"] } },
        ],
      },
      {
        id: "dessous",
        label: "Sous la veste, vous portez…",
        when: { sexe: ["femme"] },
        options: [
          { id: "chemise", label: "Une chemise à col", fx: { votes: ["neck:ouvert", "neck:ouvert"] } },
          { id: "lavalliere", label: "Un chemisier à lavallière", fx: { bold: 1, votes: ["neck:ouvert", "neck:ouvert"] } },
          { id: "top", label: "Un top ou un col rond", fx: { formal: -1, votes: ["neck:ouvert", "neck:ouvert"] } },
        ],
      },
      {
        id: "details",
        label: "Les détails, vous les voulez…",
        options: [
          { id: "discrets", label: "Discrets", detail: "Boutons en corne, doublure sobre", fx: { votes: ["btn:corne", "lining:sobre"] } },
          { id: "pres", label: "Visibles seulement de près", detail: "Boutons en nacre, doublure de couleur", fx: { votes: ["btn:nacre", "lining:vive"] }, why: "Une doublure de couleur : le détail que vous seul connaissez." },
          { id: "visibles", label: "Qui se remarquent", detail: "Boutons dorés, doublure vive", fx: { bold: 1, votes: ["btn:dore", "lining:vive"] } },
        ],
      },
      {
        id: "garderobe",
        label: "Où en est votre garde-robe ?",
        options: [
          { id: "premier", label: "C'est mon premier costume sur mesure", fx: { bold: -1, votes: ["pattern:uni", "tone:blue"] }, why: "Pour une première pièce sur mesure, un uni bleu marine ou anthracite se porte partout." },
          { id: "classiques", label: "J'ai déjà les classiques", fx: { bold: 1, votes: ["family:motif"] }, why: "Vous avez déjà les classiques : place à un motif ou une couleur." },
          { id: "unique", label: "Je veux une pièce unique", fx: { bold: 2 } },
        ],
      },
      {
        id: "priorite",
        label: "Votre priorité ?",
        options: [
          { id: "durer", label: "Qu'il dure des années", fx: { bold: -1, votes: ["family:laine"] } },
          { id: "leger", label: "Qu'il soit léger et confortable", fx: { light: 1 } },
          { id: "effet", label: "Qu'il fasse de l'effet", fx: { bold: 1 } },
          { id: "polyvalent", label: "Qu'il aille avec tout", fx: { votes: ["pattern:uni"] } },
        ],
      },
    ],
  },
];

// Version anglaise du questionnaire (/en/conseil). Mêmes identifiants et mêmes effets : seuls les textes
// changent. Les options sont désignées par "question.option", car un même identifiant d'option revient
// dans plusieurs questions ("parfois", "ouvert", "soiree").
const EN: {
  themes: Record<string, { title: string; intro: string }>;
  questions: Record<string, string | [label: string, hint: string]>;
  options: Record<string, [label: string, why?: string, detail?: string]>;
} = {
  themes: {
    occasion: { title: "Your project", intro: "Let us begin with the life this suit will lead." },
    activite: { title: "Your daily life", intro: "Your daily life counts as much as your taste." },
    style: { title: "Your style", intro: "There are no right or wrong answers: tell us what feels like you." },
    silhouette: { title: "Your figure", intro: "To guide the cut. Your actual measurements are taken at the workshop, 17 of them." },
    finitions: { title: "The finishing touches", intro: "The details that make this suit your own." },
  },
  questions: {
    sexe: "This suit is for…",
    occasion: ["What is the occasion?", "The questions that follow depend on your answer."],
    delai: ["How long until the wedding?", "Making the suit takes 4 to 6 weeks, fittings included."],
    moment: "The ceremony takes place…",
    ambiance: "What is the spirit of your wedding?",
    role: "What is your role on the day?",
    accord: "Do you need to match the groom?",
    carton: "Does the invitation specify a dress code?",
    envie: "What would you enjoy?",
    saison: "Which season will you mostly wear it in?",
    frequence: "How often do you expect to wear it?",
    code: "What is the dress code in your line of work?",
    voyage: "Do you often travel in your suit?",
    journee: "What does a day in your suit look like?",
    apres: ["And after the day itself?", "A bespoke suit lasts for years: it may as well be worn."],
    temperature: "When it comes to temperature, you tend to be…",
    temperament: "How do you like to dress?",
    couleurs: "Which colours do you naturally reach for?",
    motifs: "And patterns?",
    inspiration: "Which look speaks to you most?",
    coupe: "You would rather have…",
    carrure: "Your frame?",
    taille: "Your height?",
    taille_f: "Your height?",
    aisance: "How do you like your jackets to fit?",
    col: "At the collar, you wear…",
    dessous: "Under the jacket, you wear…",
    details: "You would like the details to be…",
    garderobe: "Where does your wardrobe stand?",
    priorite: "Your priority?",
  },
  options: {
    "sexe.homme": ["A man"],
    "sexe.femme": ["A woman", undefined, "Trouser suit or skirt suit"],
    "occasion.marie": ["My wedding", "For your wedding, we look for a dressy piece that sets you apart from the guests without feeling like fancy dress."],
    "occasion.proche": ["The wedding of someone close", undefined, "Best man, parent, family member"],
    "occasion.invite": ["A ceremony I am invited to", "As a guest at a ceremony: a well-groomed outfit you will happily wear again afterwards.", "Wedding, christening, communion, family celebration"],
    "occasion.travail": ["Everyday work", "For work, the priority is a sober suit that lasts the day and can be worn often."],
    "occasion.entretien": ["An interview, a new job", "For an interview or a new position, an impeccable suit without frills inspires confidence."],
    "occasion.soiree": ["A formal evening, a gala", "For a formal evening, the dinner suit remains the reference."],
    "occasion.plaisir": ["The pleasure of dressing well", "With no particular occasion to dress for, we can allow a cloth with more character."],
    "delai.urgent": ["Less than two months", "The wedding is close: book an appointment soon, making the suit takes 4 to 6 weeks."],
    "delai.ideal": ["Between two and six months", "You are in good time: two fittings leave room to adjust every detail."],
    "delai.large": ["More than six months", "You have time to choose your cloth at leisure, and even to have it sent for."],
    "moment.jour-dehors": ["During the day, outdoors", undefined, "Garden, country estate, seaside"],
    "moment.jour-dedans": ["During the day, at the town hall or in church"],
    "moment.soir": ["In the evening, with a formal reception", "An evening ceremony allows a dinner suit, the dressiest outfit there is."],
    "moment.longue": ["From morning until late at night", "For a very long day, a cut that stays sharp from morning to night without you having to think about it."],
    "ambiance.champetre": ["Rustic, bohemian", "A country wedding calls for light tones and a cloth that breathes."],
    "ambiance.classique": ["Classic and elegant"],
    "ambiance.chic": ["Very formal, evening dress"],
    "ambiance.soleil": ["Abroad, in the sun", "In the sun, a light cloth will keep you cool all day."],
    "role.temoin": ["Best man or witness"],
    "role.parent": ["Father or mother of the couple", "As a parent of the couple: understated elegance that accompanies without stealing the show."],
    "role.famille": ["Brother, sister or close family"],
    "accord.assortis": ["Yes, we will all wear the same cloth", "For a matching wedding party, Eric can dress the groom and his best men in the same cloth: come to the appointment together."],
    "accord.couleur": ["Just the same colour"],
    "accord.libre": ["No, I am free to choose"],
    "carton.ville": ["Lounge suit"],
    "carton.cocktail": ["Cocktail attire"],
    "carton.blacktie": ["Black tie", "The invitation asks for black tie: it is the strictest code, and we follow it to the letter."],
    "carton.rien": ["Nothing specified"],
    "envie.piece": ["A statement piece that gets noticed"],
    "envie.parfait": ["The perfect classic I am still missing"],
    "envie.veste": ["A jacket to wear with jeans", "A separate jacket works with jeans as well as flannel trousers: it is the most versatile piece there is."],
    "saison.ete": ["Spring and summer", "In the warmer months, a light, breathable cloth makes all the difference."],
    "saison.hiver": ["Autumn and winter", "For the colder months, a denser wool hangs better and keeps you warm."],
    "saison.annee": ["All year round", "For year-round wear, a mid-weight wool is the safe choice."],
    "frequence.une": ["For one special occasion"],
    "frequence.parfois": ["A few times a year"],
    "frequence.semaine": ["Every week"],
    "frequence.quotidien": ["Almost every day", "Worn almost every day, it must be hard-wearing and easy to pair."],
    "code.strict": ["Very formal", "In a very formal setting, dark, plain tones are expected.", "Finance, law, senior management"],
    "code.business": ["A suit as standard, without stiffness", undefined, "Consulting, sales, property"],
    "code.creatif": ["Relaxed or creative", "In a job without a strict code, a jacket that can also be worn as a separate will serve you better.", "Communications, fashion, design"],
    "code.public": ["Facing the public", "Facing the public all day, you need a hard-wearing wool that keeps its shape.", "Hotels, restaurants, front of house"],
    "voyage.souvent": ["Yes, regularly by train and plane", "When travelling, wool creases far less than linen."],
    "voyage.parfois": ["From time to time"],
    "voyage.rarement": ["Rarely"],
    "journee.assis": ["Mostly seated", "Seated for much of the day, a single-breasted jacket is more comfortable than a double-breasted one."],
    "journee.debout": ["On my feet, meeting people", "On your feet and on show, a double-breasted jacket gives you presence."],
    "journee.mixte": ["A bit of both"],
    "apres.travail": ["I will wear it to work as well", "You want to wear it to work afterwards: we stay with a sober cloth that does not look like a ceremony suit."],
    "apres.soirees": ["For other evenings and ceremonies"],
    "apres.separes": ["Jacket and trousers, each on their own", "To wear the jacket and trousers separately, a plain cloth goes with everything."],
    "apres.unique": ["No, it is for that day"],
    "temperature.chaud": ["Quick to feel warm", "You warm up quickly: we favour lighter cloths."],
    "temperature.neutre": ["Neither one nor the other"],
    "temperature.froid": ["Quick to feel the cold"],
    "temperament.discret": ["Understated and faultless"],
    "temperament.classique": ["Elegant and classic"],
    "temperament.affirme": ["With a personal touch"],
    "temperament.remarque": ["I like to be noticed", "You like to be noticed: we can be bolder with colour or pattern."],
    "couleurs.bleus": ["Blues", undefined, "From navy to midnight blue"],
    "couleurs.gris": ["Greys", undefined, "From pearl grey to charcoal"],
    "couleurs.sombres": ["Black and very dark shades"],
    "couleurs.clairs": ["Light, natural tones", undefined, "Beige, sand, cream"],
    "couleurs.profonds": ["Deep tones", undefined, "Bottle green, burgundy, brown"],
    "couleurs.francs": ["Bold colours"],
    "motifs.uni": ["Plain"],
    "motifs.discret": ["A subtle pattern, visible up close"],
    "motifs.rayures": ["Stripes", undefined, "Pinstripe, tennis or chalk"],
    "motifs.carreaux": ["Checks", undefined, "Prince of Wales, windowpane"],
    "motifs.brode": ["Embroidered or brocade"],
    "motifs.ouvert": ["I am happy to be advised"],
    "inspiration.anglais": ["Classic English", undefined, "Structured, defined shoulders"],
    "inspiration.italien": ["Italian elegance", "The Italian look you like calls for a double-breasted jacket with peak lapels.", "Soft, generous lapels"],
    "inspiration.moderne": ["Modern and clean-lined"],
    "inspiration.decontracte": ["Smart casual, no tie"],
    "inspiration.soiree": ["The spirit of the evening"],
    "coupe.pantalon": ["A trouser suit"],
    "coupe.jupe": ["A skirt suit"],
    "coupe.deux": ["Both, with the same jacket", "A jacket, trousers and a skirt in the same cloth: three outfits around a single centrepiece."],
    "carrure.fine": ["Slim", "On a slim frame, a double-breasted jacket fills out the chest."],
    "carrure.standard": ["Average"],
    "carrure.athletique": ["Athletic or broad", "On a strong frame, a single-breasted jacket lengthens the line."],
    "taille.petit": ["Under 1.72 m", "Vertical lines and a single-breasted jacket lengthen the figure."],
    "taille.moyen": ["Between 1.72 m and 1.85 m"],
    "taille.grand": ["Over 1.85 m"],
    "taille_f.petite": ["Under 1.60 m", "Vertical lines and a single-breasted jacket lengthen the figure."],
    "taille_f.moyenne": ["Between 1.60 m and 1.72 m"],
    "taille_f.grande": ["Over 1.72 m"],
    "aisance.ajuste": ["Close to the body"],
    "aisance.equilibre": ["Neither tight nor loose"],
    "aisance.aise": ["With room to move"],
    "col.cravate": ["A tie"],
    "col.noeud": ["A bow tie"],
    "col.ouvert": ["An open collar"],
    "dessous.chemise": ["A collared shirt"],
    "dessous.lavalliere": ["A pussy-bow blouse"],
    "dessous.top": ["A top or a round neck"],
    "details.discrets": ["Discreet", undefined, "Horn buttons, a sober lining"],
    "details.pres": ["Visible only up close", "A coloured lining: the detail only you know about.", "Mother-of-pearl buttons, a coloured lining"],
    "details.visibles": ["Noticeable", undefined, "Gilt buttons, a bright lining"],
    "garderobe.premier": ["This is my first bespoke suit", "For a first bespoke piece, a plain navy or charcoal goes everywhere."],
    "garderobe.classiques": ["I already have the classics", "You already have the classics: time for a pattern or a colour."],
    "garderobe.unique": ["I want a one-of-a-kind piece"],
    "priorite.durer": ["That it lasts for years"],
    "priorite.leger": ["That it is light and comfortable"],
    "priorite.effet": ["That it makes an impression"],
    "priorite.polyvalent": ["That it goes with everything"],
  },
};

/** Thèmes, questions et réponses dans la langue voulue ; un texte anglais manquant retombe sur le français. */
const THEMES_EN: Theme[] = THEMES.map((t) => ({
  ...t,
  title: EN.themes[t.id]?.title ?? t.title,
  intro: EN.themes[t.id]?.intro ?? t.intro,
  questions: t.questions.map((q) => {
    const en = EN.questions[q.id];
    return {
      ...q,
      label: (Array.isArray(en) ? en[0] : en) ?? q.label,
      hint: q.hint && (Array.isArray(en) ? en[1] : q.hint),
      options: q.options.map((o) => {
        const eo = EN.options[`${q.id}.${o.id}`];
        return { ...o, label: eo?.[0] ?? o.label, why: o.why && (eo?.[1] ?? o.why), detail: o.detail && (eo?.[2] ?? o.detail) };
      }),
    };
  }),
}));

export function themesFor(lang: Lang = "fr"): Theme[] {
  return lang === "en" ? THEMES_EN : THEMES;
}

/** La question est-elle posée, vu les réponses déjà données ? */
export function isAsked(q: Question, answers: Answers): boolean {
  return !q.when || Object.entries(q.when).every(([id, values]) => values.includes(answers[id] ?? ""));
}

export const CUTS = { droit: "Droit 2 boutons", croise: "Croisé 6 boutons", smoking: "Smoking", blazer: "Blazer" } as const;
export const LAPELS = { crante: "cranté", pointe: "en pointe", chale: "châle" } as const;
export const BUTTONS = { corne: "corne noire", nacre: "nacre", dore: "métal doré", ton: "ton sur ton" } as const;
export const NECKS = { cravate: "cravate", noeud: "nœud papillon", ouvert: "col ouvert" } as const;
/** Même ordre que les doublures de l'atelier de création. */
export const LININGS = ["bordeaux", "bleu roi", "or", "vert sapin", "ivoire", "noire"] as const;

/** Libellés de la proposition dans chaque langue ; les clés restent celles de l'atelier de création. */
export const PROPOSAL_LABELS = {
  fr: { cuts: CUTS, lapels: LAPELS, buttons: BUTTONS, necks: NECKS, linings: LININGS as readonly string[] },
  en: {
    cuts: { droit: "Single-breasted, two buttons", croise: "Double-breasted, six buttons", smoking: "Dinner suit", blazer: "Blazer" },
    lapels: { crante: "notch", pointe: "peak", chale: "shawl" },
    buttons: { corne: "black horn", nacre: "mother-of-pearl", dore: "gilt metal", ton: "tone on tone" },
    necks: { cravate: "tie", noeud: "bow tie", ouvert: "open collar" },
    linings: ["burgundy", "royal blue", "gold", "forest green", "ivory", "black"] as readonly string[],
  },
} satisfies Record<
  Lang,
  {
    cuts: Record<keyof typeof CUTS, string>;
    lapels: Record<keyof typeof LAPELS, string>;
    buttons: Record<keyof typeof BUTTONS, string>;
    necks: Record<keyof typeof NECKS, string>;
    linings: readonly string[];
  }
>;

export type FabricLite = {
  id: string;
  name: string;
  color: string;
  pattern: string;
  image: string | null;
  family: string;
  gamme: string;
  formal: number;
  light: number;
  bold: number;
};

export type Answers = Record<string, string>;

export type Proposal = {
  sex: "homme" | "femme";
  cut: keyof typeof CUTS;
  lapel: keyof typeof LAPELS;
  btn: keyof typeof BUTTONS;
  neck: keyof typeof NECKS;
  lining: number;
  fabrics: FabricLite[];
  scores: { formal: number; light: number; bold: number };
  reasons: string[];
  /** Lien vers l'atelier de création pré-rempli avec le premier tissu. */
  atelierHref: string;
  /** Texte joint à la demande de rendez-vous, pour le tailleur. */
  note: string;
};

const clamp = (n: number) => Math.max(1, Math.min(5, Math.round(n)));

/** Luminosité perçue d'une couleur hexadécimale, de 0 (noir) à 1 (blanc). */
function luminance(hex: string): number {
  const n = parseInt(hex.replace("#", ""), 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
}

/** Famille de couleur d'un tissu, déduite de son code hexadécimal. */
function tone(hex: string): "dark" | "blue" | "light" | "vivid" {
  const n = parseInt(hex.replace("#", ""), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const sat = max === 0 ? 0 : (max - min) / max;
  if (lum > 0.62) return "light";
  if (b === max && sat > 0.25) return "blue";
  if (sat > 0.45 && lum > 0.2) return "vivid";
  return "dark";
}

/**
 * Proposition à partir des réponses. `lang` ne change que les raisons affichées au client : le compte rendu
 * `note`, joint à la demande de rendez-vous et lu par le tailleur, reste toujours en français.
 */
export function recommend(answers: Answers, fabrics: FabricLite[], lang: Lang = "fr"): Proposal {
  const shown = themesFor(lang);
  let formal = 0;
  let light = 0;
  let bold = 0;
  const votes: Record<string, number> = {};
  const reasons: string[] = [];
  const noteLines: string[] = [];

  for (const [themeIndex, theme] of THEMES.entries()) {
    for (const [questionIndex, q] of theme.questions.entries()) {
      const opt = isAsked(q, answers) ? q.options.find((o) => o.id === answers[q.id]) : undefined;
      if (!opt) continue;
      const shownOpt = shown[themeIndex].questions[questionIndex].options.find((o) => o.id === opt.id);
      noteLines.push(`${q.label} ${opt.label}`);
      formal += opt.fx?.formal ?? 0;
      light += opt.fx?.light ?? 0;
      bold += opt.fx?.bold ?? 0;
      for (const v of opt.fx?.votes ?? []) {
        if (v.startsWith("-")) votes[v.slice(1)] = (votes[v.slice(1)] ?? 0) - 1;
        else votes[v] = (votes[v] ?? 0) + 1;
      }
      if (opt.why) reasons.push(shownOpt?.why ?? opt.why);
    }
  }

  const scores = { formal: clamp(3 + formal / 2), light: clamp(3 + light / 2), bold: clamp(3 + bold / 2) };
  const best = <T extends string>(axis: string, choices: readonly T[], fallback: T): T =>
    choices.reduce((a, c) => ((votes[`${axis}:${c}`] ?? 0) > (votes[`${axis}:${a}`] ?? 0) ? c : a), fallback);

  const cut = best("cut", ["droit", "croise", "smoking", "blazer"] as const, "droit");
  // Le smoking appelle le col châle, le croisé le revers en pointe : ce sont les usages du métier.
  const lapel = cut === "smoking" ? "chale" : cut === "croise" ? "pointe" : best("lapel", ["crante", "pointe"] as const, "crante");
  const btn = best("btn", ["corne", "nacre", "dore", "ton"] as const, "corne");
  const neck = cut === "smoking" ? "noeud" : best("neck", ["cravate", "noeud", "ouvert"] as const, "cravate");
  const vive = (votes["lining:vive"] ?? 0) > (votes["lining:sobre"] ?? 0);
  const lining = vive ? (scores.bold >= 4 ? 2 : 0) : scores.formal >= 4 ? 5 : 1;

  const ranked = fabrics
    .map((f) => ({
      f,
      score:
        -(Math.abs(f.formal - scores.formal) + Math.abs(f.light - scores.light) + Math.abs(f.bold - scores.bold)) +
        1.5 * (votes[`family:${f.family}`] ?? 0) +
        1.5 * (votes[`pattern:${patternKind(f.pattern)}`] ?? 0) +
        1 * (votes[`tone:${tone(f.color)}`] ?? 0) +
        // Un smoking se taille d'abord dans un noir ou un bleu nuit.
        (cut === "smoking" ? 3 * (1 - Math.min(1, luminance(f.color) * 6)) : 0),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.f);

  const sex = answers.sexe === "femme" ? "femme" : "homme";
  const params = new URLSearchParams({ sex, cut, lapel, btn, neck, lining: String(lining) });
  if (ranked[0]) params.set("fabricId", ranked[0].id);

  const summary = `${CUTS[cut]}, revers ${LAPELS[lapel]}, boutons ${BUTTONS[btn]}, ${NECKS[neck]}, doublure ${LININGS[lining]}`;
  const note = [
    `Proposition du questionnaire conseil : ${summary}.`,
    ranked.length ? `Tissus suggérés : ${ranked.map((f) => f.name).join(", ")}.` : "",
    "Réponses :",
    ...noteLines.map((l) => `- ${l}`),
  ]
    .filter(Boolean)
    .join("\n");

  return {
    sex,
    cut,
    lapel,
    btn,
    neck,
    lining,
    fabrics: ranked,
    scores,
    reasons: reasons.slice(0, 5),
    atelierHref: `/atelier?${params}`,
    note,
  };
}
