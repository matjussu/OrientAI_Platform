# Fiche et petits retours sur ordinateur (ordre 2026-10-17-1615)

Morceau 4 du plan de fluidité validé par Matteo (« brut et sec », 16/10). Charte du mouvement du prototype
(`prototype-clairiere.html`, tableau l. 970-1006) et section 5.2 du rapport `fluidite/README.md` : quatre moments
absents de la prod. Ordinateur seulement, Chromium seulement (décision Matteo 12995 : ni WebKit ni téléphone).

| Moment de la charte | Avant (main 1edb1b4) | Après |
|---|---|---|
| Fiche ouverte (ordinateur) : la barre se replie, la fiche entre depuis la droite, 320 ms, sortie 240 ms, tiroir | fiche entière dès la 1re image ; la page voisine sautait de 264 px puis revenait en glissant (ouverture 540 puis 804 px, fermeture 1256 puis 992 px) | la colonne s'ouvre en 320 ms tiroir, en phase avec la barre ; la page passe de 992 à 804 px d'un seul mouvement ; la fiche entre depuis le bord droit (x 1284 à 828) en fondu et repart vers la droite en 240 ms |
| Appui sur un bouton : échelle 0,97, 100 ms, sortie | absent | posé sur les éléments que le prototype marque `.pressable`, sous leurs classes de la prod |
| Formation gardée : le marque-page se remplit avec un petit rebond, 240 ms, sortie | absent | rebond 0,85, 1,08, 1 (prototype l. 1346) sur le signet des cartes et du bouton de la fiche, au changement seulement ; remplissage en fondu |
| Graphiques de la fiche : anneau 670 ms, barres 420 ms, mentions, en cascade | absent | anneau jusqu'au taux (--d-scene x 1,6, comme le prototype), barres des trois années, barre des mentions de gauche à droite, délais 0, 1,5, 3 et 4,5 x --cascade |

Mouvement réduit : la colonne change de largeur d'un coup, la fiche ne se déplace pas, les graphiques sont déjà
remplis, aucune échelle à l'appui, aucun rebond. Le fondu de la charte est ramené à 0,001 ms par la règle globale de
`globals.css`, comme tous les fondus du site (BACKLOG, à arbitrer).

## Ce qui a changé

- `src/components/clairiere/fiche/HoteFiche.tsx` : à l'ordinateur, la fiche est posée dans une colonne `.fiche-col`
  qui reste montée et inerte le temps de sa sortie (la page voisine reste en ligne jusqu'au bout) ; la fin des
  mouvements est lue sur les transitions (`getAnimations`), donc suit `--lent` et le mouvement réduit. Le repli de la
  barre est demandé avant la peinture (`useLayoutEffect`) : en `useEffect`, il partait une image après la colonne et la
  page faisait un aller-retour de quelques pixels.
- `src/styles/clairiere/fiche-ouverture.css` (nouveau) : colonne, entrée et sortie, graphiques. La colonne coupe ce
  qui dépasse pendant le mouvement par `overflow-x: clip`, pas par `clip-path` : une fiche qui dépasse sans être coupée
  par overflow agrandit la zone défilable de la coquille, et le focus posé sur « Fermer » faisait défiler la page de
  444 px vers la gauche (mesuré : main en x -168 à la 1re image).
- `src/styles/clairiere/appui.css` (nouveau) : appui et fondu du remplissage du signet, pointeurs fins seulement.
- `src/components/clairiere/use-rebond.ts` (nouveau) : rebond par l'API Web Animations, durées et courbe de
  `mouvement.ts`. Branché dans `Fiche.tsx` et `conversation/Cartes.tsx` (3 lignes, accord de Claudette 1 par Jarvis).
- `Fiche.tsx` : l'anneau reçoit son taux en `--taux` ; le dégradé est dans `fiche-ouverture.css`, identique au repos.
- `globals.css` : deux `@import` (accord Jarvis). Aucun nouveau jeton ; `mouvement.css` et `mouvement.ts` intouchés.

## Vérification (verify-kit v2, Chromium, 17/10)

- **Gate statique** : `tsc` 0 erreur, `eslint` 0 erreur sur les fichiers touchés, `vitest` 38 fichiers, 314 tests,
  `next build` vert. `mouvement.test.ts` lit bien les trois fichiers neufs : sur copie jetable, une
  `transition: opacity 150ms ease` ajoutée à chacun le fait rougir. Le premier nom, `fiche-mouvement.css`, échappait au
  contrôle (motif d'exclusion non ancré, BACKLOG) : renommé.
- **Harnais** `verify/clairiere/fiche-mouvement.verif.mjs` (mesure image par image dans `fiche-mouvement.mesure.mjs`),
  Mes possibilités et conversation : entrée depuis la droite, fondu, page monotone (vitesse max 2,2 à 3,1 px/ms selon la
  passe, contre environ 28 px/ms avant), colonne en 320 ms tiroir, focus sur « Fermer la fiche » puis rendu au
  déclencheur, fiche montée et inerte pendant la sortie puis démontée, régime p95 16,7 à 17 ms et pire image 16,8 à
  18 ms, graphiques de 0 à leur valeur avec leurs durées et délais, appui 0,97 en 100 ms, rebond de 240 ms au clic et
  aucun au montage, mouvement réduit, 0 erreur console. Leviers, chacun rougit sa famille : `saut` (14 rouges,
  vitesse 32 à 60 px/ms), `fige` (5), `appui` (1), `rebond` (2), `charge` (régime p95 33 à 55 ms).
- **Conformité à l'atelier** (`conformite.spec.mjs`, 71 écrans, seuil par pixel 0) : 71 sur 71 après fusion de #112 ;
  après fusion de #113, 70 sur 71, le rouge étant 2.1 téléphone, intermittent connu sur main (BACKLOG), puis 3 passes
  vertes sur 3 de cet écran.
  Deux corrections dans ce lot : l'état 2.4 attend la fin des animations de la fiche avant le gardien ; les graphiques
  sont en remplissage `backwards` (en `both`, la transformation finie restait appliquée et l'anticrénelage des barres
  changeait : 2.4 ordinateur à 18 pixels).
- **Harnais existants**, A/B contre main servi à part : `fiche-defile` vert (il attend désormais la fin de l'entrée ;
  levier `hidden` toujours rouge, 7), `survol-icones` et `barre` verts. Le contrôle C de `barre`, rouge sur main
  (pastille d'Échéances de #111, boîte différente en mouvement réduit), est corrigé ici dans `survol-icones.css`. Deux
  rouges existent déjà sur main, identiques sur la branche (BACKLOG : axe « region » dans `carte-agrandie`, contrôle
  périmé de la barre dans `possibilites`).
- **Régression visuelle** `verify/clairiere/fiche-micro-retours.spec.mjs` : fiche d'ordinateur ouverte depuis Mes
  possibilités, gardée et retirée (`verify/__baselines__/fiche-micro-retours-*.png`, relues à l'œil : graphiques
  pleins, signet rempli puis vide), 2 sur 2 au second passage.
- **Vidéos** (hors dépôt, `~/projets/_orientai-ref/clairiere-fiche-2026-10-17/films/`) : avant et après, vitesse
  réelle et ralenti x4 (`--lent: 4`), même scénario : ouvrir la fiche depuis la conversation, la sauvegarder, appuyer,
  la fermer, garder une carte. Script : `verify/clairiere/fiche-mouvement.film.mjs`.

Oracle vision (planches tirées des films au ralenti) :

```json
{
  "captures": ["films/avant-x4.webm", "films/apres-x4.webm (8 images de l'ouverture chacune)"],
  "reference": "prototype-clairiere.html, charte du mouvement ; écran 2.4 de l'atelier pour l'état d'arrivée",
  "score": 0.9,
  "verdict": "pass",
  "differences": [
    { "zone": "fiche pendant l'ouverture", "attendu": "entre depuis la droite, la barre se replie en même temps", "constate": "conforme ; avant, fiche entière d'un coup et page comprimée puis ré-élargie", "gravite": "mineur" },
    { "zone": "mouvement réduit", "attendu": "fondu (charte)", "constate": "apparition d'un coup, règle globale de globals.css", "gravite": "mineur" }
  ]
}
```

## Limites

- Ordinateur et souris seulement : appui et rebond sous `pointer: fine` ; le téléphone est « à décider » au BACKLOG.
- Le compteur de la barre latérale qui « passe au chiffre suivant » (même ligne de la charte) est dans la Coquille,
  hors de ce lot.
- Les chiffres d'images viennent d'un Chromium sans écran sous WSL : ils comparent les versions entre elles, ils ne
  disent pas le ressenti sur l'ordinateur de Matteo.
