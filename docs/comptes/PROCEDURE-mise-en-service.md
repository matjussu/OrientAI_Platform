# Mise en service réelle des comptes (gestes de Matteo)

**Rien de ce fichier n'a été joué en réel.** Aucun compte Scaleway, aucun vrai e-mail, aucune base de prod à ce jour (05/11). Ce qui a été joué en local est dit à chaque étape, le reste est marqué « jamais joué ». Le paiement réel a sa dernière étape.

**C'est `CLAIRIERE_COMPTES=on` qui ouvre, et rien d'autre (décision 14333 de Matteo).** Absente ou autre valeur que `on` exact : fermé. Le code peut donc partir sur `main` avant tout le reste, et la vraie base peut être posée et vérifiée sans que le site la lise. Fermé, le site est celui de `main` : mêmes écrans, mêmes appels, même billet (mesure : `verify/comptes-ferme.verif.mjs`), et les adresses du compte répondent 404. **Elle se fige au build :** basculer demande un redéploiement (doc Vercel `environment-variables`, lue le 05/11). **Limite :** après le premier paiement réel, refermer couperait l'accès à des élèves qui ont payé.

## 0. Avant de commencer

| Geste | Pourquoi |
|---|---|
| Micro-entreprise, avis juridique, prix | Brief du chantier. Relire aussi `QUESTIONS-MATTEO.md` |
| **Vercel Pro** | L'offre Hobby est réservée à un usage personnel et non commercial (doc Vercel `plans/hobby`, lue le 05/11). Le projet était en Hobby le 05/11 |
| Compte Scaleway, identité validée | Base, e-mails. Budget par clé en console, jamais posé ni essayé (`MESURES-L0.md` du moteur) |
| DPA Railway et relevé des autres fournisseurs, mode sans conservation chez Mistral | Étude v2, section 10 |

## 1. Le plafond et la fuite : L1

`docs/comptes/PROCEDURE-prod-L1.md` du moteur, en entier, PR moteur #311 puis site #129. **À faire sans attendre le reste :** connaître un `conversation_id` y donne encore l'historique de cette conversation, et la fuite ne se ferme que quand le site signe (`RAPPORT-revue-froid.md`).

## 2. La base

1. Créer le PostgreSQL 17 chez Scaleway, à Paris. Instantané **quotidien, conservé 7 jours** : la phrase « effacé des sauvegardes sous 7 jours » en dépend (étude du 03/11, 7.4). Chiffrement au repos activé.
2. Depuis ce poste : `DATABASE_URL=<url de prod> pnpm db:migrer`.

**Témoin :** `SELECT count(*) FROM _migrations` rend le nombre de fichiers de `db/migrations`, et `SELECT reussi_le FROM taches_passages` rend une ligne à la date du geste. C'est le point de départ du retard de la tâche quotidienne.

## 3. Les variables

**Toutes en scope Production seulement.** Une préversion qui verrait `DATABASE_URL` pourrait écrire dans la vraie base. **Témoin :** `vercel env ls preview` ne liste aucun nom de ce tableau, hors `ORIENTIA_API_URL` et `ORIENTIA_API_KEY` déjà posées. Secrets : `openssl rand -base64 32`, sauf mention.

**Site, Vercel**

| Nom | Valeur | Si elle manque |
|---|---|---|
| `CLAIRIERE_COMPTES` | `on`, **posée en dernier, à l'étape 6** : c'est l'ouverture. `next.config.ts` en tire `NEXT_PUBLIC_CLAIRIERE_COMPTES`, à ne jamais poser à la main | Comptes fermés |
| `DATABASE_URL` | URL de la base. Lue seulement une fois ouvert | Ouvert : mode `pause`, motif `indisponible` |
| `CLAIRIERE_BASE_CA` | Certificat de la base. Sans lui, le TLS n'est pas vérifié | |
| `CLAIRIERE_BASE_CONNEXIONS` | Facultatif, 5 par instance (supposé) | |
| `BETTER_AUTH_SECRET` | Secret | Connexion impossible |
| `BETTER_AUTH_URL` | `https://<domaine>` | Repli sur l'URL de déploiement : liens et cookies faux |
| `CLAIRIERE_CLE_MAITRESSE` | 32 octets en base64. **À garder aussi hors de Vercel : la perdre rend toutes les conversations illisibles.** Scaleway Key Manager reste à brancher | Tout échoue, jamais de repli en clair |
| `CLAIRIERE_SUJET_SECRET`, `CLAIRIERE_BILLET_SECRET` | Déjà posés à l'étape 1 | |
| `CLAIRIERE_AVIS_SECRET` | Secret, le même que sur Railway | Tous les avis refusés |
| `CLAIRIERE_OUTIL_SECRET` | Secret, gardé sur ce poste | L'outil refuse tout |
| `CRON_SECRET` | Secret, **16 caractères au moins**. Le seul nom que Vercel envoie de lui-même (doc `cron-jobs/manage-cron-jobs`, lue le 05/11) | Tâche refusée, donc alerte à 48 h |
| `CLAIRIERE_ALERTE_EMAIL` | Adresse de Matteo, **hors du domaine envoyeur si possible** | Alertes au journal seul |
| `SCALEWAY_TEM_CLE`, `SCALEWAY_PROJET`, `CLAIRIERE_COURRIEL_DE` | Console Scaleway, adresse du domaine vérifié | Aucun e-mail, donc aucune connexion |

**Réglages facultatifs**, défauts dans `src/lib/comptes/reglages.ts` et `auth.ts` : `CLAIRIERE_QUOTA_SEMAINE`, `CLAIRIERE_QUESTIONS_SANS_COMPTE`, `CLAIRIERE_SEUIL_JOUR`, `CLAIRIERE_SAMEDI_HEURE`, `CLAIRIERE_VISITEURS_PAR_ADRESSE`, `CLAIRIERE_VISITEURS_JOUR`, `CLAIRIERE_VISITEURS_PAR_MINUTE`, `CLAIRIERE_SOLDE_PANNE_MINUTES`, `CLAIRIERE_CODES_PAR_IP`.

**Déjà là et à garder :** `ORIENTIA_API_URL`, `ORIENTIA_API_KEY`.

**Jamais en production :** `CLAIRIERE_DEV_COURRIELS` et `CLAIRIERE_COURRIEL` (absente, elle vaut `scaleway` en production ; `affiche` y fait échouer tout envoi), `CLAIRIERE_SABOTAGE`, `CLAIRIERE_SABOTAGE_BILLET`, `CLAIRIERE_SABOTAGE_COMPTES`. **Témoin :** `vercel env ls production` ne les liste pas.

**Posées par la plateforme ou réservées aux tests, rien à faire :** `NODE_ENV`, `VERCEL_ENV`, `VERCEL_URL`, `VERCEL_BRANCH_URL`, `VITEST`, `CLAIRIERE_TEST_BASE`, `NOMS_MESURE`, `NOMS_ECARTS_SABOTAGE`.

**Moteur, Railway** (poser une variable y redéploie le dernier commit de `main`) : `CLAIRIERE_AVIS_SECRET` et `CLAIRIERE_SITE_URL` à l'étape 5.

## 4. Les e-mails

Domaine vérifié chez Scaleway, SPF, DKIM, DMARC dans le DNS. **Le transport est écrit d'après la doc, jamais joué** : `courriel.ts` est à relire si le premier envoi échoue. Les boîtes scolaires n'ont jamais été mesurées.

**Répétition, avant toute ouverture :** une préversion avec sa propre base jetable, jamais celle de prod, et ces variables en scope Preview. Sans `CLAIRIERE_DEV_COURRIELS`, la route des e-mails affichés y est fermée (404) : le code n'arrive que par un vrai e-mail. **Témoin :** un code reçu sur une boîte Gmail et une boîte scolaire, en moins d'une minute, et hors spam.

## 5. Le moteur

1. Fusion `chantier/comptes` vers `main` du moteur. **Témoin :** `railway deployment list` en SUCCESS, `GET /health` : `v2.src_v2_sha` toujours `e9f4e54923d4`.
2. `CLAIRIERE_AVIS_SECRET` et `CLAIRIERE_SITE_URL=https://<domaine>` sur Railway, **avant la fusion du site** : sans avis, chaque tour se solde en panne après 10 minutes, en faveur de l'élève, donc le quota ne compte rien. D'ici la fusion du site, l'avis reçoit un 404 et le moteur n'insiste pas (contrat, 4 ; lu, jamais joué en prod). **Témoin :** `GET /health` vert.

## 6. Le site : c'est l'ouverture

La fusion de `chantier/comptes` vers `main` du site peut se faire à tout moment, fermée, sans ouvrir : le témoin est `/api/v1/moi` en 404 et `/rendez-vous` qui garde sa page. **Le cron de `vercel.json` part avec la fusion** (doc `cron-jobs`, lue le 05/11) : fermé, il reçoit un 404 par jour, sans effet.

**L'ouverture :** `CLAIRIERE_COMPTES=on` en Production seulement, `DATABASE_URL` posée, puis un redéploiement. **Témoin d'avant :** `curl -i https://<domaine>/api/v1/moi` passe de 404 à 200.

**Retour arrière avant le premier paiement :** retirer la variable, redéployer. Le navigateur n'efface rien tant que les comptes sont fermés.

**Témoins, dans l'ordre :**

| Quoi | Comment | Attendu |
|---|---|---|
| Connexion réelle | Depuis un navigateur : adresse, code reçu, âge, question | La réponse arrive, `reste` passe à 4 |
| L'avis | `node scripts/comptes/outil.mjs jour` (`CLAIRIERE_URL`, `CLAIRIERE_OUTIL_SECRET`) | `questions` à 1, `cout_usd` au-dessus de 0. **À 0 : l'avis ne revient pas, voir le retour arrière** |
| Route fermée | `curl -i https://<domaine>/api/dev/courriels?a=x` | 404 |
| Le cron existe | `vercel crons ls` | `/api/v1/taches/quotidienne`, `0 3 * * *` |
| Le cron tourne | `vercel crons run /api/v1/taches/quotidienne` (en bêta d'après sa doc, sinon bouton Run de la page Cron Jobs), puis `outil.mjs jour` | `tache_quotidienne.reussi_le` à l'instant, toutes les étapes `ok`. **Se lit là, pas au journal :** Hobby ne garde qu'une heure de journaux, Pro un jour |
| Le lendemain | `outil.mjs jour` | `reussi_le` de la nuit, 03:00 UTC à la minute sur Pro, dans l'heure sur Hobby |
| Rien en clair | `pg_dump` de la prod, chercher une phrase envoyée au témoin 1 | Absente. Contrôle : l'adresse du témoin s'y lit |
| Effacement réel | Supprimer le compte de test, attendre, restaurer un instantané de **J+8** dans une base jetable | Le compte n'y est plus (étude du 03/11, 7.4). **Jamais joué :** seuls la destruction de la clé et le rejeu l'ont été |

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

1. **Avant de restaurer, si la base répond encore :** `curl -H "authorization: Bearer $CRON_SECRET" https://<domaine>/api/v1/taches/effacements > effacements.json`
2. Dans Vercel, Settings, Cron Jobs : Disable Cron Jobs. Restaurer l'instantané.
3. `curl -X POST -H "authorization: Bearer $CRON_SECRET" -H "content-type: application/json" --data @effacements.json https://<domaine>/api/v1/taches/effacements`
4. **Témoin :** la réponse donne `retires`, le nombre de comptes revenus et retirés. Rejoué, elle donne 0.
5. Réactiver les crons, ce réglage survit aux retours arrière, puis supprimer `effacements.json`.

**Si la base est perdue et ne répond plus :** la liste est perdue. Les comptes effacés depuis le dernier instantané reviennent, un jour au plus si on prend le dernier. Voir `QUESTIONS-MATTEO.md`, 13.

## 9. Le paiement réel, en dernier

Rappels de dates à construire juste avant (brief du chantier). Puis `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET` de production, et `CLAIRIERE_STRIPE_REEL=oui` : sans ce dernier, une clé réelle est refusée (`stripe.ts`). Prix réels sous les clés de recherche `clairiere_mois`, `clairiere_pack_parcoursup`, `clairiere_pack_monmaster` : `stripe-test-init.mjs` refuse toute clé réelle, ils se posent à la main. Webhook vers `https://<domaine>/api/webhooks/stripe`, abonné à ces événements. **Un événement oublié ne fait rien, sans le dire :** `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_failed`, `charge.refunded`, `charge.dispute.created`. Écarts et mesures : `docs/comptes/MESURES-STRIPE.md`, dont Apple Pay, Google Pay et la livraison réelle des webhooks, non établis.

## Retour arrière

| Symptôme | Geste |
|---|---|
| Comptes en cause, à l'étape 6 | Instant Rollback sur Vercel vers le déploiement d'avant. Il restaure aussi la définition des crons (doc lue le 05/11). La base reste, sans lecteur |
| L'avis ne revient pas (`questions` à 0) | Comparer `CLAIRIERE_AVIS_SECRET` des deux côtés et `CLAIRIERE_SITE_URL`. En attendant, les élèves ne sont pas décomptés, le plafond de coût tient |
| Budget ou élèves bloqués | `PROCEDURE-prod-L1.md`, même tableau |
| Tâche qui efface à tort | Disable Cron Jobs immédiatement, le réglage survit aux déploiements. Puis restauration, section 8 |
| Moteur en cause | Retour du site d'abord, puis du moteur (`PROCEDURE-prod-L1.md`) |
| Secret exposé | `CLAIRIERE_BILLET_SECRET_PRECEDENT` pour le billet (contrat, 2). `CRON_SECRET`, `CLAIRIERE_OUTIL_SECRET` : remplacer et redéployer. **`CLAIRIERE_CLE_MAITRESSE` : aucune rotation construite** |
