# Sous-lot 3a de la refonte Clairière : Échéances

Ordre 2026-10-15-1845 (Jarvis), sous-lot 3a. Branche `feat/clairiere-lot3a`, PR vers `refonte/clairiere`. Moteur non touché.

## Ce que le sous-lot pose

- Page `/echeances` (écrans 7.1 à 7.3, ordinateur et téléphone) dans la coquille du lot 0 : prochaine étape en tête,
  frise de l'année (ordinateur), étapes rangées sous le mois de leur date, filtres par démarche, « C'est fait » avec
  Annuler, « Déjà fait » avec « Remettre à faire ». `/calendrier` redirige vers `/echeances` (308).
- Textes extraits de l'atelier par `scripts/refonte-clairiere/donnees-echeances.mjs` (`echeances-atelier.json`,
  `--verifier`) ; dates, liens et règles dans `src/lib/clairiere/echeances.ts`, confrontés aux textes de l'atelier par
  `echeances.test.ts` (11 tests ; levier `CLAIRIERE_SABOTAGE=echeance` : 2 rouges). Liens repris de timeline.ts (fb1ca08).
- Étapes faites : clé existante `orientai_calendar_completions_v1`, identifiants neufs suffixés `-2027`.
- Retirés : ancien calendrier (`calendar-client.tsx`, `src/components/calendar/*`), `timeline.ts`, `buckets.ts` et son
  test (aucun autre usage, grep sur src). Le commentaire faux « 27 événements » part avec timeline.ts.
- Coquille : le lien « Échéances » vise `/echeances` (barre latérale et menu du téléphone), annoncé à Jarvis.

## Mesures (15/10, serveur de prod local, verify-kit v2)

| Étape | Résultat |
|---|---|
| Gate statique (`verify-web.sh` : typecheck, lint, tests, build) | vert, 4 étapes sur 4 ; vitest 306 (340 au lot 0, moins les 45 de buckets.ts, plus 11) |
| Lint a11y strict de la CI | 0 erreur |
| e2e (`tests/e2e`, 13) | 13 verts |
| Conformité au compte strict (exact.mjs), 11 écrans (lot 0 et Échéances) | 3 passages, 11 sur 11 ; identité de l'atelier 3 passages, 11 sur 11 |
| Leviers sur les 6 écrans d'Échéances | luminosité, 1 px, gardien décalage, gardien taille : 6 rouges chacun ; couleur du texte de la note : rouge sur les 2 écrans où elle est visible (7.3), vert ailleurs (hors écran) ; décalage 1 px et un seul élément décalé (7.3 ordinateur) : rouges ; couleur de bordure de la zone : rouge (copie jetable) |
| Comportement (`verify/clairiere/echeances.verif.mjs`) | 32 sur 32, deux passages ; axe 0 violation sur les deux vues après la décision contraste |
| Coquille (`coquille.verif.mjs`) | tout vert |

## Écarts acceptés (`verify/clairiere/ecarts-acceptes-lot3.json`)

- Les 6 écrans : **tramage du conteneur défilant** (accord Jarvis 15/10 18h48). La page défile nativement ; la
  comparaison la fige en overflow hidden, le gardien exige des boîtes identiques entre les deux modes. Écart auto /
  hidden mesuré sur l'atelier 7.1 : 166 277 pixels pour 0 élément déplacé sur 292.
- 7.3 ordinateur : **décalage sous-pixel du bas de page** (accord Jarvis 15/10 19h14). L'atelier aligne ce bas de page
  en flex-end sur une hauteur de 1426,5 px, donc tout y est sur des demi-pixels ; une page qui défile s'arrête sur une
  position entière (617,5 demandé, 617 relu). Avant translation : 141 408 pixels pour toHaveScreenshot, 200 067 au
  compte strict, planche `planche-Ech-3-bas-ordi-brut-avant-translation.png`. Garde : 80 paires au moins, toutes
  à exactement (0 ; 0,5), aucune ambiguë ; translation par position relative.
- 7.3 ordinateur : **coin haut gauche** de la ligne « Déjà fait » (accord Jarvis 15/10 19h40) : 10 pixels, écart
  maximal 9/255, arc en pointillés à une position en ,5 ; cause supposée (Skia), non prouvée. Masqué des deux côtés,
  gardé par 5 assertions DOM. Ne vaut que sous la translation ci-dessus.

Planches : `planche-<écran>.png` (atelier, site, carte des écarts ; zone acceptée cerclée de bleu).

## Contraste des mois passés (Matteo 12703)

axe a trouvé les mois passés de la frise à 2,97:1 (`.fe-m.passe` #8A948C sur #FBF9F3). Matteo a validé #6B756D
(4,54:1), posé dans la sauvegarde de l'atelier (sha256 07117b9b…24ac) et recopié à l'octet dans
`docs/refonte-clairiere/atelier/clairiere.css` et `src/styles/clairiere/clairiere.css`. Seuls 7.1 et 7.2 ordinateur portent
cette classe : leurs deux références ont été refaites (refusées sans `--accepter-nouvelle-empreinte`, puis acceptées) ;
les 9 autres ont gardé leur empreinte.

## Décisions de Matteo (12731, 15/10 20h07)

Échéances validée. Filtre Master retiré : les fichiers Ech-1 et Ech-2 (ordinateur et téléphone) sont recopiés de la
sauvegarde retouchée ; seules les références de 7.1 et 7.2 ordinateur changent d'empreinte (le bouton était hors
cadre au téléphone, empreintes inchangées : mesuré par references.mjs, qui refuse sans `--accepter-nouvelle-empreinte`).
Bouton de la Rentrée « Ouvrir etudiant.gouv.fr », étape passée non cochée qui disparaît, toast de 8 s : validés.

## Hydratation (React 418), mesurée le 15/10

Build de prod (aperçu Vercel et local), horloge du navigateur au 10/02/2027 puis au 15/06/2027 : 0 erreur
d'hydratation, contenu conforme au jour simulé (tête, mois actuel, premier mois) ; le HTML servi ne contient aucune
section de mois (rien de daté n'est pré-rendu). Témoin : l'accueil du lot 0 non corrigé donne la 418 au 10/02/2027
avec le même instrument.

## Ce qui reste ouvert

- Voir BACKLOG.md.
