# Essai de bout en bout de la mémoire, site et moteur en local (nuit du 15/11/2026)

Ordre 2026-11-14-1855, lot 3 ; go de Jarvis (contrôle donné par Matteo, 15430), plafond 0,50 USD, tours réels. Piloté par Claudette 1,
sous le verrou lourd `/tmp/clairiere-lourd.lock` (tenu de 02:10:25 à 02:18:12). Aucun secret dans ce fichier : les commandes citent les
fichiers locaux (mode 600) d'où ils sont lus.

## Ce qui tournait

- **Moteur** : worktree `OrientIA-wt-vitesse2`, HEAD `93e8fd72`. Jarvis demandait `e32f3efa` : mesuré, `e32f3efa` est l'ancêtre direct,
  et entre les deux seuls `docs/memoire/PROCEDURE-prod-v2w.md` et un `REGLE.md` de mesure changent, rien sous `src/` ; `git status -- src`
  vide. `/health` : `ok` vrai, `v2.version` v2w, `v2.src_v2_sha` 2c3495cddeab, `v2.corpus_sha` 0638f3ff19b4, `memoire`
  `{"etat":"on","effectif":true,"anomalie":null,"secret":true}`, billet `exige` avec secret, relecture `comptage`.
- **Site** : copie jetable du commit `0a68d88` (`git archive`, `node_modules` en liens durs), jamais l'arbre de travail ; `next dev` sur
  127.0.0.1:3107 ; base `clairiere_e2e_memoire` neuve du conteneur de dev, migrations jouées jusqu'à 0014.

```sh
# site (variables du fichier local, secret de l'envoi par fichier)
set -a; . ~/.config/clairiere/e2e-site.env; set +a
export CLAIRIERE_MEMOIRE_SECRET="$(cat ~/.config/clairiere/memoire-e2e.secret)"
./node_modules/.bin/next dev -p 3107 -H 127.0.0.1
# moteur (commande de Claudette 2 relayée par Jarvis ; billet et avis lus dans le fichier du site)
MISTRAL_API_KEY="$(.venv/bin/python -c '…dotenv_values(…/OrientIA/.env)["MISTRAL_API_KEY"]')" ORIENTIA_MEMOIRE=on ORIENTIA_RELECTURE=comptage \
ORIENTIA_BILLET=exige CLAIRIERE_SITE_URL=http://127.0.0.1:3107 CLAIRIERE_MEMOIRE_SECRET="$(cat ~/.config/clairiere/memoire-e2e.secret)" \
CLAIRIERE_BILLET_SECRET=<fichier du site> CLAIRIERE_AVIS_SECRET=<fichier du site> \
.venv/bin/python -m uvicorn src.api.server:app --host 127.0.0.1 --port 8010 --workers 1
# l'essai, en trois phases (le moteur est redémarré entre 1 et 2)
node scripts/memoire/essai-bout-en-bout.mjs http://127.0.0.1:3107 "$DATABASE_URL" <1|2|3> <fichier d'état>
```

## Témoins

| Témoin | Mesure | Verdict |
|---|---|---|
| A1, tour réel : avis sûr, envoi 204, écrit | `tours` : `etat` solde, `avis_sur` vrai, `memoire` vrai ; journal du site `ecrit: true`, `depart: memoire`, 4 changements écrits, reprise `rangee` ; moteur `POST /api/v1/moteur/memoire` 204 | vert |
| A1 : ce que Claire a noté, dans Mon compte | `GET /v1/memoire` : commune=Bordeaux, interets=informatique, développement web, projet=développeur web | vert |
| A1 : le bloc du lot 4 lu sans défaut | `done.memoire.blocs_ecartes` = [] , `lue` vrai | vert |
| A2, état du moteur vivant (règle 2) | journal du site `depart: reprise` ; Ma liste : Claire ajoute `psup:4345`, instantané construit depuis la route des fiches (`liste.ajoutees` 1) ; `done.liste_ajouts` = [psup:4345] | vert |
| M-E3 : second envoi du même tour | 204, journal `refus: deja_ecrit`, « témoin forgé » absent de la mémoire | vert |
| M-E1 : signé à un autre secret | 401 | vert |
| A3, moteur redémarré (état perdu) : repart de la reprise | journal du site `depart: reprise` (le moteur le dit lui-même) | vert ; **limite** : le texte de la réponse n'est pas capté (le script le cherchait dans `done`, alors qu'il vient des trames `token`), donc « Claire ne redemande pas la ville » n'est pas mesuré ici. Script corrigé après l'essai, sans rejouer (Jarvis) : à la recette, avec les écrans |
| M-E4 (Jarvis) : Éteindre pendant le tour, envoi en retard | envoi 204, journal `allumee: false`, `avant_oubli: true`, reprise `non_rangee` ; en base 0 ligne `memoires`, 0 ligne `reprises` | vert |

**Coût réel** : 0,302874 USD (somme de `tours.cout_usd`, 4 tours) ; aucun appel `/v2/court` (journal du moteur, 0 ligne).
**Délai de l'avis à l'envoi** (lot 6, réessais du bouton) : 493, 86, 78, 65 ms (`delai_solde_ms`) ; de la réservation à l'envoi : 113,9 s,
4,6 s, 65,1 s, 82,7 s.

## Écarts et incidents

- `CLAIRIERE_COMPTES=on` est la variable qui ouvre les comptes (`next.config.ts:97`, qui en tire `NEXT_PUBLIC_CLAIRIERE_COMPTES`) : sans
  elle, toutes les routes des comptes répondaient 404. Posée, le site relancé. La fiche de mise en service le dit déjà
  (`docs/comptes/PROCEDURE-mise-en-service.md`, l.5, 73 et 150) : l'oubli était dans mon fichier d'essai, pas dans la fiche.
- Incident de ma main : un `pgrep -f "next dev -p 3107"` a rendu aussi ma propre commande, et le `kill` a frappé mon shell (règle 13 iv).
  Le site s'est arrêté avec lui, le moteur et le verrou n'ont pas bougé (vérifié par `ss -ltnp` et `flock -n`). Ensuite, chaque arrêt par
  le PID lu sur le port.

## Journal du site (lignes de la route, sans contenu)

```
{"level":"info","route":"/api/v1/moteur/memoire","ecrit":true,"allumee":true,"avant_oubli":false,"depart":"memoire","reprise":"rangee","changements":{"ecrits":4,"ignores":[]},"liste":"ignoree","fiches_indisponibles":false,"profil_refuses":[],"delai_reservation_ms":113870,"delai_solde_ms":493}
{"level":"info","route":"/api/v1/moteur/memoire","ecrit":true,"allumee":true,"avant_oubli":false,"depart":"reprise","reprise":"rangee","changements":"ignores","liste":{"ajoutees":1,"pleine":0,"introuvables":0,"retirees":0},"fiches_indisponibles":false,"profil_refuses":[],"delai_reservation_ms":4618,"delai_solde_ms":86}
{"level":"info","route":"/api/v1/moteur/memoire","refus":"deja_ecrit"}
{"level":"info","route":"/api/v1/moteur/memoire","ecrit":true,"allumee":true,"avant_oubli":false,"depart":"reprise","reprise":"rangee","changements":"ignores","liste":"ignoree","fiches_indisponibles":false,"profil_refuses":[],"delai_reservation_ms":65115,"delai_solde_ms":78}
{"level":"info","route":"/api/v1/moteur/memoire","ecrit":true,"allumee":false,"avant_oubli":true,"depart":"memoire","reprise":"non_rangee","changements":"ignores","liste":"ignoree","fiches_indisponibles":false,"profil_refuses":[],"delai_reservation_ms":82725,"delai_solde_ms":65}
```

## Journal du moteur (lignes HTTP et de tour, request_id masqués)

```
2026-11-15 02:14:41,028 [INFO] {"route": "/v2/answer/stream", "request_id": "…", "conversation": "60e71483", "version": "v2w", "latence_s": 112.71, "latences_pipeline": {"filtre": 0.6, "cerveau_et_verification": 111.4, "total": 112.43}, "outils": 7, "secours
2026-11-15 02:14:41,673 [INFO] HTTP Request: POST http://127.0.0.1:3107/api/v1/moteur/avis "HTTP/1.1 200 OK"
2026-11-15 02:14:42,166 [INFO] HTTP Request: POST http://127.0.0.1:3107/api/v1/moteur/memoire "HTTP/1.1 204 No Content"
2026-11-15 02:14:47,031 [INFO] {"route": "/v2/answer/stream", "request_id": "…", "conversation": "60e71483", "version": "v2w", "latence_s": 3.85, "latences_pipeline": {"filtre": 0.44, "cerveau_et_verification": 3.12, "total": 3.83}, "outils": 2, "secours": "
2026-11-15 02:14:47,682 [INFO] HTTP Request: POST http://127.0.0.1:3107/api/v1/moteur/avis "HTTP/1.1 200 OK"
2026-11-15 02:14:47,776 [INFO] HTTP Request: POST http://127.0.0.1:3107/api/v1/moteur/memoire "HTTP/1.1 204 No Content"
2026-11-15 02:16:25,408 [INFO] {"route": "/v2/answer/stream", "request_id": "…", "conversation": "60e71483", "version": "v2w", "latence_s": 64.0, "latences_pipeline": {"filtre": 0.52, "cerveau_et_verification": 63.03, "total": 63.79}, "outils": 7, "secours":
2026-11-15 02:16:26,418 [INFO] HTTP Request: POST http://127.0.0.1:3107/api/v1/moteur/avis "HTTP/1.1 200 OK"
2026-11-15 02:16:26,491 [INFO] HTTP Request: POST http://127.0.0.1:3107/api/v1/moteur/memoire "HTTP/1.1 204 No Content"
2026-11-15 02:17:59,134 [INFO] {"route": "/v2/answer/stream", "request_id": "…", "conversation": "a1236510", "version": "v2w", "latence_s": 82.06, "latences_pipeline": {"filtre": 0.54, "cerveau_et_verification": 81.22, "total": 82.03}, "outils": 3, "secours"
2026-11-15 02:17:59,704 [INFO] HTTP Request: POST http://127.0.0.1:3107/api/v1/moteur/avis "HTTP/1.1 200 OK"
2026-11-15 02:17:59,759 [INFO] HTTP Request: POST http://127.0.0.1:3107/api/v1/moteur/memoire "HTTP/1.1 204 No Content"
```

## Sortie du script

```
OK   A1 : avis sûr et envoi reçu (tours.avis_sur, tours.memoire) : {"etat":"solde","avis_sur":true,"memoire":true}
OK   A1 : done.memoire présent : {"v":1,"lue":true,"blocs_ecartes":[],"a_change":true,"liste_ajouts":[],"liste_retraits":[],"propositions":[]}
OK   A1 : Mon compte montre ce que Claire a noté : commune=Bordeaux, interets=informatique|développement web, projet=développeur web
OK   A1 : reprise rangée
OK   A2 : envoi reçu : {"etat":"solde","avis_sur":true,"memoire":true}
OK   A2 : Ma liste (observé, le modèle décide) : ajouts de Claire en base : ["psup:4345"] ; done.liste_ajouts : ["psup:4345"]
OK   M-E3 : second envoi du même tour, 204
OK   M-E3 : « témoin forgé » absent de la mémoire
OK   M-E1 : signé à un autre secret, 401
{"phase":"1","rouges":[]}
OK   A3 (moteur redémarré) : envoi reçu : {"etat":"solde","avis_sur":true,"memoire":true}
{"phase":"2","rouges":[]}
OK   M-E4 : envoi arrivé après Éteindre (tours.memoire) : {"etat":"solde","avis_sur":true,"memoire":true}
OK   M-E4 : rien en base (aucune mémoire, aucune reprise) : memoires 0, reprises 0
{"cout_tours_usd":0.302874,"tours":4}
{"phase":"3","rouges":[]}
```
