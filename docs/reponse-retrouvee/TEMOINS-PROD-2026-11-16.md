# La réponse ne se perd plus : allumage en prod, témoins (16/11/2026)

Ordre 2026-11-16-1105, procédure `PROCEDURE-allumage.md`. Relevés de Claudette 1, et de Jarvis là où c'est dit.

| Étape | Geste | Témoins |
|---|---|---|
| 1 | Fusion de #338 (`95b34624`), déploiement Railway par Claudette 2 (`f3837caa`) | Relevés de Jarvis : `/health` montre `reprise` à `off` et `src_v2_sha` `cfd4c9b6fc26` ; POST reprise sans clé rend 401 ; canary vert. Avant, à 17h07Z : pas de bloc `reprise`, POST rendait 404 |
| 2 | Migration 0015, sur la phrase de Matteo, avec l'outil de la 0014 | 14 migrations, puis « jouée : 0015_reprise.sql », puis 15 migrations ; trois colonnes ; 61 lignes inchangées (`releve-avant-0015.txt`, `migrer-0015.txt`, `releve-apres-0015.txt`). Répétition à sec avant (`repetition-0015.txt`) |
| 3 | `CLAIRIERE_REPRISE=on` en Production (Jarvis, CLI), puis fusion de #188 (`35963db4`), déploiement `dpl_9TFvLt3VZTTsRKZio6x5NLKmivGi` READY | Navigateur réel (curl reçoit le point de contrôle de Vercel) : la phrase neuve des conditions est publiée ; reprise avec un corps invalide : 400 ; avec un corps valide sans cookie visiteur : 404 `TOUR_INCONNU`. C'est la preuve que la variable est dans le build : sans elle, la réponse serait `REPRISE_COUPEE` |
| 4 | `ORIENTIA_REPRISE=on --skip-deploys` (Claudette 1, sur la phrase de Matteo), puis Redeploy par Matteo (`c0f44e52`) | `/health` : `v2w`, `cfd4c9b6fc26`, `reprise` `{"etat": "on", "garde_s": 7200.0}`, billet `exige`, mémoire `on`. `f3837caa` est passé REMOVED |
| 5 | Un tour réel en visiteur (go 15586 relayé par Jarvis) | Ci-dessous |

## Étape 5 : le tour témoin

Question « Quels BTS en informatique existent à Rennes ? ».
- Envoi à 21:43:03.3Z. La page est fermée à 21:43:13.8Z (8 s après l'envoi, script `temoin-etape5.mjs`).
- Conversation rouverte dans une page neuve du même navigateur à 21:45:53.7Z.
- Tour `6rmjYpAE39gV-h73aRizqezEYqUxzvcV`.

| Témoin | Relevé |
|---|---|
| Réponse à la réouverture | là, complète, avec 9 formations et le badge « D'après 10 fiches officielles » (`temoin-etape5-prod.png`). Ni ligne de panne, ni « Connexion perdue » |
| Navigateur | `/api/v1/ask/stream` 200 à 21:43:08Z ; `/api/v1/ask/reprise` 200 à 21:45:54Z |
| Journal Vercel | `reprise_relayee` à 21:45:55.226Z, puis `texte_livre` à 21:45:55.228Z |
| Journal du moteur | ligne de tour à 21:43:15.29Z : `v2w`, 9,22 s, 1 outil, 0,048563 USD ; `reprise_ouverte` à 21:45:55.215Z : 6 trames rangées, tour fini ; titre de la reprise refusé (`deja`), le site garde la question pour titre |
| Ligne `tours` (lecture seule, `ligne-tour.mjs`) | `solde`, fin `normale`, classe `sans_compte`, `commercial` 1, `cout` 1, 0,048563 USD, `texte_envoye` vrai, `texte_livre_le` posé, non rendue |
| Coût | 0,048563 USD pour le tour, 0,0001 USD pour les deux titres. Plafond de 0,30 USD |

**Mesure nouvelle, la coupure côté Vercel.** C'était un point non mesuré de PHASE1, section 4. Le moteur n'a journalisé aucun `lecteur_ferme_avant_la_fin` pour ce tour : son premier lecteur est allé au bout. Or la page a été fermée environ 1,5 s avant la fin du tour (21:43:13.8Z contre 21:43:15.3Z). Le relais de Vercel n'a donc pas transmis la fermeture au moteur, du moins pas dans ce délai. D'où `texte_envoye` vrai dès l'avis : le moteur a cédé le texte au relais, et pas à l'élève.

Conséquences :
- **Sans effet sur l'élève** : la reprise rejoue tout, et la question compte comme toute question finie (choix 1 A).
- **Sans effet sur l'argent** : le tour est payé dans tous les cas.
- **Un seul effet** : `texte_envoye` peut dire « livré » pour un texte que le relais a reçu après le départ de l'élève. La règle 6.1 joue alors contre l'élève, dans un cas étroit : une réponse finie, jamais affichée, et devenue introuvable (moteur redémarré dans les 2 h). Elle reste comptée, alors que la règle voudrait la rendre.

**Non établi** : le délai réel de propagation de la coupure par Vercel. Le tour était trop court ; un tour plus long, quitté tôt, le mesurerait. C'est au backlog.
