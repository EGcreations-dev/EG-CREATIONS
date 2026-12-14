# E-G Création

Refonte du site egcreation.fr (tailleur et retoucheur, Paris 8e) : site public, questionnaire conseil,
atelier de création, prise de rendez-vous, outil de gestion de l'atelier, acomptes en ligne.

Next.js 15 (App Router), TypeScript, Tailwind v4, Prisma + PostgreSQL, Auth0, Resend, OVH SMS. Hébergé sur Clever Cloud,
en ligne sur https://egcreation.fr.

**Documents à lire en premier** : [docs/PASSATION.md](docs/PASSATION.md) (services, hébergement, DNS, variables,
reste à faire) et [docs/MODE-EMPLOI.md](docs/MODE-EMPLOI.md) (utilisation de la gestion, pour l'atelier).

## Démarrer

```bash
npm install
cp .env.example .env     # le mode démonstration suffit pour commencer
vercel env pull          # écrit la connexion à la base Neon dans .env.local
npm run db:push          # crée les tables
npm run db:seed          # tissus + clients, rendez-vous et commandes fictifs
npm run dev              # http://localhost:3000
```

## Ce qu'il y a dedans

| Adresse | Rôle | Accès |
| --- | --- | --- |
| `/` | Accueil, modèles, tarifs, avis, prise de rendez-vous | Public |
| `/conseil` | Questionnaire d'une vingtaine de questions, proposition de costume en 3D | Public |
| `/mariage`, `/retouches` | Pages métier | Public |
| `/atelier` | Configurateur de costume | Client inscrit |
| `/mon-espace` | Suivi des commandes et créations enregistrées du client | Client inscrit |
| `/gestion` | Agenda, clients et mesures, invitations, commandes, retouches, tissus, modèles, tarifs | Administrateur |
| `/api/stripe/webhook` | Crédite l'acompte après paiement | Stripe |

## Configuration

Tout est dans `.env` (voir `.env.example`).

- **Sans Auth0** : avec `DEMO_MODE="true"`, l'atelier et l'outil de gestion s'ouvrent sans connexion. À ne
  jamais activer avec de vraies données clients.
- **Auth0** : application « Regular Web Application », callback `{APP_BASE_URL}/auth/callback`. L'outil de
  gestion n'est ouvert qu'aux e-mails vérifiés listés dans `ADMIN_EMAILS`.
- **Stripe** : `STRIPE_SECRET_KEY`, puis un webhook `checkout.session.completed` vers
  `{APP_BASE_URL}/api/stripe/webhook` dont le secret va dans `STRIPE_WEBHOOK_SECRET`. En local :
  `stripe listen --forward-to localhost:3000/api/stripe/webhook`.

## Où modifier quoi

- Modèles présentés sur l'accueil et grilles de tarifs : depuis `/gestion/modeles` et `/gestion/tarifs`. À la première
  ouverture, ces pages recopient en base les valeurs d'origine de `src/lib/site.ts`, que le site affiche tant que la
  base est vide. Les photos envoyées sont réduites dans le navigateur et stockées en base.
- Coordonnées et avis : `src/lib/site.ts`
- Questions du questionnaire et règles de la proposition : `src/lib/conseil.ts`
- Couleurs et polices : `src/app/globals.css` (bloc `@theme`) et `src/app/layout.tsx`
- Listes de statuts et les 17 mesures : `src/lib/constants.ts`
- Tissus : depuis `/gestion/tissus`

## Catalogue du fournisseur

`npm run import:catalogue` lit `catalogue-tissus.csv`, `catalogue-styles.csv` et les photos de
`photos-cliente/tissus/` (ou `Textures-tissus-EG-Creation.zip`), tous hors du dépôt. Relançable sans risque : ce que le
tailleur a corrigé dans `/gestion` n'est pas réécrit. Les tissus importés restent masqués jusqu'à leur mise en ligne
dans `/gestion/tissus`.

Les références fournisseur (tissus et styles) ne sortent jamais de l'outil de gestion : ni page publique, ni URL, ni
nom de fichier. Les textures sont nommées par l'identifiant public du tissu dans `public/images/tissus/`.

## Messages automatiques et avis Google

- E-mails (Resend) : `RESEND_API_KEY`, `MAIL_FROM`, `ATELIER_EMAIL`. Rappels de la veille par Vercel Cron
  (`vercel.json`), protégés par `CRON_SECRET`.
- Avis Google : `GOOGLE_PLACES_API_KEY`, `GOOGLE_PLACE_ID`. Sans eux, le site affiche la sélection de `src/lib/site.ts`.

## Avant la mise en production

- Le local et Vercel partagent la même base Neon : prévoir une base séparée pour la production.
- Retirer `DEMO_MODE` sur Vercel dès qu'Auth0 est branché.
- Compléter les passages surlignés des pages `/mentions-legales`, `/cgv`, `/confidentialite`, et faire relire
  les CGV.
- Confirmer avec le client les points marqués « À CONFIRMER » dans `src/lib/site.ts`.
- Renseigner les variables Resend et Google ci-dessus ; aucun SMS n'est envoyé pour l'instant.

`photos-site/` (export du site actuel) et `photos-cliente/` (photos envoyées par la cliente) ne sont pas
versionnés. Les images utilisées par le site sont dans `public/images/`.
