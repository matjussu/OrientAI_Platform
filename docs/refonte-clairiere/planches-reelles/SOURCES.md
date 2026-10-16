# Sources réelles des planches (ordre 2026-10-16-1215)

Relevé le 16/10/2026. Aucune donnée personnelle : questions des bancs ou écrites pour l'ordre, prénom fictif
« Camille » (et « Marie-Charlotte-Alexandrine » pour le prénom long).

## Fichiers

| Fichier | Contenu | Provenance |
|---|---|---|
| `src/lib/api/__fixtures__/trames_v2f_72.jsonl` (lu, non copié) | 72 tours, 39 conversations, trames complètes du moteur (étapes, sources, formations, texte, done) | rejeu des bancs G5 et gate F, moteur v2f |
| `trames_live.jsonl` (hors dépôt, `~/projets/_orientai-ref/clairiere-reel/sources/`) | 11 questions posées une fois au moteur de prod le 16/10 vers 12h55, par le relais du site de prod (`/api/v1/ask/stream`, depuis une page ouverte dans un vrai navigateur) | moteur v2l (M1, M2), `tour_id` présent |
| `questions_live.json` | les 11 questions | écrites pour l'ordre |
| `fiches.json` | 313 fiches de la route de lecture de prod (`/api/v2/fiches`, 7 lots de 50, tous en 200) | les 313 formations citées par les 72 trames |
| `ids_formations_trames72.txt` | les 313 identifiants, extraits des trames par script | |
| `src/lib/clairiere/__fixtures__/secours-reels.json` (lu dans le code) | réponses de secours réelles, une par genre, extraites des bancs le 15/10 | |

Compte moteur : 10 questions traitées par le moteur sur 30 autorisées. La 11e (523 caractères) a été refusée à 400 par
le relais avant tout appel au moteur (limite de 500 caractères du site).

## Par famille

| Famille | Source réelle | Fictif par nature |
|---|---|---|
| Accueil (1.x), menu, recherche | historique fait des 39 premières questions réelles jouées dans le site ; Mes possibilités remplie par clics | prénom ; titres (voir plus bas) |
| Conversation et cartes (2.x) | 72 tours réels, 313 formations, 39 conversations, joués tour par tour | rien |
| Fiche 2.4 (ordi et tél) | fiche de prod de la carte au nom le plus long de chaque conversation choisie ; mesure sur les 419 cartes (téléphone sur 254fda6) | rien |
| Vérifié (6.x) | `verification` réelle des `done` (étapes, fiches lues, pages, recherches vides) | rien |
| Cas sensibles (3.x) | trames live : crise, deux mal-être (tous deux classés « léger » par le moteur), phrase douce attendue, hors sujet, salutation | rien |
| Secours | `secours-reels.json` (bancs) | la question posée devant (le secours n'est pas provocable à la demande) |
| Pannes (4.1 à 4.4) | vraie question (G5-06), vraies étapes, vrai texte coupé à la moitié pour 4.1 | la panne elle-même (réseau coupé, délai du moteur au format réel `ORIENTIA_TIMEOUT`, arrêt) |
| Signaler (4.5, 4.6) | réponse live la plus longue (L-nombreux, 126 s, tour_id réel) | l'envoi (doublé en 201, rien n'est écrit en prod) |
| Mes possibilités (5.x) | formations gardées par clic sur les cartes réelles (22, mixtes, noms longs, sans chiffres, masters) ; rafraîchies par les fiches de prod | rien |
| Échéances (7.x) | jour réel du relevé (16/10/2026) | dates 2027 de la démo (décision du 14/10) |
| Rendez-vous (8.x) | jour réel du relevé | personnes et créneaux de l'atelier |
| Réglages | historique réel (39 conversations), prénom long | prénom |

## Ce qui n'est pas réel, et pourquoi

- **Titres des conversations** : le titre par Mistral (`/api/v1/titre`) n'existe que dans la refonte et le relais local
  n'a pas de clé ; la prod n'a pas la route. Les titres montrés sont ceux du repli du site (la question coupée). À la
  bascule, ils viendront de Mistral : leur longueur réelle n'est donc pas mesurée ici.
- **Trames v2f** (72 tours) : sans `tour_id`, donc sans drapeau Signaler (le site ne le propose pas sans lui, voulu par
  C3). Les trames live v2l l'ont.
- **Fiche du téléphone** : arrivée avec #87 (254fda6), mesurée et capturée sur cette base.
