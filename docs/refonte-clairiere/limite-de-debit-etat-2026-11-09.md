# Limite de débit par élève : état au 09/11 et suite

Ordre 2026-11-09-1225 (Jarvis), pièce 1 du lot « mise en vente ». Reprend `limite-de-debit-phase1.md` (16/10), qui reste
comme trace : beaucoup de ce qu'il décrivait a changé, et certaines de ses lignes sont fausses aujourd'hui (section 1).

Toutes les mesures ci-dessous datent du 09/11/2026 (vers 11h40-12h40 UTC), sauf mention contraire. Code lu : site `main`
8b0dc4c, moteur `main` 25ab0f5d.

## 1. Ce qui a changé depuis le 16/10

| Sujet | 16/10 | 09/11, et la mesure |
|---|---|---|
| Offre Vercel | Hobby, règle de limite refusée (401) | Pro (Jarvis, 08/11, API `/v2/teams`). Une règle de limite **existe** en prod, donc la création est acceptée sur notre compte (section 3) |
| Région des fonctions | iad1 (Washington) | cdg1 : `vercel.json`, `"regions": ["cdg1"]` ; décision du 16/10 « fonctions à Paris » (QG) |
| Comptes et compteur | absents | en prod depuis le 05/11, 16h30 (QG, décision « Comptes et paiement réel ouverts en prod ») ; `CLAIRIERE_COMPTES` et `DATABASE_URL` posées en Production (`vercel env ls production`, noms seuls) |
| Billet signé site vers moteur | absent | moteur en `exige` : `GET /health`, bloc `billet` = `{"etat": "exige", "anomalie": null, "secret": true, "sabotage": null}`. Sans billet valide, le moteur refuse le flux et les appels courts (401) |
| Titre et résumé | Mistral en direct, clé du site, sans limite | passent par le moteur `/v2/court` (route.ts, `appelCourt`), avec billet : titre une fois par tour lancé (`prendre_titre`), résumé 5 par sujet et par jour (`court.py`, `RESUMES_PAR_JOUR`), 60 par minute et par sujet, budget du jour. `MISTRAL_API_KEY` n'est plus lue par `src` (`git grep`, 0 lecteur) |
| Limite du moteur sur le flux | par adresse de sortie Vercel (un compteur pour tous) | par **sujet du billet** : 10 par minute (`_check_rate_limit(..., sujet=billet.sujet)`), verrou d'un tour à la fois par sujet |
| Fiches et signalements | par adresse de sortie Vercel | **inchangé** : le relais n'envoie pas de billet, le moteur compte par `x-forwarded-for` (server.py, `v2_fiches` et `v2_signalements`). C'est le seul reste de B368 côté élèves ; corrigé par les deux PR de cette pièce (section 4) |

Ce que le compteur du site borne déjà, avant le moteur (`compteur.ts`, `reglages.ts`, valeurs par défaut, aucune variable
`CLAIRIERE_VISITEURS_*` ni `CLAIRIERE_SEUIL_JOUR` posée en Production) :
- sans compte, par adresse hachée avec le jour (`entreeAdresse` : `ip:<x-vercel-forwarded-for>:<jour de Paris>`, puis HMAC) :
  30 questions par minute (au-delà, le mur local, sans appel au moteur), 20 par jour, 1 question par visiteur, 50
  visiteurs par jour pour tout le site ;
- avec compte : 5 par semaine en gratuit, 40 par jour au plus (pause jusqu'à minuit) ;
- le moteur ajoute un plafond de dépense du jour : 30 USD, 20 tours en vol, part des visiteurs sans compte à 50 %
  (`/health`, bloc `budget`).

Autres limites posées depuis :
- connexion par code (Better Auth, `auth.ts`) : limite en base par `x-vercel-forwarded-for`, 30 codes par minute et par
  adresse (`CLAIRIERE_CODES_PAR_IP`, choisi large pour un lycée), plus une limite par adresse e-mail (`prendreEnvoiCode`) ;
- console (#153, `console/porte.ts`) : 3 codes et 5 essais par 10 minutes et par adresse, code lié à l'adresse qui l'a
  demandé.

## 2. Inventaire des routes (site main 8b0dc4c)

| Route du site | Va vers | Limites aujourd'hui | Coût d'un appel |
|---|---|---|---|
| POST /api/v1/ask/stream | moteur /v2/answer/stream | compteur du site (section 1) ; moteur 10/min par sujet, budget du jour | un tour du cerveau |
| POST /api/v1/titre | moteur /v2/court | une fois par tour lancé ; 60/min par sujet ; budget | un appel court (mistral-small) |
| POST /api/v1/summarize | moteur /v2/court | 5 par sujet et par jour ; 60/min par sujet ; budget | un appel court |
| GET /api/v2/fiches | moteur /v2/fiches | moteur 60/min, **compteur partagé** par sortie Vercel (corrigé ici) | lecture SQLite, aucun modèle ; mais le moteur n'a qu'un worker |
| POST /api/v1/signalements | moteur /v2/signalements | moteur 10/min, **compteur partagé** (corrigé ici) | une écriture sur le volume |
| /api/auth/* | Better Auth | 30 codes/min par adresse + par e-mail | un e-mail (Brevo) |
| /api/v1/moi, profil, compte, conversations, donnees, rendez-vous, codes, offres, paiement, abonnement, parent | base, Stripe, Brevo | aucune limite de débit propre ; session ou jeton exigés selon la route | une à quelques requêtes en base |
| /api/v1/console/* (dont formations/recherche et fiches) | base, moteur | secret de la console + session ; codes 3/10 min par adresse ; moteur `recherche:` 30/min et `fiches:` 60/min, par sortie Vercel (une seule personne, sans effet) | base, lecture moteur |
| POST /api/v1/moteur/avis et /alerte | base | secret partagé avec le moteur | écriture en base |
| /api/v1/taches/* | base | `CRON_SECRET` | tâche planifiée |
| /api/v1/outil/* | base | `CLAIRIERE_OUTIL_SECRET` | base |
| POST /api/webhooks/stripe | base | signature Stripe | base |
| GET /api/health | rien | aucune | aucun |
| POST /api/v1/ask | rien | 410 | aucun |
| GET /api/v1/sonde-duree | rien | 404 en production | aucun |
| POST /api/essai-stripe | rien en prod | 404 en production | aucun |

Ce qui reste exposé à une rafale d'une même adresse : chaque appel aux routes du tableau qui touchent la base est une
invocation de fonction et une requête en base, sans limite par adresse côté site. Le coût en modèle, lui, est borné par
sujet et par jour (compteur, billet, budget du moteur).

## 3. Le pare-feu Vercel tel qu'il est

`vercel firewall rules ls` puis `rules inspect` (configuration « live ») : deux règles, actives, dans cet ordre.

| # | Nom | Condition | Action |
|---|---|---|---|
| 1 | Rate limit /api/v1/ (LOG) | chemin commençant par `/api/v1/` | limite, fenêtre fixe, clé `ip`, 30 par 60 s, action **log** |
| 2 | Appels de service Clairiere | chemin commençant par `/api/v1/moteur/`, `/api/v1/taches/`, `/api/v1/outil/`, `/api/v1/console/`, ou égal à `/api/webhooks/stripe` | contournement (bypass) |

Plus les protections de la plateforme : protection anti-robots gérée (challenge), atténuation DoS du système.

Actions du pare-feu sur 14 jours (`vercel metrics vercel.firewall_action.count --since 14d`, groupées par règle et par action) :

| Règle | Action | Total |
|---|---|---|
| (aucune) | allow | 8 721 |
| sys_dos_mitigation | deny | 4 114 |
| sys_dos_mitigation | challenge | 964 |
| managed_bot_protection | challenge | 480 (3 échoués, 2 résolus) |
| Appels de service Clairiere | bypass | 153 |
| Rate limit /api/v1/ (LOG) | (rien) | **0** |

Lecture :
- la création d'une règle de limite est acceptée sur Pro (la règle est là et `valid: true`). Qui l'a posée et quand : non
  écrit dans la configuration, à confirmer par Jarvis ;
- **0 événement pour la règle en Log ne prouve pas qu'elle compte bien.** Deux causes possibles, non départagées : aucune
  adresse n'a dépassé 30 appels par minute, ou les actions `log` ne remontent pas dans cette métrique. Il manque un
  témoin positif (section 4, A2) ;
- **la règle 1 couvre aussi les appels de service**, parce que `/api/v1/moteur/avis` et les autres chemins de la règle 2
  commencent par `/api/v1/`, et la règle 1 passe avant. Le moteur envoie un avis par tour depuis Railway (une seule
  adresse de sortie, supposé). Passée en blocage telle quelle, au-delà de 30 tours par minute sur tout le site, les avis
  seraient refusés et les tours soldés comme pannes. Que le bypass placé en 2 protège quand même de la règle 1 n'est pas
  établi : la doc n'a pas été relue, et l'ordre inverse supprime la question ;
- 30 par minute et par adresse sur tout `/api/v1/` est trop bas pour un lycée derrière une seule adresse : une question
  coûte au moins un flux, un titre au premier tour et une sauvegarde de conversation, plus `/moi` au chargement des
  pages (7 appelants dans `src`, `git grep -E "lireMoi|/api/v1/moi"` hors tests ; combien partent par page n'est pas mesuré). Une classe de 35 élèves qui posent chacun 2 questions par minute fait
  de l'ordre de 150 à 250 appels par minute (estimé, non mesuré).

## 4. Solution et recommandation

**Recommandation : B pour compter par élève (fait pour le flux, le titre et le résumé ; complété ici pour les fiches et
les signalements), A comme filet par adresse contre les rafales, une fois la règle corrigée et son témoin joué.**
Les deux ne font pas le même travail : B donne à chaque élève son propre compteur au moteur, même derrière le NAT d'un
lycée ; A arrête une rafale avant qu'elle n'invoque une fonction et ne touche la base, ce que B ne fait pas.

### B, complété (code de cette pièce, deux PR brouillon)

- Moteur (OrientIA, `fix/debit-fiches-par-sujet`) : `/v2/fiches` et `/v2/signalements` lisent le billet s'il est là et
  comptent par son sujet. Facultatif même en `exige` : la console relaie les fiches sans billet et garde le compteur de
  l'adresse, séparé de ceux des élèves. Billet faux : 401.
- Site (`dev/limite-debit-etat`) : les deux relais signent un billet de lecture (rien n'est réservé), avec la même
  entrée que le titre : compte, visiteur au cookie, sinon l'adresse du jour. Coût ajouté : une lecture de session en base
  par appel de fiches quand le compteur est actif (`entreeDe`).
- Ordre de déploiement : indifférent. Un moteur ancien ignore l'en-tête ; un moteur neuf sans billet compte par adresse,
  comme aujourd'hui. Les deux attendent un go.
- Témoins (règle 9) :
  - moteur : `tests/api/test_debit_par_sujet_fiches.py`, 6 tests verts ; rejoués sur une copie de `main` (git archive),
    4 rouges sur 6 ; levier `ORIENTIA_SABOTAGE_PROD=debit_par_adresse` qui rougit ; suite `tests/api` 489 verts ;
  - site : `route.debit.test.ts`, 4 verts ; levier existant `CLAIRIERE_SABOTAGE_BILLET=non_signe` (le relais de `main`
    n'envoie pas de billet, comme sous le levier), 2 rouges sur 4 ; suite vitest entière 869 verts.
- Ce qui n'est pas établi : la latence ajoutée par la lecture de session sur les fiches (non mesurée), et le compte
  réel de fiches demandées par une classe (le plafond de 60 par minute et par élève reste supposé).

### A, à corriger avant tout blocage (gestes de prod, chacun sur go)

1. Mettre la règle « Appels de service Clairiere » **avant** la règle de limite (ou exclure ses chemins de la règle 1).
2. Témoin positif, en Log : depuis une seule adresse, 40 appels en moins d'une minute vers `/api/v1/sonde-duree` (404 en
   production, aucun moteur, aucune base), puis lire `vercel.firewall_action.count` filtré sur la règle. Si curl est
   arrêté avant par la protection anti-robots, le jouer depuis le navigateur. Sans ce témoin, le 0 de la section 3 ne dit
   rien.
3. Resserrer le périmètre et relever le seuil pour un lycée : une règle sur les routes qui coûtent
   (`/api/v1/ask/stream`, `/api/v1/titre`, `/api/v1/summarize`) à 150 par 60 s et par adresse, une autre sur les fiches
   (`/api/v2/fiches`, aujourd'hui hors de `/api/v1/`) à 600 par 60 s. Seuils estimés, pas mesurés : à relire après une
   semaine de Log sur le trafic réel, avant de passer en blocage.
4. Le corps du 429 renvoyé par le pare-feu n'est pas mesuré ; le site attend notre JSON. À mesurer au premier blocage,
   et à lire dans le message de l'élève (« Beaucoup de questions en peu de temps : attends une minute et renvoie la
   tienne. », phase 1, section 4).

### Hors de cette pièce, signalé

- `MISTRAL_API_KEY` reste posée en Production (39 jours) alors qu'aucun code de `src` ne la lit : une clé de dépense sans
  usage. La retirer est un geste de prod (go).
- Les routes en base sans limite propre (section 2) restent couvertes par la seule protection de la plateforme jusqu'à A.

## 5. Pour Matteo

1. Les questions, titres et résumés sont déjà comptés élève par élève en prod. Les fiches et les signalements, non : un
   seul compteur pour tous les élèves. Les deux PR leur donnent un compteur par élève.
2. Vérifier : sur chaque PR, le test nommé plus haut est vert ; il était rouge sur l'ancien code. À la main, il faudrait
   ouvrir 60 fiches en une minute : trop long pour être un vrai contrôle.
3. Le pare-feu de Vercel a déjà une règle de limite, en simple observation. Ne pas la passer en blocage telle quelle :
   elle bloquerait un lycée et les appels du moteur. Trois corrections à valider (section 4, A).
4. À retirer quand tu veux : la clé Mistral du site, qui n'est plus lue par aucun code.
