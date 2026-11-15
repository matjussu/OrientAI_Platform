# Second essai de bout en bout de la mémoire, site et moteur en local (nuit du 15/11/2026, 03:08 à 03:15)

Demande de Jarvis (contrôle donné par Matteo, 15430), plafond 0,50 USD, tours réels, sous le verrou lourd (tenu de 03:08:48 à 03:15:19).
Ce que le premier essai (`2026-11-15-bout-en-bout.md`) n'avait pas joué : le Oui au bouton avec le vrai moteur, le résumé par `/v2/court`,
un retrait de Ma liste par la route, et le texte de la réponse après redémarrage du moteur. Aucun secret ici.

## Ce qui tournait

- **Site** : copie jetable de `5dbc39a` (tête de `feat/memoire-eleve`), `next dev` sur 127.0.0.1:3108, base neuve `clairiere_e2e_memoire2`
  (migrations jusqu'à 0014), supprimée après l'essai.
- **Moteur** : worktree `OrientIA-wt-vitesse2`, HEAD `beeaf6c2` ; `git diff e32f3efa HEAD -- src/` : 0 ligne, `src/` propre. `/health` avant
  chaque phase : `ok` vrai, v2w, `src_v2_sha` 2c3495cddeab, `corpus_sha` 0638f3ff19b4, mémoire `on` et effective avec son secret, billet
  `exige` avec secret, relecture `comptage`. Même commande que le premier essai, site en 3108.
- **Script** : `scripts/memoire/essai-bout-en-bout-2.mjs`, deux phases, le moteur redémarré entre elles (PID lu sur le port 8010). Garde de
  budget : aucun tour nouveau au-delà de 0,40 USD dépensés.

## Témoins

| Témoin | Mesure | Verdict |
|---|---|---|
| (1) Contradiction, puis Oui par la route du site | A1 : « J'habite à Bordeaux… » écrit `commune = Bordeaux`. A2 : « j'habite maintenant à Lyon » : le moteur **propose** (`done.memoire.propositions` = `[{n: 1, commune, modif, Lyon, lies: 69123, avant: Bordeaux}]`), rien d'écrit. `POST /api/v1/memoire/reponse` (Oui) appelé dès la fin du flux : **409, 409, 409, puis 200**. Après : `commune = Lyon`, ligne de trace `modif`, `avant: Bordeaux`, `par: bouton`, annulable | vert |
| (3) Ajout de Claire à Ma liste, puis Retirer par la route | même tour A2 : `done.liste_ajouts` = `[psup:8275]` (Claire a pris le BUT Informatique de Lyon 1), en base `origine: claire` ; `POST /api/v1/liste/gestes` `retirer` : 200, la formation n'est plus dans la liste | vert |
| (4) Tour après redémarrage du moteur, texte capté | A3 : « Et dans ma ville, il y a des formations en alternance pour ça ? ». Journal du site : `depart: reprise`. Réponse : « Oui : à Lyon, j'ai trouvé 17 formations en informatique en apprentissage… » : la ville n'est pas redemandée, Lyon (la valeur après le Oui) est citée, Bordeaux ne l'est pas | vert |
| (2) Résumé par `/v2/court` à la première question d'une nouvelle conversation | conversation A rangée sur le serveur (`PUT /api/v1/conversations`, 200), puis première question de B : un résumé rangé, **texte du moteur** (pas la ligne de secours) : « L'utilisateur cherchait des formations pour devenir développeur web après le bac, en alternance ou non, et hésitait entre plusieurs options à Bordeaux puis à Lyon. » Ni Il ni Elle en tête, pas le titre de la conversation. Journal du moteur : `usage: memoire`, `texte: true` | vert |

**Coût réel** : 0,408106 USD pour 4 tours (somme de `tours.cout_usd`), plus 0,000082 USD pour le résumé (journal du moteur) : **0,408188 USD**.
**Délai de l'avis à l'envoi** (`delai_solde_ms`, journal du site) : 495, 120, 61, 405 ms. Avec le premier essai (493, 86, 78, 65 ms) : 8 mesures, toutes sous 0,5 s ; les réessais du bouton (5 à 2 s) couvrent largement.

Observations, sans verdict :
- A2 : Claire a aussi répondu par « C'est fait : le BUT - Informatique de l'IUT Lyon 1… est ajouté à ta liste » alors que l'élève visait le
  premier BUT cité (Bordeaux, `psup:4345`). L'outil a ajouté un identifiant rendu dans la conversation, comme le contrat le veut ; le choix
  de la fiche est le modèle, côté moteur.
- Le résumé dit « L'utilisateur » (textes 15426 de Matteo côté moteur : prénom jamais envoyé).

## Journal du site (lignes de la route de réception, sans contenu)

```
{"level":"info","route":"/api/v1/moteur/memoire","ecrit":true,"allumee":true,"avant_oubli":false,"depart":"memoire","reprise":"rangee","changements":{"ecrits":2,"ignores":[]},"liste":"ignoree","fiches_indisponibles":false,"profil_refuses":[],"delai_reservation_ms":39877,"delai_solde_ms":495}
{"level":"info","route":"/api/v1/moteur/memoire","ecrit":true,"allumee":true,"avant_oubli":false,"depart":"reprise","reprise":"rangee","changements":"ignores","liste":{"ajoutees":1,"pleine":0,"introuvables":0,"retirees":0},"fiches_indisponibles":false,"profil_refuses":[],"delai_reservation_ms":42850,"delai_solde_ms":120}
{"level":"info","route":"/api/v1/moteur/memoire","ecrit":true,"allumee":true,"avant_oubli":false,"depart":"reprise","reprise":"rangee","changements":"ignores","liste":"ignoree","fiches_indisponibles":false,"profil_refuses":[],"delai_reservation_ms":92210,"delai_solde_ms":61}
{"level":"info","route":"/api/v1/moteur/memoire","ecrit":true,"allumee":true,"avant_oubli":false,"depart":"memoire","reprise":"rangee","changements":{"ecrits":2,"ignores":[]},"liste":"ignoree","fiches_indisponibles":false,"profil_refuses":[],"delai_reservation_ms":121577,"delai_solde_ms":405}
```

## Journal du moteur (lignes HTTP, de résumé ; request_id masqués)

```
2026-11-15 03:13:00,878 [INFO] HTTP Request: POST http://127.0.0.1:3108/api/v1/moteur/avis "HTTP/1.1 200 OK"
2026-11-15 03:13:00,939 [INFO] HTTP Request: POST http://127.0.0.1:3108/api/v1/moteur/memoire "HTTP/1.1 204 No Content"
2026-11-15 03:13:02,099 [INFO] {"route": "/v2/court", "request_id": "…", "usage": "memoire", "cout_usd": 8.2e-05, "texte": true}
INFO:     127.0.0.1:38198 - "POST /v2/court HTTP/1.1" 200 OK
2026-11-15 03:15:02,554 [INFO] HTTP Request: POST http://127.0.0.1:3108/api/v1/moteur/avis "HTTP/1.1 200 OK"
2026-11-15 03:15:02,964 [INFO] HTTP Request: POST http://127.0.0.1:3108/api/v1/moteur/memoire "HTTP/1.1 204 No Content"
2026-11-15 03:10:21,079 [INFO] HTTP Request: POST http://127.0.0.1:3108/api/v1/moteur/avis "HTTP/1.1 200 OK"
2026-11-15 03:10:21,578 [INFO] HTTP Request: POST http://127.0.0.1:3108/api/v1/moteur/memoire "HTTP/1.1 204 No Content"
2026-11-15 03:11:04,765 [INFO] HTTP Request: POST http://127.0.0.1:3108/api/v1/moteur/avis "HTTP/1.1 200 OK"
2026-11-15 03:11:04,893 [INFO] HTTP Request: POST http://127.0.0.1:3108/api/v1/moteur/memoire "HTTP/1.1 204 No Content"
```

## Sortie du script

```
OK   A1 : avis sûr et envoi reçu : {"etat":"solde","avis_sur":true,"memoire":true}
OK   A1 : la ville écrite dans la mémoire : commune = Bordeaux
A1 formations citées : ["psup:4345 BUT - Informatique","psup:4299 BTS - Services - Services informatiques aux organisations","psup:31074 Licence - Portail Sciences et technologies","psup:4331 BUT - Métiers du multimédia et de l'internet","psup:36038 Formation Bac + 3 - Bachelor Développeur web et application","psup_app:46107 Formation professionnelle - Concepteur développeur d'applications (Bac +3) - en apprentissage","psup:26338 Licence - Informatique - Parcours International"]
OK   A2 : le moteur propose au lieu d'écrire (done.memoire.propositions) : [{"champ":"commune","type":"modif","valeur":"Lyon","lies":{"code_insee":"69123"},"n":1,"avant":"Bordeaux"}]
A2 réponse (extrait) : C'est fait : le BUT - Informatique de l'IUT Lyon 1, site de Villeurbanne Doua, est ajouté à ta liste. **Ses chiffres** (session 2025, formation publique et sélective) - 125 places, 4 997 candidats ayant postulé. - Ce n'est pas une chance d'être admis, ça varie selon le dossier. - Parmi les admis : 54 % de bacs généraux, 46 % de bacs technologiques. **Après le diplôme** (diplômés 2024, informatique, Université Claude Bernard Lyon 1) - Diplômés sortis des études en emploi salarié en France : 1 sur 2 à 6 mois, 6 sur 10 à 12 mois, 7 sur 10 à 18 mois. Ce taux porte sur 44 diplômés sortis des études
OK   témoin 1 : 409 tant que l'envoi n'est pas là, puis 200 : statuts 409, 409, 409, 200
OK   témoin 1 : la case écrite après le Oui : commune = Lyon ; dernier changement {"id":"kzFWWr58","le":"2026-11-15T02:11:05.138Z","champ":"commune","rubrique":"Ville","type":"modif","valeur":"Lyon","avant":"Bordeaux","par":"bouton","annulable":true}
OK   témoin 3 : un ajout de Claire dans Ma liste : done.liste_ajouts ["psup:8275"] ; en base ["psup:8275"]
OK   témoin 3 : Retirer par la route : statut 200
{"phase":"1","rouges":[]}
A3 réponse (texte complet) : Oui : à Lyon, j'ai trouvé 17 formations en informatique en apprentissage, dont plusieurs mènent au développement web. **Les plus proches du web** (places et candidatures, session 2025) - Titre professionnel Développeur web et web mobile (bac +2), ARINFO I-MAGINER, privé : 6 places pour 48 candidats - Titre professionnel Concepteur développeur d'applications (bac +3), ARINFO I-MAGINER : 6 places pour 34 candidats - Le même titre à l'Institut G4 Lyon : 12 places pour 30 candidats **BTS Services informatiques aux organisations en apprentissage (2 ans)** Sept établissements lyonnais le proposent :
OK   témoin 4 : Claire ne redemande pas la ville : cite Lyon : true ; cite Bordeaux : false
OK   témoin 2 : conversation A rangée sur le serveur : statut 200
OK   témoin 2 : un résumé rangé après la première question de B : texte : « L'utilisateur cherchait des formations pour devenir développeur web après le bac, en alternance ou non, et hésitait entre plusieurs options à Bordeaux puis à Lyon. » ; texte du moteur
OK   témoin 2 : ni Il ni Elle en tête (sinon : la ligne de secours, sans titre) : L'utilisateur cherchait des formations pour devenir développeur web après le bac, en alternance ou non, et hésitait entre plusieurs options à Bordeaux puis à Lyon.
{"cout_tours_usd":0.408106,"tours":4}
{"phase":"2","rouges":[]}
```

Note d'outillage : pendant l'arrêt des serveurs, un message « claude native binary not installed » est sorti deux fois dans le terminal ; `tail` et `ss` sont les binaires du système (`type`). Source non établie, sans effet mesuré : ports 8010 et 3108 fermés (0 ligne dans `ss -ltn`), processus absents, verrou rendu.
