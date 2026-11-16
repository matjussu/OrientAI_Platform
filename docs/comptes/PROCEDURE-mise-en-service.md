# Mise en service réelle des comptes (gestes de Matteo)

**Rien de ce fichier n'a été joué en réel.** Aucune base de prod, aucun vrai e-mail à ce jour (05/11). Ce qui a été joué en local est dit à chaque étape, le reste est marqué « jamais joué ». Base sur Railway (décision 14359), e-mails chez Brevo (14361, 14363). La liste à dérouler avec Matteo est `GESTES-MATTEO-mise-en-service.md`, dossier du chantier : cette fiche donne le détail et les raisons.

**C'est `CLAIRIERE_COMPTES=on` qui ouvre, et rien d'autre (décision 14333 de Matteo).** Absente ou autre valeur que `on` exact : fermé. Le code peut donc partir sur `main` avant tout le reste, et la vraie base peut être posée et vérifiée sans que le site la lise. Fermé, le site est celui de `main` : mêmes écrans, mêmes appels, même billet (mesure : `verify/comptes-ferme.verif.mjs`), et les adresses du compte répondent 404. **Elle se fige au build :** basculer demande un redéploiement (doc Vercel `environment-variables`, lue le 05/11). **Limite :** après le premier paiement réel, refermer couperait l'accès à des élèves qui ont payé.

## 0. Avant de commencer

| Geste | Pourquoi |
|---|---|
| Micro-entreprise, avis juridique, prix, pages légales | Brief du chantier. Aucune page de conditions ni de confidentialité dans `src/app` (relevé le 05/11). Relire aussi `QUESTIONS-MATTEO.md` |
| **Vercel Pro**, juste avant d'ouvrir | L'offre Hobby est réservée à un usage personnel et non commercial (doc Vercel `plans/hobby`, lue le 05/11). Le déploiement de prod était en `hobby` le 05/11 (API Vercel). 20 USD par mois, crédit de 20 USD inclus (doc `plans/pro-plan`). Décision 14359 : le plus tard possible |
| Compte Brevo validé pour l'envoi | E-mails. Section 4. Brevo dit approuver le compte avant le premier envoi (page des prix, lue le 05/11) : délai non mesuré |
| DPA de Railway à signer | Lien de signature dans sa doc `enterprise/compliance`, lue le 05/11. Celui de Brevo est l'annexe 3 de ses conditions : rien à signer séparément (supposé, à confirmer par l'avis juridique) |
| Relevé des autres fournisseurs, mode sans conservation chez Mistral | Étude v2, section 10 |

## 1. Le plafond et la fuite : L1

`docs/comptes/PROCEDURE-prod-L1.md` du moteur, en entier, PR moteur #311 puis site #129. **À faire sans attendre le reste :** connaître un `conversation_id` y donne encore l'historique de cette conversation, et la fuite ne se ferme que quand le site signe (`RAPPORT-revue-froid.md`).

## 2. La base, sur Railway

**Pourquoi ce réglage et pas le défaut, mesuré le 05/11 :**

| Piège | Mesure | Conséquence |
|---|---|---|
| Région par défaut | L'espace de travail a `preferredRegion: us-east4-eqdc4a` (API Railway), le moteur est en `europe-west4-drams3a` (Amsterdam) | Sans geste, la base part aux États-Unis. Région posée juste après la création, base vide |
| Connexion en clair | Vraie image `postgres-ssl:18`, en local : `host all all all scram-sha-256`, donc le clair passe. Une URL nue rend `ssl = false`, sans erreur | Corrigé : `connexion-base.mjs` refuse une base distante sans `CLAIRIERE_BASE_CA` |
| Certificat | Il ne porte que `localhost` et le nom privé : l'ancien code, avec l'autorité, était refusé (`ERR_TLS_CERT_ALTNAME_INVALID`) | Corrigé : contrôle contre l'autorité et contre `localhost`. Le nom public n'y figure jamais |
| `sslmode` dans l'URL | `?sslmode=no-verify` passait devant l'option `ssl`, même avec une mauvaise autorité | Corrigé : l'URL ne décide plus du TLS |
| Connexion coupée | Un redémarrage de la base tuait le processus du site (`Unhandled 'error' event`) | Corrigé : `ecouterPannes`. Railway livre les correctifs de son image (doc `databases`), donc ce redémarrage arrivera |

Preuve : `node verify/comptes-tls-railway.verif.mjs`, 15 contrôles sur la vraie image, dont les 4 témoins qui rougissent sans le correctif. Suite des comptes jouée sur cette même image : 344 verts, 2 ignorés (ils passent par le conteneur `clairiere-dev`). **Non joués : le proxy public de Railway et le trajet depuis Vercel.** Le témoin est le champ `base` de `outil.mjs jour`.

**Version :** le modèle Railway pose `postgres-ssl:18` (API Railway, `template(code:"postgres")`, 05/11). La CI reste en 17. Changer d'image ferait sortir la base du périmètre de son support (doc `databases`), donc on garde 18.

**Projet à part, `clairiere-base`,** pas dans celui du moteur : le moteur ne parle jamais à la base (contrat, 9), et un déploiement de l'un n'emporte pas l'autre.

**Une seule instance, sans PgBouncer ni haute disponibilité.** Le site se connecte par le proxy public, seul accès possible depuis Vercel. `max_connections` vaut 100, 5 par instance Vercel : à regarder si `base.connexions` dépasse 60, alors PgBouncer en mode transaction, un geste sans code (doc `postgresql-pgbouncer`). Railway ne publie aucun engagement de disponibilité (doc `databases`). Base en panne : mode `pause`, la détresse reste servie.

**Chiffrement au repos :** AES-256 partout, volumes, sauvegardes et variables, clés tenues par Railway (doc `enterprise/security`, lue le 05/11). Rien à activer. Les données restent dans la région choisie, le traitement propre à Railway est surtout aux États-Unis, même page : à l'avis juridique.

**Sauvegardes, à régler ainsi et pas autrement :** quotidienne seule. Railway la garde 6 jours, l'hebdomadaire 27, la mensuelle 89 (doc `volumes/backups`). La phrase « effacé des sauvegardes sous 7 jours » ne tient qu'avec la quotidienne seule. **Ne pas activer la restauration à un instant donné (PITR) :** son archive garde environ 4 semaines d'écritures (doc `volumes/point-in-time-recovery`). Ne jamais verrouiller une sauvegarde (`backup lock` retire son expiration).

**Coût estimé : 1 à 3 USD par mois, dans le crédit de 20 USD du plan Pro déjà actif** (`plan: PRO`, API Railway). Calcul : 58 Mo de mémoire au repos mesurés sur l'image, à 10 USD le Go par mois, et supposé 2 à 3 fois en charge ; disque 0,15 USD le Go ; sortie 0,05 USD le Go, facturée car le proxy est public. Le moteur a coûté 9,00 USD sur la période du 10/09 et 2,81 USD estimés sur celle du 10/10 (`railway usage`).

**Latence attendue, estimée :** 12 à 15 ms d'aller-retour Paris-Amsterdam (WonderNetwork, lu le 05/11), le site étant en `cdg1` (API Vercel). Le lieu d'entrée du proxy n'est pas établi. Requêtes comptées sur la vraie image, sondées route par route :

| Route | Requêtes SQL | Attendu vers la base |
|---|---|---|
| `GET /v1/moi`, connecté | 10 | 0,15 s, plus 0,08 s si la connexion est à rouvrir (environ 6 allers-retours, supposé) |
| `POST /v1/ask/stream`, avant le moteur | 15 | 0,2 s, sur un tour d'environ 20 s |
| `POST /v1/moteur/avis` | 5 | moins de 0,1 s, après la réponse |
| Connexion, code compris | 21 | 0,3 s |

### Les gestes

1. `railway init --name clairiere-base`, puis `railway add --database postgres`, puis `railway scale --service Postgres eu-west=1 us-east=0`. Joué le 05/11 : `eu-west=1` seul ajoute la région sans retirer `us-east`, le volume reste alors en `us-east4` ; avec `us-east=0`, il migre en une minute. `railway add --service` est ignoré pour une base (nom aléatoire) : `postgres-repetition` se renomme par `serviceUpdate`. **Témoin :** `volumeInstances.region` à `europe-west4-drams3a` dans `railway api`. Si non, supprimer le service, il est vide, et recommencer.
2. `railway tcp-proxy create --service Postgres --port 5432`. **Ne crée pas `DATABASE_PUBLIC_URL`** (mesuré le 05/11, CLI 5.71) : seulement `RAILWAY_TCP_PROXY_DOMAIN` et `RAILWAY_TCP_PROXY_PORT`. L'URL se compose avec `PGUSER`, `PGPASSWORD` et `PGDATABASE`, sans l'afficher.
3. `railway postgres pitr schedule set --daily --service Postgres`. **Témoin :** `railway postgres pitr schedule list` ne montre que la quotidienne, `pitr status` dit PITR éteint.
4. L'autorité : `railway ssh --service Postgres cat /var/lib/postgresql/data/certs/root.crt > ~/.config/clairiere/base-ca.crt`. **Elle expire 820 jours après la création** (`SSL_CERT_DAYS`, relevé sur l'image). À 30 jours de la fin, l'image en régénère une au démarrage suivant (`init-ssl.sh`), et le site perd la base jusqu'à ce que `CLAIRIERE_BASE_CA` soit reposée. Noter la date, `openssl x509 -enddate`, et poser un rappel 45 jours avant. Geste de reprise : refaire cette ligne, poser la variable, redéployer.
5. `DATABASE_URL=<URL composée au geste 2> CLAIRIERE_BASE_CA="$(cat ~/.config/clairiere/base-ca.crt)" node scripts/comptes/migrer.mjs`. **Témoin :** `SELECT count(*) FROM _migrations` rend le nombre de fichiers de `db/migrations`, et `SELECT reussi_le FROM taches_passages` rend une ligne à la date du geste, point de départ du retard de la tâche quotidienne.
6. `railway usage limit set --target workspace --soft 20` : une alerte par e-mail. **Pas de limite dure :** elle arrête les services, donc aussi le moteur (doc `pricing/cost-control`).

## 3. Les variables

**Toutes en scope Production seulement.** Une préversion qui verrait `DATABASE_URL` pourrait écrire dans la vraie base. **Témoin :** `vercel env ls preview` ne liste aucun nom de ce tableau, hors `ORIENTIA_API_URL` et `ORIENTIA_API_KEY` déjà posées. Secrets : `openssl rand -base64 32`, sauf mention. **Pose sans affichage :** `openssl rand -base64 32 | tr -d '\n' | vercel env add NOM production --sensitive --yes`. Rien ne recopie les variables de Railway vers Vercel : l'intégration est retirée, les 8 variables de prod sont manuelles (API Vercel, 05/11).

**Site, Vercel**

| Nom | Valeur | Si elle manque |
|---|---|---|
| `CLAIRIERE_COMPTES` | `on`, **posée en dernier, à l'étape 6** : c'est l'ouverture. `next.config.ts` en tire `NEXT_PUBLIC_CLAIRIERE_COMPTES`, à ne jamais poser à la main | Comptes fermés |
| `DATABASE_URL` | L'URL publique composée à la section 2, geste 2. Lue seulement une fois ouvert | Ouvert sans elle : L1 seul, aucun compteur (`l3.test.ts`) |
| `CLAIRIERE_BASE_CA` | Contenu de `base-ca.crt`, section 2. Pas un secret : `--no-sensitive` | Base distante refusée, jamais en clair : mode `pause`, motif `indisponible`, et `/moi` en erreur (`l3.test.ts`) |
| `CLAIRIERE_BASE_CONNEXIONS` | Facultatif, 5 par instance (supposé) | |
| `BETTER_AUTH_SECRET` | Secret | Connexion impossible |
| `BETTER_AUTH_URL` | `https://clairiere.eu` | Repli sur l'URL de déploiement : liens et cookies faux |
| `CLAIRIERE_CLE_MAITRESSE` | 32 octets en base64. Voir ci-dessous | Tout échoue, jamais de repli en clair |
| `CLAIRIERE_SUJET_SECRET`, `CLAIRIERE_BILLET_SECRET` | Déjà posés à l'étape 1 | |
| `CLAIRIERE_AVIS_SECRET` | Secret, le même que sur Railway | Tous les avis refusés |
| `CLAIRIERE_OUTIL_SECRET` | Secret, gardé sur ce poste | L'outil refuse tout |
| `CLAIRIERE_CONSOLE_SECRET` | Secret, **le même que dans le projet de la console**, distinct de `CLAIRIERE_OUTIL_SECRET`. Section 10 | La console refuse tout |
| `CLAIRIERE_CONSOLE_EMAIL` | La seule adresse qui reçoit le code de connexion à la console. Section 10 | Aucun code ne part : console fermée |
| `CLAIRIERE_CLE_CODES` | 32 octets en base64, **distincte de la clé maîtresse**. Même rangement que la clé maîtresse. Section 10 | Aucun code premium ne se crée, ni par la console ni par `outil.mjs` |
| `CRON_SECRET` | Secret, **16 caractères au moins**. Le seul nom que Vercel envoie de lui-même (doc `cron-jobs/manage-cron-jobs`, lue le 05/11) | Tâche refusée, donc alerte à 48 h |
| `CLAIRIERE_ALERTE_EMAIL` | Adresse de Matteo, **hors du domaine envoyeur si possible** | Alertes au journal seul |
| `BREVO_CLE_API`, `CLAIRIERE_COURRIEL_DE` | Console Brevo, adresse du domaine authentifié | Aucun e-mail, donc aucune connexion |

**La clé maîtresse, sans Key Manager.** Aucun service de clés n'était branché, et n'en brancher aucun : un appel réseau de plus à chaque déchiffrement, un fournisseur de plus. Elle vit en variable **sensible** chez Vercel, où elle ne se relit plus (doc `environment-variables/sensitive-environment-variables`), et **jamais sur Railway** : une fuite de la base ou d'une sauvegarde ne donne alors pas la clé, parce que les deux sont chez deux fournisseurs. Comme Vercel ne la rend pas, **sa seule copie de secours est celle faite à sa création** : la générer dans `~/.config/clairiere/cle-maitresse-A-RANGER.txt` (droits 600), la poser sur Vercel depuis ce fichier, puis Matteo la range à deux endroits hors de ce PC, gestionnaire de mots de passe et papier, et le fichier est supprimé. **La perdre rend toutes les conversations illisibles, aucune rotation n'est construite.** Limite : qui tient le compte Vercel peut la faire lire par un déploiement.

**Réglages facultatifs**, défauts dans `src/lib/comptes/reglages.ts` et `auth.ts` : `CLAIRIERE_RAPPELS` (`on` exact, sinon aucun rappel et « bientôt » sur les offres), `CLAIRIERE_COPIE_SECRET`, `CLAIRIERE_CLE_RELECTURE` et `CLAIRIERE_RELECTURE_SECRET` (conversations gardées, migration 0013, ordre 2026-11-12-1325 : signature des copies du moteur, distincte de celle des avis ; clé de chiffrement des copies, 32 octets en base64, jamais la clé maîtresse ; secret des clés opaques. Les trois `--sensitive`, avec une copie hors ligne comme la clé maîtresse : sans `CLAIRIERE_RELECTURE_SECRET`, les copies existantes ne s'effacent plus et la suppression d'un compte échoue), `CLAIRIERE_COMPTAGE` (`on` exact écrit le comptage des tours et des signalements, tables de la migration 0012 ; à poser après cette migration jouée en prod et la politique qui le dit, ordre 2026-11-12-1325 ; absente, rien n'est compté), `CLAIRIERE_RELECTURE` (`on` exact montre la case « Aider à améliorer Claire » aux 15-17 ans ; absente, ils lisent « Vos questions ne sont jamais relues ». À poser seulement avec la politique qui le dit, ordre 2026-11-12-1325), `CLAIRIERE_MEMOIRE` (`on` exact ouvre la mémoire de l'élève : « Ce que Claire sait de vous », l'interrupteur, les routes `/v1/memoire` ; absente, elles répondent 404 et l'interrupteur est refusé. Tables de la migration 0014, jouée en prod le 14/11. À poser par Matteo seulement, après l'avis de l'avocat et les textes publiés, ordre 2026-11-14-1855), `CLAIRIERE_MEMOIRE_SECRET` (signature de l'envoi signé de la mémoire par le moteur, `POST /api/v1/moteur/memoire`, en-tête `x-clairiere-copie`, CONTRAT mémoire v1.8 ; distinct des secrets des avis et des copies, la même valeur des deux côtés, `--sensitive`. Absente, tout envoi rend 401 et rien n'est rangé ; ordre 2026-11-14-1855, lot 3), `CLAIRIERE_REPRISE` (`on` exact allume la reprise d'une réponse quand l'élève revient, contrat `docs/reponse-retrouvee/CONTRACT.md`, ordre 2026-11-16-1105 ; figée au build, `next.config.ts` en tire `NEXT_PUBLIC_CLAIRIERE_REPRISE`, à ne jamais poser à la main. Ordre d'allumage : moteur déployé avec `ORIENTIA_REPRISE` absente, puis le site avec `CLAIRIERE_REPRISE=on`, puis `ORIENTIA_REPRISE=on` au moteur ; sur go de Matteo seulement), `CLAIRIERE_RAPPELS_PAR_JOUR`, `CLAIRIERE_QUOTA_SEMAINE`, `CLAIRIERE_QUESTIONS_SANS_COMPTE`, `CLAIRIERE_SEUIL_JOUR`, `CLAIRIERE_SAMEDI_HEURE`, `CLAIRIERE_VISITEURS_PAR_ADRESSE`, `CLAIRIERE_VISITEURS_JOUR`, `CLAIRIERE_VISITEURS_PAR_MINUTE`, `CLAIRIERE_SOLDE_PANNE_MINUTES`, `CLAIRIERE_CODES_PAR_IP`.

**Déjà là et à garder :** `ORIENTIA_API_URL`, `ORIENTIA_API_KEY`.

**Jamais en production :** `CLAIRIERE_RAPPELS_JOUR` (jour forcé du test des rappels, ignoré en production), `CLAIRIERE_DEV_COURRIELS` et `CLAIRIERE_COURRIEL` (absente, elle vaut `brevo` en production ; `affiche` y fait échouer tout envoi), `CLAIRIERE_SABOTAGE`, `CLAIRIERE_SABOTAGE_BILLET`, `CLAIRIERE_SABOTAGE_COMPTES`, `CLAIRIERE_SABOTAGE_REPRISE` (et `NEXT_PUBLIC_CLAIRIERE_SABOTAGE_REPRISE` qu'en tire `next.config.ts`, vide sur un build de production Vercel). **Témoin :** `vercel env ls production` ne les liste pas.

**Posées par la plateforme ou réservées aux tests, rien à faire :** `NODE_ENV`, `VERCEL_ENV`, `VERCEL_URL`, `VERCEL_BRANCH_URL`, `VITEST`, `CLAIRIERE_TEST_BASE`, `NOMS_MESURE`, `NOMS_ECARTS_SABOTAGE`.

**Moteur, Railway** (poser une variable y redéploie le dernier commit de `main`) : `CLAIRIERE_AVIS_SECRET` et `CLAIRIERE_SITE_URL` à l'étape 5.

## 4. Les e-mails, chez Brevo

**Ce qui change par rapport à Scaleway, lu le 05/11** (`developers.brevo.com`, conditions et politique de `brevo.com`). L'aide de Brevo refuse la lecture directe (403) : ce qui en vient est marqué.

| Sujet | Brevo |
|---|---|
| Accès | API `POST https://api.brevo.com/v3/smtp/email`, en-tête `api-key`, pas de SMTP. Code : `courriel.ts`, faux `fetch` en test, **jamais joué** |
| Prix | Offre gratuite : 300 e-mails par jour (page des prix). Au-delà, grille à relire |
| Hébergement | OVH en France, Google Cloud en Belgique, Cloudflare en réseau et pare-feu (États-Unis et UE). Liste des sous-traitants : annexe du DPA, dans les conditions |
| Rôle | Sous-traitant pour l'envoi et le contenu ; **responsable de traitement pour certaines finalités propres** sur les destinataires (politique, section 3). À l'avis juridique |
| **Conservation** | **Journaux et aperçus des e-mails, donc nos codes, sans limite par défaut** ; réglable de 1 mois à 5 ans, Réglages, Transactionnel, Règles de conservation (aide de Brevo, vue par résumé de recherche, à confirmer dans la console). **À régler sur 1 mois avant le premier envoi.** Fin de contrat : destruction sur demande sous 3 mois (DPA, 5.3) |
| Effacement | `DELETE /v3/smtp/log/{adresse}` (doc lue). Branché sur `effacerCompte`, sans bloquer ni faire échouer l'effacement. Reste au plus 1 mois : un e-mail parti après l'effacement, ou un appel qui échoue. **La phrase de la politique doit le dire** |
| Pare-feu de l'API | « Bloquer les adresses IP inconnues » doit rester **éteint** : les adresses de Vercel ne sont pas fixes, tout envoi serait refusé (doc `ip-security`). Si un envoi rend 401, regarder là en premier |
| Suivi | Ouvertures et clics : à éteindre dans la console si l'option existe, ce sont des élèves mineurs. Non lu dans la doc |
| Plafond partagé | Les 300 e-mails du jour servent aussi aux codes de connexion. `CLAIRIERE_RAPPELS_PAR_JOUR` borne les rappels à 150 par jour (supposé) : le reste part le lendemain, dans sa fenêtre, et l'alerte `rappels-reportes` le dit |
| Rappels de dates | **Jamais joués en réel.** Le lien de désinscription est dans le corps du message. **Pas d'en-tête `List-Unsubscribe` :** la référence de `send-transac-email`, lue le 05/11, dit que les en-têtes standard ne sont pas pris en charge. Au premier envoi, regarder si Brevo en ajoute un, et si le suivi des clics réécrit le lien. La page du lien est en GET puis POST : le pare-feu de Vercel lui présente son défi, ce qu'un navigateur passe (supposé, non mesuré sur la prod) |

**DNS chez OVH, valeurs à copier depuis la console Brevo, elles sont propres au compte :**

| Ligne | Type | Note |
|---|---|---|
| racine | TXT `brevo-code:...` | S'ajoute aux TXT existants |
| DKIM | `mail._domainkey` en TXT, ou `brevo1` et `brevo2._domainkey` en CNAME | La doc montre le premier, l'aide le second : suivre ce que la console affiche |
| `_dmarc` | TXT `v=DMARC1; p=none; rua=mailto:<adresse de Matteo>` | Aucun DMARC aujourd'hui (DNS lu le 05/11) |
| SPF | **Ne pas y toucher** | L'API de Brevo ne demande que `brevo_code`, DKIM et DMARC. `v=spf1 include:mx.ovh.com -all` reste, le courrier du domaine passe par OVH |

**Témoin :** `GET /v3/senders/domains/clairiere.eu` rend `authenticated: true`. Puis, à l'ouverture, un code reçu sur Gmail et sur une boîte scolaire, hors spam, en moins d'une minute. Les boîtes scolaires n'ont jamais été mesurées.

## 5. Le moteur

1. Fusion `chantier/comptes` vers `main` du moteur. **Témoin :** `railway deployment list` en SUCCESS, `GET /health` : `v2.src_v2_sha` toujours `e9f4e54923d4`.
2. `CLAIRIERE_AVIS_SECRET` et `CLAIRIERE_SITE_URL=https://clairiere.eu` sur Railway, **avant la fusion du site** : sans avis, chaque tour se solde en panne après 10 minutes, en faveur de l'élève, donc le quota ne compte rien. D'ici la fusion du site, l'avis reçoit un 404 et le moteur n'insiste pas (contrat, 4 ; lu, jamais joué en prod). **Témoin :** `GET /health` vert.

## 6. Le site : c'est l'ouverture

**Le pare-feu d'abord. Sans ce geste, le quota ne compte rien, et sans le dire.** La protection anti-robot de Vercel est active en `challenge` sur ce projet (API Vercel, 05/11). `POST /api/v1/moteur/avis` rend 429 avec l'en-tête de `httpx`, le client du moteur (mesuré depuis ce poste, pas depuis Railway). Sa doc : un script n'établit jamais de session de défi, seul un contournement passe. Stripe figure dans ses robots vérifiés (`stripe-webhooks`), pas le moteur, pas ce poste, et le cron n'y figure pas. D'où une règle sur ces seuls chemins, qui vérifient tous une signature ou un secret :

```
vercel firewall rules add "Appels de service Clairiere" --action bypass --condition '{"type":"path","op":"pre","value":"/api/v1/moteur/"}' --or --condition '{"type":"path","op":"eq","value":"/api/webhooks/stripe"}' --or --condition '{"type":"path","op":"pre","value":"/api/v1/taches/"}' --or --condition '{"type":"path","op":"pre","value":"/api/v1/outil/"}' --yes
vercel firewall publish --yes
```

Jamais jouée, syntaxe lue dans `vercel firewall rules add --help`. **Témoin, depuis Railway :** `railway ssh --service orientia-api python -c "import httpx; print(httpx.post('https://clairiere.eu/api/v1/moteur/avis', content='{}').status_code)"` rend 404 fermé, 401 ouvert, **jamais 429**.

**Les témoins de cette fiche par `curl` sur les autres routes rendent 429 :** `/api/v1/moi` et `/api/dev/courriels` se lisent dans un vrai navigateur, `node verify/comptes-ouverture.temoins.mjs`.

La fusion de `chantier/comptes` vers `main` du site peut se faire à tout moment, fermée, sans ouvrir : le témoin est `/api/v1/moi` en 404 et `/rendez-vous` qui garde sa page. **Le cron de `vercel.json` part avec la fusion** (doc `cron-jobs`, lue le 05/11) : fermé, il reçoit un 404 par jour, sans effet.

**L'ouverture :** `CLAIRIERE_COMPTES=on` en Production seulement, `DATABASE_URL` posée, puis un redéploiement. **Témoin d'avant :** `/api/v1/moi` passe de 404 à 200, `verify/comptes-ouverture.temoins.mjs`.

**Retour arrière avant le premier paiement :** retirer la variable, redéployer. Le navigateur n'efface rien tant que les comptes sont fermés.

**Témoins, dans l'ordre :**

| Quoi | Comment | Attendu |
|---|---|---|
| Connexion réelle | Depuis un navigateur : adresse, code reçu, âge, question | La réponse arrive, `reste` passe à 4 |
| L'avis | `node scripts/comptes/outil.mjs jour` (`CLAIRIERE_URL`, `CLAIRIERE_OUTIL_SECRET`) | `questions` à 1, `cout_usd` au-dessus de 0. **À 0 : l'avis ne revient pas, voir le retour arrière** |
| La base vue du site | Même commande, champ `base` | `chiffree: true`, `aller_retour_ms` autour de 15, `connexions` loin de `max_connexions`. **À `false` : arrêter** |
| Route fermée | `verify/comptes-ouverture.temoins.mjs` | `/api/dev/courriels` en 404 |
| Le cron existe | `vercel crons ls` | `/api/v1/taches/quotidienne`, `0 3 * * *` |
| Le cron tourne | `vercel crons run /api/v1/taches/quotidienne` (en bêta d'après sa doc, sinon bouton Run de la page Cron Jobs), puis `outil.mjs jour` | `tache_quotidienne.reussi_le` à l'instant, toutes les étapes `ok`. **Se lit là, pas au journal :** Pro ne garde qu'un jour de journaux |
| Le lendemain | `outil.mjs jour` | `reussi_le` de la nuit, 03:00 UTC à la minute sur Pro |
| Rien en clair | `pg_dump` de la prod, chercher une phrase envoyée au témoin 1 | Absente. Contrôle : l'adresse du témoin s'y lit |
| Effacement réel | Section 8, la répétition à J+8 | Le compte n'y est plus. **Jamais joué :** seuls la destruction de la clé et le rejeu l'ont été |

## 7. La tâche quotidienne

Une seule, chaque jour à 03:00 UTC. **Vercel ne promet ni l'arrivée ni l'unicité** d'un appel, et ne relance pas un échec (doc lue le 05/11). D'où un verrou par ligne, des étapes rejouables, et cette surveillance :

| Ce qui arrive | Ce qui se passe |
|---|---|
| Une étape en panne | Réponse 500, les autres étapes tournent, e-mail à `CLAIRIERE_ALERTE_EMAIL` qui la nomme |
| Plus aucun passage réussi depuis 48 h | E-mail au premier avis de fin de tour, un par jour au plus |
| Un compte effacé est revenu | Retiré, e-mail. Hors restauration, c'est un défaut |

**Limite :** ces alertes passent par le même transport que les codes, et celle du retard ne part que s'il y a du trafic. Transport en panne : journal seul. Un coup d'oeil hebdomadaire à `outil.mjs jour` reste utile.

Une fréquence quotidienne suffit : le droit expiré et le tour sans avis sont déjà tranchés à la lecture (`droitOuvert` dans `droits.ts`, `solderPannes` par sujet dans `compteur.ts`). Le cron ne fait que le ménage et l'e-mail de fin d'accès, qui peut donc partir jusqu'à un jour plus tard.

## 8. Restaurer une sauvegarde

**Le piège :** `effacements` vit dans la base qu'on restaure. Un instantané ne connaît pas les effacements faits après lui : sans l'étape 1 ci-dessous, ces comptes reviennent et le rejeu ne les voit pas (mesuré sur une vraie copie de base le 05/11, `taches.test.ts`).

1. **Avant de restaurer, si la base répond encore :** `curl -H "authorization: Bearer $CRON_SECRET" https://clairiere.eu/api/v1/taches/effacements > effacements.json`
2. Dans Vercel, Settings, Cron Jobs : Disable Cron Jobs. Restaurer : `railway postgres pitr backup list --service Postgres`, puis `railway postgres pitr backup restore <id> --service Postgres`. Elle remplace les données en place (doc `cli/postgres`), jamais dans une base à côté (doc `volumes/backups`). Certificat et mot de passe vivent sur le volume ou le service : rien à reposer côté site (lu, jamais joué).
3. `curl -X POST -H "authorization: Bearer $CRON_SECRET" -H "content-type: application/json" --data @effacements.json https://clairiere.eu/api/v1/taches/effacements`
4. **Témoin :** la réponse donne `retires`, le nombre de comptes revenus et retirés. Rejoué, elle donne 0.
5. Réactiver les crons, ce réglage survit aux retours arrière, puis supprimer `effacements.json`.
6. **Supprimer l'ancien volume,** resté démonté dans le projet avec ses sauvegardes (doc `volumes/backups`) : tant qu'il est là, la phrase des 7 jours est fausse. Mais pas avant d'avoir vérifié la base restaurée.

**Si la base est perdue et ne répond plus :** la liste est perdue. Les comptes effacés depuis le dernier instantané reviennent, un jour au plus si on prend le dernier. Voir `QUESTIONS-MATTEO.md`, 13.

### Répétition, à faire une fois, dès la création de la base

**L'étude prévoyait de restaurer un instantané de J+8 dans une base jetable. Railway ne le permet pas :** une sauvegarde ne se restaure que dans le même projet et le même environnement, à la place des données (doc `volumes/backups`), et une quotidienne ne vit que 6 jours. Le test se joue donc sur un second service, `postgres-repetition`, dans `clairiere-base`, même image, même réglage, jamais lu par la prod. Il coûte moins de 1 USD et dure 8 jours : **il part avec la création de la base, et Matteo décide s'il attend son résultat pour ouvrir.**

| Jour | Geste | Attendu |
|---|---|---|
| J | Migrer `postgres-repetition`, puis `node verify/comptes-repetition.mjs creer` | Le compte y est |
| J+1 | `backup list` montre une sauvegarde S0. `comptes-repetition.mjs effacer`, restaurer S0, `chercher` | **Contrôle positif :** le compte est revenu. Sinon le test ne prouve rien. `effacer` à nouveau |
| J+8 | `backup list`, restaurer la plus ancienne | S0 n'est plus listée, et le compte n'y est pas. **La doc ne dit pas si la copie de S0 portée par le volume restauré garde sa date d'expiration : c'est ce que ce test mesure.** Si elle reste : la phrase des 7 jours est fausse, le dire à l'avis juridique |
| Fin | Supprimer le service `postgres-repetition` | |

## 9. Le paiement réel, en dernier

**Rappels de dates :** construits (ordre 2026-11-05-1345), et éteints. `CLAIRIERE_RAPPELS=on` ouvre l'envoi et retire « bientôt » des offres en même temps : à poser **après le test de Matteo**, avec un redéploiement. Voir section 4. Tout le paiement se fait sur le tableau de bord de Stripe en mode réel, compte déjà actif avec Google Pay et `clairiere.eu` enregistré (relevé par Jarvis le 05/11). `stripe-test-init.mjs` refuse toute clé réelle.

1. **Trois produits et leur prix, en EUR, avec exactement ces clés de recherche :** `clairiere_mois2` (récurrent, mensuel), `clairiere_pack_parcoursup2` et `clairiere_pack_monmaster` (paiement unique). Suffixe 2 depuis le 07/11 : Stripe a refusé de transférer les clés d'origine (`clairiere_mois`, `clairiere_pack_parcoursup`) aux prix provisoires, elles restent sur les prix archivés (14579, 14581). **Le montant se règle ici et nulle part ailleurs** (`stripe.ts`, `prixAffiches`) ; changer de prix sans toucher au code demande de transférer la clé au nouveau prix, sinon une clé neuve et un correctif de `CLES_PRIX`. Une clé mal écrite : `prix introuvable`, sans repli. Le pack Mon Master n'est pas vendu tant que `campagnes` n'a pas sa ligne : aucune date 2027 trouvée le 04/11. TVA et mention de franchise sur les reçus : à l'avis juridique.
2. **Webhook.** Workbench, Webhooks, créer une destination : **votre compte**, format **instantané** (snapshot, pas « léger » que Stripe recommande : le code lit `data.object`), **version d'API `2026-10-28.endive`** (celle de `stripe` 23.1.0 et des événements capturés ; une autre version change la forme : une facture n'a plus de champ `subscription` depuis celle-ci). URL exacte `https://clairiere.eu/api/webhooks/stripe` : `www.clairiere.eu` ne résout pas (mesuré le 05/11), et Stripe tient une redirection pour un échec (doc `webhooks`). **Un événement oublié ne fait rien, sans le dire :** `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_failed`, `charge.refunded`, `charge.dispute.created`. Copier le secret `whsec_` vers `STRIPE_WEBHOOK_SECRET`. Si la console ne propose pas cette version, le dire : un endpoint à une version choisie peut devoir se créer par l'API (doc `webhooks/versioning`).
3. **Clé à droits restreints** (`rk_live_`, acceptée par `verifierCle`), nommée `clairiere-site`, à la place de la clé secrète. Droits **déduits du code, jamais joués** (`rk_test_` non créée, décision de Jarvis) : Prices en lecture, Checkout Sessions, Subscriptions et Customer portal en écriture. Vérifier le webhook ne demande aucun droit. **Correction :** au premier vrai paiement, une erreur 403 nomme le droit manquant dans son corps (doc `keys/restricted-api-keys`) : modifier la clé, sans en changer. Elle se pose en `STRIPE_SECRET_KEY`, sensible, Production seulement, jamais dans un fichier du dépôt.
4. **Portail client,** à enregistrer en mode réel (`/settings/billing/portal`) : la doc `customer-management/integrate-customer-portal` demande de le régler avant usage, pour le test et pour le réel, et une session sans `configuration`, notre cas, prend celle par défaut (`api/customer_portal/sessions/create`). Le compte de test en a une (`bpc_...`, API, 05/11). L'erreur exacte sans configuration réelle n'est pas lue : le témoin est le bouton carte et reçus au premier paiement. **Historique des factures et moyen de paiement : oui. Résiliation, modification, pause, mise à jour du client : non :** Mon compte porte la résiliation, et c'est le seul chemin joué (`parcours-chaine`).
5. Reçus par e-mail de Stripe (Réglages, E-mails clients) : non joués, à activer ou non avec l'avis juridique, comme le nom public du compte, repris dans la mention « vous autorisez [nom] à vous débiter » (`MESURES-STRIPE.md`).
6. `STRIPE_PUBLISHABLE_KEY` en `pk_live_`, et **`CLAIRIERE_STRIPE_REEL=oui`** : sans lui, une clé réelle est refusée (`stripe.ts`).

**Rembourser depuis le tableau de bord :** un remboursement total ferme le droit et annule l'abonnement, tout de suite et sans autre geste. Pour un geste commercial qui garde l'abonnement, rembourser **partiellement** : rien ne change, une alerte le confirme. Annulation en échec : alerte `remboursement-abonnement-actif`, et Stripe rejoue l'événement. Le droit de la clé restreinte (Subscriptions en écriture) n'a pas été joué en réel : un refus suit ce même chemin.

**Non établis :** livraison réelle des webhooks, Apple Pay et Google Pay, police dans le cadre en HTTPS (`MESURES-STRIPE.md`). **Premier vrai paiement, le témoin de tout :** Matteo paie, le droit s'ouvre, l'onglet « Événements envoyés » montre des 200, il se rembourse, `charge.refunded` ferme le droit.

## 10. La console d'administration (ordre 2026-11-08-1238)

Après l'ouverture, indépendante d'elle. Détail, captures et gestes de la console elle-même : `_orientai-ref/console-admin-2026-11-08/` (hors dépôt) et le `README.md` du dépôt de la console.

| Geste | Commande ou lieu | Témoin |
|---|---|---|
| 1. Migration `0007_console.sql` | `pnpm db:migrer` contre la base de prod, comme section 2 | `_migrations` porte `0007_console.sql` ; `activite_jours` existe, vide |
| 2. Clé des codes | Comme la clé maîtresse : fichier de secours `~/.config/clairiere/cle-codes-A-RANGER.txt` (600), `vercel env add CLAIRIERE_CLE_CODES production --sensitive` depuis ce fichier, rangement, suppression | `vercel env ls production` la liste |
| 3. Secret et adresse | `openssl rand -base64 32` pour `CLAIRIERE_CONSOLE_SECRET` (posé ici ET dans le projet de la console), `CLAIRIERE_CONSOLE_EMAIL` en clair | Les deux listés |
| 4. Déploiement du site | Fusion de la branche de la console | `POST /api/v1/console/connexion/demander` sans secret : 401 |
| 5. Moteur | Fusion de la route `/v2/recherche` (OrientIA), qui déploie | `/health` inchangé, `src_v2_sha` identique |

**Ce que la console ne lit jamais :** les conversations, le prénom, la date de naissance, l'adresse IP des sessions. Garantie par `src/lib/comptes/__tests__/console.test.ts` (G1), qui balaie toutes ses routes et rougit sous les leviers `console_fuite_prenom` et `console_fuite_conversation`.

## Retour arrière

| Symptôme | Geste |
|---|---|
| Comptes en cause, à l'étape 6 | Instant Rollback sur Vercel vers le déploiement d'avant. Il restaure aussi la définition des crons (doc lue le 05/11). La base reste, sans lecteur |
| L'avis ne revient pas (`questions` à 0) | D'abord le pare-feu, section 6 : un 429 dans les journaux du moteur. Puis comparer `CLAIRIERE_AVIS_SECRET` des deux côtés et `CLAIRIERE_SITE_URL`. En attendant, les élèves ne sont pas décomptés, le plafond de coût tient |
| Budget ou élèves bloqués | `PROCEDURE-prod-L1.md`, même tableau |
| Tâche qui efface à tort | Disable Cron Jobs immédiatement, le réglage survit aux déploiements. Puis restauration, section 8 |
| Moteur en cause | Retour du site d'abord, puis du moteur (`PROCEDURE-prod-L1.md`) |
| Console en cause | Retirer `CLAIRIERE_CONSOLE_SECRET` du site et redéployer : toutes les routes de la console refusent. Les élèves ne voient rien de la console |
| Secret exposé | `CLAIRIERE_BILLET_SECRET_PRECEDENT` pour le billet (contrat, 2). `CRON_SECRET`, `CLAIRIERE_OUTIL_SECRET`, `CLAIRIERE_CONSOLE_SECRET` : remplacer et redéployer (le dernier des deux côtés). `CLAIRIERE_CLE_CODES` : les codes déjà créés ne se revoient plus avec une clé neuve, ils restent utilisables. **`CLAIRIERE_CLE_MAITRESSE` : aucune rotation construite** |
