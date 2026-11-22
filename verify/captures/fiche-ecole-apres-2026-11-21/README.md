# Bloc « Après » des fiches d'école (B592, ordre 2026-11-21-1155)

Recette de Matteo du 20/11 sur iPhone (captures Telegram 15836 à 15838) : sur la fiche du bachelor de l'ESSEC, la section de
l'école donne le devenir des 596 diplômés, et juste en dessous le bloc « Après la formation » dit « Pas encore de chiffres
d'insertion ». Les deux se contredisent sur le même écran.

## Cause et étendue (mesures du 21/11)

- Le bloc se décide dans le front : `apres()` (`src/lib/clairiere/fiche.ts`) ne lit que le champ `insertion` de la route.
- Le back donne le devenir d'une école en texte, dans `selon_ecole.lignes`, et jamais dans `insertion`.
- Base servie, sha256 du fichier `6c6761484548`, lue par `fiches.lire()` du back (OrientIA `f343ce3e`), sans modèle :
  - 379 fiches portent `selon_ecole`, et 0 d'entre elles a un bloc `insertion` ;
  - 186 donnent un devenir dans la section de l'école ET avaient la ligne d'absence (113 fiches Parcoursup, 73 fiches
    `univ:` d'écoles) ;
  - les 193 autres n'ont pas de devenir.

## Correction

Sur une fiche qui porte une section d'école, la ligne d'absence ne se dit plus. Sans chiffre à montrer, le bloc « Après »
disparaît (règle 1.2 du contrat C5). Une fiche publique sans section d'école garde sa ligne. Des chiffres `insertion` sur
une fiche d'école restent affichés.

## Captures (bas de la fiche, là où se trouve le bloc)

Les captures `avant-main-960cdac5/` viennent du build de main `960cdac5`, construit à part dans une copie jetable. Les
captures `apres/` viennent de la branche. Données : sortie réelle du back (`src/lib/api/__fixtures__/fiches_ecole_v3b.json`,
base `6c6761484548`). Le téléphone fait 390 x 844 px, l'ordinateur 1280 x 800 px.

| Fiche | Cas | Avant | Après |
|---|---|---|---|
| `psup:26156` bachelor de l'ESSEC | devenir dans la section de l'école | ligne d'absence sous le devenir | plus de bloc « Après » |
| `univ:e503246ef39` ESSEC, programme grande école | devenir dans la section de l'école | ligne d'absence | plus de bloc « Après » |
| `psup_app:48138` ASCENCIA, apprentissage | section d'école sans devenir | ligne d'absence | plus de bloc « Après » : la fiche ne dit rien de l'insertion |
| `psup:25821` Dauphine, Parcoursup | fiche publique sans chiffres | ligne d'absence | ligne d'absence, inchangée |
| `univ:df136697919` Dauphine, site | fiche publique sans chiffres | ligne d'absence | ligne d'absence, inchangée |

## Témoins

- `src/lib/clairiere/ecole.test.ts`, bloc B592 : 2 tests rouges sur le code de main avant la correction, verts après. Avec le
  levier `CLAIRIERE_SABOTAGE=apres_ecole`, les 2 mêmes tests rougissent.
- `verify/ecole.verif.mjs` sur le build de main : 6 échecs, les 3 fiches d'école multipliées par 2 vues. Sur la branche :
  43 contrôles, tous verts, 0 erreur console. Avec le levier `VK_SANS_SELON_ECOLE=1`, les contrôles B592 rougissent.
- `verify/clairiere/fiche-ecole-apres.spec.mjs` : les références ont d'abord été prises sur main, puis la spec a été jouée
  sur la branche. Résultat : 2 rouges (fiches d'école) et 1 verte (fiche publique). Les références ont ensuite été prises
  sur la branche et la spec est restée verte sur 2 passes.

## Oracle vision

```json
{
  "captures": ["apres/tel-fiche-bachelor-bas.png", "apres/tel-fiche-apprentissage-bas.png", "apres/tel-fiche-psup-25821-bas.png"],
  "reference": "avant-main-960cdac5/ (même fiche, même largeur) et capture 15836 de la recette",
  "score": 0.95,
  "verdict": "pass",
  "differences": [
    { "zone": "bas de la fiche d'école", "attendu": "plus de « Pas encore de chiffres » sous le devenir", "constate": "bloc absent, les sources puis la note Parcoursup suivent la section de l'école", "gravite": "mineur" },
    { "zone": "fiche d'école sans devenir", "attendu": "rien de contradictoire", "constate": "la fiche ne dit plus rien de l'insertion (silence, pas une phrase)", "gravite": "mineur" }
  ]
}
```

## Témoin de prod (21/11, après la fusion)

Fusion de #192 en `1ccd3a2d`, déploiement Vercel `dpl_DGmXapeGCFDM7vBkHkvHFtaHdMhK` (READY, alias clairiere.eu), retour
arrière `dpl_8yq95SwCSMgzAQ1ecHmX2BTcdov5`. `verify/fiche-ecole-prod.verif.mjs` sur https://clairiere.eu au téléphone
(390 x 844) : 9 contrôles sur 9, captures dans `prod-dpl_DGmXapeG/`. Seuls le flux de conversation et le titre sont
simulés (aucun tour payant) ; les fiches viennent de la vraie route `/api/v2/fiches` de la prod, et le script vérifie
qu'elles en viennent.
- psup:26156 : section de l'école et devenir des 596 diplômés affichés ; ni ligne d'absence ni bloc « Après ».
- psup:25821 : la ligne d'absence reste.
- 0 erreur de la page, 0 erreur console.

Non établi : ce témoin n'a pas été joué sur le déploiement précédent. Son URL rend 429 (protection Vercel). Ce qui
discrimine, ce sont les mêmes contrôles joués sur le build local de main (6 échecs, section « Témoins »).

## Témoin de prod mis à jour (22/11, variante B)

La variante B de la fiche d'école est en ligne depuis le 22/11 à 17h07 (site `023360c6`, Vercel
`dpl_DDzx2hSr3DM9wPJqPW56zbkHyKHk` ; moteur `aab8f6b2`, Railway `d8f208f8`). **L'ancien critère du témoin est caduc
depuis cette heure-là.** Il cherchait la section en phrases `selon-ecole` et « Que deviennent les N diplômés », que la
variante B remplace par des rubriques, et il refusait tout titre commençant par « APRÈS », ce qui attrape le nouveau
bloc « Après le bachelor ». Rejoué tel quel sur clairiere.eu à 17h33 : 2 échecs sur 9. Le fond de B592 tenait pourtant,
sans ligne d'absence et avec le devenir en chiffres.

Le critère porte désormais sur le fond, sans lire de titre de section :
- psup:26156 : aucun `.f-vide`, aucun texte « Pas encore de chiffres d'insertion », et le devenir présent en chiffres
  (`[data-section="ecole-devenir"]`, au moins une part en %) ;
- psup:25821 : la ligne d'absence reste ;
- 0 erreur de la page, 0 erreur console.

Discriminant, joué le 22/11 sur les vraies fiches de la route `/api/v2/fiches` de la prod :
- sur le déploiement de main `960cdac5` (avant #192, `dpl_8yq95SwCSMgzAQ1ecHmX2BTcdov5`) : ROUGE, 3 échecs (`.f-vide` : 1,
  texte d'absence présent, aucun devenir en chiffres). Capture dans `fautive-2026-11-22-960cdac5/` : le devenir des 596
  diplômés, puis « Pas encore de chiffres d'insertion » juste en dessous, c'est-à-dire le défaut de la recette. Le
  Chromium du harness passe le défi anti-robot de Vercel que curl ne passe pas (429) : le « non établi » du 21/11 est levé ;
- sur https://clairiere.eu à 17h36 : VERT, 10 contrôles sur 10 (parts du devenir 8 % | 64 % | 28 %). Captures dans
  `prod-2026-11-22-variante-b/`.
