# E-G Création

Site egcreation.fr (tailleur et retoucheur, Paris 8e) : site public, questionnaire conseil, atelier de création en 3D,
prise de rendez-vous, outil de gestion de l'atelier, invitations par e-mail et SMS.

Next.js 15 (App Router), TypeScript, Tailwind v4, Prisma + PostgreSQL, Auth0, Resend, OVH SMS. Hébergé sur Clever Cloud,
en ligne sur https://egcreation.fr.

**Documents à lire en premier** : [docs/PASSATION.md](docs/PASSATION.md) (services, hébergement, DNS, variables,
reste à faire) et [docs/MODE-EMPLOI.md](docs/MODE-EMPLOI.md) (utilisation de la gestion, pour l'atelier).

## Démarrer

```bash
npm install
cp .env.example .env     # le mode démonstration suffit pour commencer
npm run db:push          # crée les tables (base de développement seulement)
npm run db:seed          # tissus + clients, rendez-vous et commandes fictifs
npm run dev              # http://localhost:3000
```

Le développement local utilise une base Neon (`DATABASE_URL` et `DATABASE_URL_UNPOOLED` dans `.env`).
**Ne jamais lancer `db:push` sur la base de production Clever** : voir la section « Base de données » de
[docs/PASSATION.md](docs/PASSATION.md) pour appliquer un changement de schéma.

## Ce qu'il y a dedans

| Adresse | Rôle | Accès |
| --- | --- | --- |
| `/` | Accueil, modèles, tarifs, avis, prise de rendez-vous | Public |
| `/conseil` | Questionnaire d'une vingtaine de questions, proposition de costume en 3D | Public |
| `/mariage`, `/retouches` | Pages métier | Public |
| `/atelier` | Configurateur de costume | Client inscrit |
| `/mon-espace` | Suivi des commandes et créations enregistrées du client | Client inscrit |
| `/gestion` | Agenda, clients et mesures, invitations, commandes, retouches, tissus, modèles, tarifs | Administrateur |
| `/desinscription/…` | Désinscription des invitations | Lien reçu par e-mail |

## Configuration

Tout est dans `.env` (liste commentée dans `.env.example`, détail dans [docs/PASSATION.md](docs/PASSATION.md)).

- **Sans Auth0** : avec `DEMO_MODE="true"`, l'atelier et l'outil de gestion s'ouvrent sans connexion, avec de
  fausses données. À ne jamais activer en production.
- **Auth0** : application « Regular Web Application », callback `{APP_BASE_URL}/auth/callback`. L'outil de
  gestion est ouvert au rôle `admin` et aux e-mails vérifiés listés dans `ADMIN_EMAILS`.
- **Paiement** : pas de paiement en ligne, les règlements sont saisis dans la gestion. Le code Stripe
  (`src/app/api/stripe/`) reste inactif sans clés et ne doit pas être activé sans décision du client.

## Où modifier quoi

- Modèles présentés sur l'accueil et grilles de tarifs : depuis `/gestion/modeles` et `/gestion/tarifs`. À la première
  ouverture, ces pages recopient en base les valeurs d'origine de `src/lib/site.ts`, que le site affiche tant que la
  base est vide. Les photos envoyées sont réduites dans le navigateur et stockées en base.
- Coordonnées et avis : `src/lib/site.ts`
- Questions du questionnaire et règles de la proposition : `src/lib/conseil.ts`
- Couleurs : `src/app/globals.css` (bloc `@theme`) ; polices : `src/components/site/RootDocument.tsx` et `src/fonts/`
- Listes de statuts et les 17 mesures : `src/lib/constants.ts`
- Textes par défaut des invitations : `src/lib/invitations-text.ts`
- Tissus : depuis `/gestion/tissus`

## Catalogue du fournisseur

`npm run import:catalogue` lit `catalogue-tissus.csv`, `catalogue-styles.csv` et les photos de
`photos-cliente/tissus/` (ou `Textures-tissus-EG-Creation.zip`), tous hors du dépôt. Relançable sans risque : ce que le
tailleur a corrigé dans `/gestion` n'est pas réécrit. Les tissus importés restent masqués jusqu'à leur mise en ligne
dans `/gestion/tissus`.

Les références fournisseur (tissus et styles) ne sortent jamais de l'outil de gestion : ni page publique, ni URL, ni
nom de fichier. Les textures sont nommées par l'identifiant public du tissu dans `public/images/tissus/`.
`npm run test:references` le vérifie sur les pages publiques.

## Messages automatiques

- E-mails (Resend) : `RESEND_API_KEY`, `MAIL_FROM`, `ATELIER_EMAIL`.
- SMS (OVH) : variables `OVH_*`, à renseigner pour activer les invitations par SMS.
- Tâches planifiées Clever Cloud (`clevercloud/cron.json`) : rappels de la veille chaque jour à 16 h UTC,
  envoi des invitations toutes les 10 minutes. Les routes sont protégées par `CRON_SECRET`.
- Avis Google : `GOOGLE_PLACES_API_KEY`, `GOOGLE_PLACE_ID`. Sans eux, le site affiche la sélection de `src/lib/site.ts`.

`photos-site/` (export de l'ancien site) et `photos-cliente/` (photos envoyées par la cliente) ne sont pas
versionnés. Les images utilisées par le site sont dans `public/images/`.
