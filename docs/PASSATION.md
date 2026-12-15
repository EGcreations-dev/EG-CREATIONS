# E-G Création : document de passation

Site de E-G Création, tailleur sur mesure et retouches, 25 rue de Ponthieu, Paris 8e.
Adresse publique : **https://egcreation.fr** (et https://www.egcreation.fr).

Ce document décrit ce qui a été construit, les services utilisés, où se trouve chaque réglage et comment
intervenir. Aucun mot de passe ni aucune clé n'y figure : ils sont rangés dans les variables d'environnement
(voir « Variables d'environnement ») et chez chaque service.

---

## 1. Ce que fait le site

### Côté public (français et anglais sous `/en`)

| Page | Rôle |
| --- | --- |
| `/` | Accueil : univers de la maison, modèles, tissus, tarifs, avis, prise de rendez-vous |
| `/conseil` | « Trouver mon costume » : questionnaire d'une vingtaine de questions qui s'adapte aux réponses, proposition de coupe, tissus et finitions, affichée en 3D, avec un lien vers l'atelier |
| `/atelier` | « Créer en 3D » : configurateur de costume, gilet et chemise en 3D. Demande un compte client gratuit pour enregistrer ses créations |
| `/mon-espace` | Espace client : créations enregistrées et suivi des commandes |
| `/mariage`, `/retouches` | Pages métier, avec leurs tarifs |
| `/mentions-legales`, `/cgv`, `/confidentialite` | Pages légales |
| `/bienvenue` | Page d'accueil des invités : présente le nouveau site, le bouton de l'e-mail d'invitation y mène (non référencée) |
| `/desinscription/…` | Désinscription des invitations (lien en bas de chaque e-mail) |
| `/llms.txt`, `/sitemap.xml`, `/robots.txt` | Référencement (moteurs de recherche et assistants IA) |

### Côté atelier : l'outil de gestion `/gestion`

Réservé aux administrateurs (rôle `admin` dans Auth0, ou e-mail listé dans `ADMIN_EMAILS`, e-mail vérifié dans
les deux cas).

Rubriques : tableau de bord, rendez-vous, clients et mesures (17 mesures), **invitations**, commandes (avec suivi
par étapes), retouches, catalogue de tissus, revers et gilets, boutons, modèles de l'accueil, tarifs.

Le mode d'emploi pour Eric est dans [MODE-EMPLOI.md](MODE-EMPLOI.md).

### Messages automatiques

| Message | Déclencheur | Destinataire |
| --- | --- | --- |
| Alerte « nouvelle demande de rendez-vous » | Formulaire du site | Atelier (`ATELIER_EMAIL`) |
| Alerte « nouvelle création enregistrée » | Atelier 3D | Atelier |
| Confirmation de rendez-vous | Passage du rendez-vous à « Confirmé » dans la gestion | Client |
| Rappel la veille | Tâche planifiée chaque jour à 16 h UTC (17 h l'hiver à Paris) | Client |
| Avancement d'une commande | Changement d'étape dans la gestion | Client |
| Invitations groupées | Lancement depuis Gestion > Invitations, puis tâche planifiée toutes les 10 minutes | Contacts importés |

Les règlements sont **saisis à la main** dans la gestion (espèces, chèque, virement). Il n'y a pas de paiement en
ligne : le code Stripe existe encore mais reste inactif sans clés, et ne doit pas être activé sans décision du
client.

---

## 2. Technique

| Élément | Choix |
| --- | --- |
| Cadre | Next.js 15 (App Router), React 19, TypeScript |
| Style | Tailwind CSS v4, polices Cormorant Garamond et Hanken Grotesk servies par le site (`src/fonts/`) |
| Base de données | PostgreSQL, accès par Prisma 6 (`prisma/schema.prisma`) |
| Authentification | Auth0 (`@auth0/nextjs-auth0` v4) |
| 3D | three.js et React Three Fiber (`src/components/atelier/`), modèles `.glb` compressés dans `public/` |
| Images | sharp, photos réduites avant stockage |
| E-mails | Resend, par appel HTTP direct (`src/lib/mail.ts`) |
| SMS | API SMS d'OVHcloud, par appel HTTP signé (`src/lib/sms.ts`) |
| Validation | zod |

Organisation du code :

- `src/app/(fr)/` et `src/app/en/` : site public français et anglais, chacun avec sa mise en page racine.
- `src/app/gestion/` : outil de gestion ; les actions serveur sont dans `src/app/gestion/_actions/`.
- `src/app/api/` : tâches planifiées (`cron/rappels`, `cron/invitations`), désinscription en un clic, images.
- `src/lib/` : logique partagée (base, e-mails, SMS, invitations, questionnaire `conseil.ts`, constantes).
- `clevercloud/` : tâches planifiées de l'hébergement.

---

## 3. Services et comptes

| Service | Rôle | Où |
| --- | --- | --- |
| **GitHub** | Code source | Dépôt `EGcreations-dev/EG-CREATIONS`, branche `main` |
| **Clever Cloud** | Hébergement du site, base PostgreSQL, Cellar (stockage S3, pas encore utilisé) | Application Node.js, zone Paris, déployée à chaque push sur `main` |
| **OVHcloud** | Nom de domaine egcreation.fr, zone DNS, boîte mail contact@egcreation.fr | Espace client OVH > Noms de domaine |
| **Auth0** | Connexion des clients et des administrateurs | Tenant `eg-creations.eu.auth0.com`, application « Site E-G Création » |
| **Resend** | Envoi des e-mails | Domaine `egcreation.fr` vérifié, région Irlande, expéditeur `rendez-vous@egcreation.fr` |
| **OVH SMS** | Envoi des SMS d'invitation | À activer : compte SMS et clés d'API (voir section 8) |
| **Neon** | Base PostgreSQL de développement | Projet Neon (créé avec l'ancienne démo Vercel), utilisé par le poste de développement |
| **Vercel** | Ancienne démo `egcreation.vercel.app`, à supprimer | Plus utilisée. En la supprimant, garder la base Neon : elle sert au développement local |

### Auth0

- Application « Site E-G Création » (Regular Web App). Adresses autorisées : `http://localhost:3000`,
  `https://egcreation.fr`, `https://www.egcreation.fr`, `https://egcreation.vercel.app`, avec `/auth/callback` pour
  la connexion.
- Connexions : e-mail et mot de passe (15 caractères minimum), Google.
- Protections actives : blocage après 10 essais, mots de passe compromis refusés, limitation des adresses IP
  suspectes.
- Rôle `admin`, ajouté au jeton par l'Action post-login « Rôles dans le jeton » (claim
  `https://egcreation.fr/roles`).
- Deux comptes administrateurs : contact@egcreation.fr et l'adresse personnelle d'Eric.
- Page de connexion aux couleurs du site, en français et en anglais.
- À faire : remplacer les clés Google de développement d'Auth0 par des clés propres (la page de connexion
  affiche sinon un avertissement), et régénérer le secret de l'application machine « My App ».

### Resend

- Domaine egcreation.fr vérifié (DKIM `resend._domainkey`, sous-domaines `send` et `rsend`).
- « Activer la réception » doit rester **désactivé** : sinon les e-mails de contact@ ne passeraient plus par OVH.
- Offre gratuite : 100 e-mails par jour, 3 000 par mois. Les invitations sont plafonnées à 80 par jour pour garder
  de la place aux confirmations. Pour inviter plus vite, passer à l'offre payante et relever
  `INVITATIONS_EMAILS_PAR_JOUR`.

---

## 4. Hébergement sur Clever Cloud

- Chaque push sur `main` du dépôt GitHub déclenche un déploiement : `npm install`, puis `npm run build`
  (variable `CC_POST_BUILD_HOOK`), puis `npm start`.
- Version de Node : 22 (`engines` dans `package.json`).
- **Instance de build dédiée** (onglet Scalability) : nécessaire, la compilation ne tient pas dans la mémoire de la
  petite instance d'exécution.
- Domaines (onglet Domain names) : `egcreation.fr` et `www.egcreation.fr`, certificats HTTPS Let's Encrypt
  automatiques.
- Tâches planifiées (`clevercloud/cron.json`) :
  - `clevercloud/rappels.sh` chaque jour à 16 h UTC : rappels de rendez-vous du lendemain ;
  - `clevercloud/invitations.sh` toutes les 10 minutes : envoi des invitations en attente.
  Les deux appellent une route du site protégée par `CRON_SECRET`.

### Base de données

- Base PostgreSQL 18 de Clever Cloud, liée à l'application. Le site lit `POSTGRESQL_ADDON_URI` (fourni par Clever)
  quand `DATABASE_URL` n'est pas défini (`src/lib/db.ts`), et limite ses connexions au tiers de
  `POSTGRESQL_ADDON_MAX_CONNECTIONS`.
- Clever installe d'office l'extension PostGIS : ses tables (`spatial_ref_sys`, etc.) sont dans le schéma `public`.
  **Ne jamais lancer `prisma db push` sur cette base** : Prisma voudrait supprimer ces tables. Pour un changement de
  schéma, générer le SQL et l'appliquer :

  ```bash
  git show HEAD:prisma/schema.prisma > tmp/ancien.prisma
  npx prisma migrate diff --from-schema-datamodel tmp/ancien.prisma --to-schema-datamodel prisma/schema.prisma --script > tmp/changement.sql
  # relire le fichier, puis :
  psql "$CLEVER_DATABASE_URL" -v ON_ERROR_STOP=1 -1 -f tmp/changement.sql
  ```

- Les données ont été copiées de Neon vers Clever le 14 décembre 2026 (11 tables vérifiées ligne à ligne).
  Neon sert désormais au développement local.
- Sauvegardes : celles de l'add-on Clever (onglet Backups de la base). Pour une copie manuelle :
  `pg_dump "$CLEVER_DATABASE_URL" -n public -Fc --no-owner --no-acl -f sauvegarde.dump`.

---

## 5. Nom de domaine et DNS (OVH)

Zone DNS d'egcreation.fr :

| Enregistrement | Valeur | Rôle |
| --- | --- | --- |
| `@` A (×9) | 91.208.207.214 à .223 (sauf .219) | Site sur Clever Cloud |
| `www` CNAME | `domain.par.clever-cloud.com.` | Site sur Clever Cloud |
| MX, SPF `v=spf1 include:mx.ovh.com -all`, `ovhmo-selector-*`, imap, smtp, pop3, autodiscover | OVH | Boîte mail contact@egcreation.fr, inchangée |
| `resend._domainkey` TXT, `send` et `rsend` CNAME | Resend | Envoi des e-mails du site |
| `_dmarc` TXT | `v=DMARC1; p=none;` | Politique d'e-mail (à durcir plus tard en `p=quarantine`) |
| `ftp` A | 5.135.23.164 | Ancien hébergement OVH, gardé pour récupérer ses fichiers |

L'ancien site (hébergement web OVH) n'est plus servi. L'hébergement peut être résilié une fois ses fichiers
sauvegardés par FTP.

---

## 6. Variables d'environnement

Les valeurs sont dans les variables de l'application Clever Cloud (production) et dans les fichiers `.env` et
`.env.local` du poste de développement (jamais versionnés). La liste commentée est dans `.env.example`.

| Variable | Rôle |
| --- | --- |
| `CC_POST_BUILD_HOOK` | `npm run build` (Clever Cloud) |
| `APP_BASE_URL` | `https://egcreation.fr` : adresse utilisée pour la connexion, les liens des e-mails, le plan du site |
| `DEMO_MODE` | `false` en production. `true` ouvre la gestion sans connexion, avec de fausses données : jamais en production |
| `POSTGRESQL_ADDON_*` | Fournies par Clever (base liée). En local : `DATABASE_URL` et `DATABASE_URL_UNPOOLED` (Neon) |
| `CLEVER_DATABASE_URL` | Poste de développement seulement : accès direct à la base de production pour les scripts |
| `AUTH0_DOMAIN`, `AUTH0_CLIENT_ID`, `AUTH0_CLIENT_SECRET`, `AUTH0_SECRET` | Auth0 |
| `ADMIN_EMAILS` | Adresses admises dans la gestion, en plus du rôle Auth0 `admin` |
| `ATELIER_EMAIL` | Destinataires des alertes, séparés par des virgules |
| `RESEND_API_KEY`, `MAIL_FROM` | Resend ; `MAIL_FROM="E-G Création <rendez-vous@egcreation.fr>"` |
| `CRON_SECRET` | Protège les routes appelées par les tâches planifiées |
| `OVH_APP_KEY`, `OVH_APP_SECRET`, `OVH_CONSUMER_KEY`, `OVH_SMS_SERVICE`, `OVH_SMS_SENDER` | SMS (à renseigner) |
| `INVITATIONS_EMAILS_PAR_JOUR`, `INVITATIONS_SMS_PAR_JOUR` | Plafonds quotidiens des invitations (80 et 300 par défaut) |
| `GOOGLE_PLACES_API_KEY`, `GOOGLE_PLACE_ID` | Avis Google (facultatif : sans eux, sélection fixe de `src/lib/site.ts`) |

Après un changement de variable dans Clever : **Update changes**, puis redémarrer l'application.

---

## 7. Invitations (e-mail et SMS)

Construites pour inviter les contacts d'Eric sur le nouveau site avant les fêtes.

- **Contacts** (table `Contact`) : fiches clients ajoutées d'un clic, et import de fichiers CSV (Gmail, Outlook,
  tableur, séparateur `,` ou `;`) ou vCard (`.vcf` d'iPhone ou d'Android). Dédoublonnage par e-mail puis par
  numéro, numéros ramenés au format `+33…`. Un contact connu est complété, jamais écrasé.
- **Invitation** (table `Campaign`) : e-mail, SMS ou les deux ; `{prenom}` remplacé par le prénom. Envoi d'essai
  vers l'atelier avant le lancement.
- **E-mail** : modèle mis en page (logo, photo, texte d'Eric, bouton, nouveautés du site, adresse), images servies
  depuis `public/images/email/`. Son bouton mène à la page `/bienvenue` (et `/en/bienvenue`), page d'accueil des
  invités, hors référencement.
- **Envoi** (table `CampaignSend`, une ligne par contact et par canal) : le lancement met tout en file d'attente ;
  la tâche planifiée envoie par lots de 20 e-mails et 40 SMS toutes les 10 minutes, sous le plafond du jour.
  - E-mails : tous les jours de 8 h à 21 h.
  - SMS : du lundi au samedi de 8 h à 20 h, hors jours fériés (règles de la prospection par SMS en France).
  - Une invitation peut être suspendue, puis reprise.
- **Désinscription** : lien en bas de chaque e-mail (page `/desinscription/…`), désinscription en un clic depuis
  Gmail ou Yahoo (en-tête `List-Unsubscribe`), réponse STOP aux SMS (gérée par OVH, qui ajoute la mention STOP).
  Un contact désinscrit n'est plus jamais sollicité sur ce canal.
- Code : `src/lib/invitations.ts` (envoi), `src/lib/contacts-import.ts` (lecture des fichiers),
  `src/app/gestion/_actions/invitations.ts` (actions), `src/app/gestion/(protege)/invitations/` (écrans).

---

## 8. Reste à faire

| Sujet | Qui | Détail |
| --- | --- | --- |
| SMS | Client et développeur | Commander des crédits SMS chez OVH (Télécom > SMS), créer les clés d'API sur https://eu.api.ovh.com/createToken/ (droits `GET /sms/*` et `POST /sms/*/jobs`), les renseigner dans Clever (`OVH_*`). Facultatif : faire valider un expéditeur « EGCreation » (quelques jours) |
| Auth0 | Développeur | Clés Google propres ; régénérer le secret de l'application « My App » |
| Mot de passe de la base | Développeur | Régénérer le mot de passe de la base Clever (il a circulé pendant la mise en place), puis mettre à jour `CLEVER_DATABASE_URL` en local |
| Ancien hébergement OVH | Client | Sauvegarder les fichiers par FTP, puis résilier |
| Démo Vercel | Développeur | Supprimer le projet Vercel (Settings > General > Delete Project), sans supprimer la base Neon |
| Points « À CONFIRMER » | Client | Adresse, horaires et prix marqués dans `src/lib/site.ts` |
| Pages légales | Client | Relire les passages surlignés des mentions légales, CGV et politique de confidentialité |
| DMARC | Développeur | Passer `_dmarc` à `p=quarantine` après quelques semaines sans problème |

---

## 9. Règles à respecter

- **Références fournisseur** : elles ne sortent jamais de l'outil de gestion. Aucune dans le code client, les
  réponses d'API publiques, les adresses, le HTML ou les noms de fichiers servis. Les textures de tissus sont
  nommées par l'identifiant public (slug). Aucune photo du catalogue fournisseur sur le site. Les fichiers du
  catalogue (CSV, zip) restent hors du dépôt.
- Les créations enregistrées par les clients stockent le slug du tissu et les identifiants des styles, jamais les
  références fournisseur. Le test `npm run test:references` le vérifie sur toutes les pages publiques.
- Site léger : mesurer et compresser avant d'ajouter une image ou un modèle 3D.
- Pas de paiement en ligne sans décision du client.
- Ne jamais versionner : `.env*` (sauf `.env.example`), PDF, archives, CSV du catalogue, modèles `.glb` de travail.

---

## 10. Commandes utiles

```bash
npm install                 # installe les dépendances (génère aussi le client Prisma)
npm run dev                 # site en local sur http://localhost:3000 (base Neon de développement)
npm run build && npm start  # version de production en local
npx tsc --noEmit -p .       # vérification des types
npm run test:references     # aucune référence fournisseur dans les pages publiques
npm run db:seed             # données fictives (base de développement seulement)
npm run import:catalogue    # import du catalogue fournisseur (fichiers hors dépôt)
```

Pour ouvrir la gestion en local sans compte : `DEMO_MODE=true` et variables `AUTH0_*` vides.
