# Lot 1c de la refonte Clairière : cas sensibles, pannes, Signaler

Ordre 2026-10-15-1840, sous-lot 1c. Branche `feat/clairiere-lot1c`, empilée sur `feat/clairiere-lot1b` (#75, pas
encore fusionnée) : la PR vise `feat/clairiere-lot1b` et sera re-ciblée sur `refonte/clairiere` après le merge de #75.
Moteur : M1 en prod (`done.crise`, `done.aide` structuré, `done.tour_id`, 094f628) ; M2 (`POST /v2/signalements`,
OrientIA PR #276) prêt, pas déployé : son déploiement se fera sur go de Matteo.

## Ce que le sous-lot pose

- **Cas sensibles 3.1 à 3.5** (Reponse.tsx, reponse.ts, corps.ts). En-tête « Claire » quand la réponse n'a pas de badge
  (crise, hors sujet). Encart d'aide HORS du bloc de la réponse : avant lui pour un mal-être fort, après sa rangée
  d'actions pour un léger. Crise : 6 numéros, le 15 en premier, deux colonnes à l'ordinateur, titre neutre pour toujours,
  pas de badge, champ « Écrire à Claire ». Hors sujet : titre habituel. Phrase douce en italique avant les sources.
  - Phrase d'accueil : pour un encart complet (mal-être fort ou léger), le moteur demande au modèle de « commencer par une
    phrase qui reconnaît le moment » (OrientIA src/v2/routeur.py:179-183, NOTE_MODELE) ; l'atelier la rend en texte et
    met l'essentiel au paragraphe suivant (3.2, 3.3). Après un court-circuit (hors sujet), aucun essentiel en gras (3.5).
  - Textes du moteur inchangés : le site lit les champs de M1, et retombe sur le texte du moteur sans eux (replis C1-R1,
    C2-R1, vecteurs rejoués dans reponse.test.ts).
- **Pannes 4.1 à 4.4** (LignePanne.tsx, use-tour.ts). Une phrase calme, une seule action, jamais de rouge ni de message
  technique : 4.2 réseau coupé côté élève (« votre question est sauvegardée »), 4.3 moteur, relais ou délai, 4.4 arrêt de
  l'élève. Sans écran, rangés en 4.3 : réponse vide et flux fermé sans `done`. Réessayer et Relancer rejouent la question
  sans redoubler la bulle. Une question restée sans réponse (rechargement, onglet fermé) montre la ligne de 4.2 et ne
  relance jamais seule. 4.1 : réponse de secours du moteur (fiches ou vide) lue par `lireSecours`, phrase en gras, cartes
  de la trame `formations`, « Reprendre la question » (nouveau tour), pastilles tirées des sources RÉELLES des chiffres des
  cartes (le secours n'écrit pas « Sources : »).
- **Signaler 4.5, 4.6** (Signaler.tsx, lib/clairiere/signalement.ts, relais `POST /api/v1/signalements`). Drapeau sous
  chaque réponse qui a un `tour_id` (crise et hors sujet compris ; pas de drapeau sur une réponse d'avant M1). Fenêtre à
  l'ordinateur, feuille du bas au téléphone, 3 motifs, détail facultatif, identifiant du tour joint sans être affiché ;
  sept champs envoyés, rien d'autre (le relais refuse une clé de plus). « Merci, c'est transmis. » et drapeau plein,
  gardé après rechargement. Échec d'envoi (Q11) : la fenêtre reste ouverte, motif et détail gardés. Tant que M2 n'est
  pas déployé, le relais rend le 404 du moteur et le site passe par Q11. Mouvement de la charte (pas de ligne propre à
  Signaler) : feuille 320 ms « tiroir », fenêtre 240 ms, sortie x 0,75, fondus en mouvement réduit.
- **Cartes** : places, candidats si présents, proposition ; colonnes au nombre de chiffres ; carte compacte et sans
  en-tête pour 2 cartes ou moins (règle qui reproduit 2.3, 3.4 et 4.1 ; accords Jarvis 15/10 23h30, 23h33, 23h36).
- **Fil** : ancré en bas à partir du 2e tour (4.3 et 4.4 ordinateur), défilement natif gardé ; marge basse de 118 px à
  l'ordinateur comme les écrans 3.x, 4.x et 6.x.
- Retrait du code de crise de fb1ca08 (CrisisSupport, lib/crisis : 221 lignes, plus aucun import).

## Défauts trouvés en route

- **1b : toute question posée dans une conversation ouverte était annulée dès son ajout** (la page rappelait
  `setActiveId`, qui annule le tour en cours, à chaque nouveau message). Trouvé à l'écran 4.4 (« Relancer » déjà là
  avant le clic sur Arrêter). Corrigé sur la 1b (d432dc4, dans #75), témoin conversation-suite.verif.mjs : 4 rouges sur la
  version fautive, vert après ; il n'est discriminant qu'avec un flux qui met du temps (rendu d'un coup, vert sur la
  fautive). Les harnais du 1c rendent leurs trames à 300 ms pour la même raison.
- Harnais partagé : le levier du décalage sous-pixel écrivait `top:-${dy}px`, donc `top:--0.23px` pour un dy négatif,
  CSS invalide, levier sans effet (3 écrans ; sa sonde l'a dit). Corrigé : `-dy` calculé.
- Axe : `aside` de crise imbriqué dans une région (landmark-complementary-is-top-level) et `role="dialog"` sur un `aside`
  (aria-allowed-role) ; encarts en `section` nommée, fenêtre en `div`. Le même défaut existe dans la confirmation de
  Réglages (lot 3, transmis par Jarvis).
- Ma mesure de la zone de 2.3 téléphone était arrondie vers l'intérieur (362 au lieu de 363) : un pixel restait ; et un
  levier posé SOUS le fondu ne prouve rien (le fil n'y transparaît pas) : les leviers de zone se posent par-dessus.

## Comparaison à l'atelier

Écarts déclarés (ecarts-acceptes-lot1.json), tous accordés et datés :
- Références dérivées : exposants retirés (Q15 C, extension 15/10 23h30) là où ils sont visibles ; 3.4 : cartes et note
  sous l'essentiel (la trame ne donne pas leur place ; décision Jarvis 15/10 23h33, **à confirmer par Matteo**, planche
  avec l'original en tête) et « 17 places » en insécable (règle du README de l'atelier ; l'atelier n'est constant sur
  aucune unité : « € » 60 espaces ordinaires et 20 insécables, « km » 16 et 0, « ans » 27 et 0, « places » 14 et 0 ;
  accord 16/10 00h22). Déclarations minimales : chaque retrait, remplacement ou déplacement sans effet visible est retiré
  (3.2 et 4.5 téléphone n'ont plus de dérivée).
- Décalage sous-pixel des écrans vus en bas (3.3, 3.4, 4.2 à 4.4 et 4.6 téléphone ; accord 15/10 23h59) : dy mesuré par
  appariement contre l'artboard dérivé, de -0,328125 à 0,25 px ; la garde apparie maintenant à la dérivée quand l'écran
  en a une (7.3, 9.1 tél bas, 9.2 tél rejoués verts, leurs leviers rouges).
- 33 zones d'anticrénelage (1 à 2 niveaux sur 255) sur 7 de ces écrans, chacune sous un bord arrondi nommé (pastille,
  bouton Réessayer, carte d'appel, encart) vérifié par `sous_le_point` ; accord 16/10 00h22.

## Mesures (16/10, build de production, port 3141, compte strict, branche à e24f6ac puis 48f60f9)

| Étape | Résultat |
|---|---|
| Porte statique (`verify-web.sh`) | typecheck, lint, tests, build : 4 sur 4 ; 324 tests |
| Conformité, tous lots (0, 1a, 1b, 1c, 3a, 3b, 3c) | 61 sur 61 |
| Leviers de pixels sur les 22 écrans du 1c | luminosité 22 rouges, 1 px 22 rouges, bulle 18 rouges et 4 verts (3.3 et 3.4 : écrans vus en bas, bulle hors de la fenêtre) |
| Témoins de dérivation | 20 écrans dérivés, tous les contrôles verts (retrait de trop, retrait, remplacement, style ou déplacement manquant rouges) |
| Leviers de la garde du décalage | 24 rouges sur 24 (8 écrans x tout, un élément, intrus), sur la garde elle-même |
| Leviers collés aux zones | 33 rouges sur 33 |
| `pannes.verif.mjs` (nouveau) | 2e question, 4.2 et Réessayer, 8 cas de 4.3, 4.4 et Relancer, question retrouvée au chargement, secours fiches et vide, crise et hors sujet, Signaler (Q11, sept champs, drapeau gardé, focus, Échap), réponse sans tour_id ; axe 0 violation sur 4 états x 2 tailles |
| Harnais existants | accueil, coquille, mouvement, a11y, suite, défilement, échéances, réglages, rendez-vous : verts |
| Tests ajoutés | secours réels, cartes sur les trames réelles, signalement contre le vecteur C3, relais des signalements (témoin : schéma ouvert, la clé en trop passe, 1 rouge) |
| Dépense | 0 USD : aucun tour du moteur, aucun appel de titre (relais doublé partout) |

Planches (atelier, site, écarts ; dérivées avec l'original en tête) : `planche-<écran>.png`. États sans écran pour
Matteo : `sans-ecran-*.png` (secours vide, échec d'envoi Q11, question retrouvée sans réponse). Vidéos de la fenêtre et
de la feuille Signaler (normal, réduit) : `~/projets/_orientai-ref/clairiere-lot1-1c/video/`.

Oracle vision :

```json
{
  "captures": ["docs/refonte-clairiere/lot1c/planche-Cas-*.png", "docs/refonte-clairiere/lot1c/planche-Pan-*.png"],
  "reference": "docs/refonte-clairiere/atelier, écrans 3.1 à 3.5 et 4.1 à 4.6 ; dérivées Q15 C, insécable, déplacement de 3.4",
  "score": 0.97,
  "verdict": "pass",
  "differences": [
    { "zone": "3.4, cartes", "attendu": "sous l'intertitre « À TOULOUSE »", "constate": "sous l'essentiel", "gravite": "majeur au regard, décision Jarvis 15/10 23h33 à confirmer par Matteo" },
    { "zone": "3.x, 4.x, exposants", "attendu": "exposants numérotés", "constate": "absents", "gravite": "mineur, Q15 C" },
    { "zone": "3.4, « 17 places »", "attendu": "coupure après « (17 »", "constate": "« (17 places » insécable", "gravite": "mineur, règle du README" },
    { "zone": "écrans vus en bas", "attendu": "positions de l'atelier", "constate": "décalage de moins d'un pixel, anticrénelage des bords arrondis", "gravite": "mineur, déclaré" }
  ]
}
```

## Reste

- M2 à déployer (go de Matteo), avec le témoin d'écriture sur le volume ; d'ici là Signaler montre l'échec d'envoi.
- Contrôle de M1 sur une question réelle : toujours en attente (BACKLOG).
- 3.4 : place des cartes à confirmer par Matteo ; l'option moteur (repère de position) est au BACKLOG avec son estimation.
