# Dates officielles de Parcoursup 2027

Ordre 2026-11-04-1605. Source : `calendrier-parcoursup-2027-805_1.pdf`, parcoursup.gouv.fr, téléchargé et lu le 04/11/2026
(`pdftotext`).

## Ce qui change pour l'élève

| Étape | Avant | Après | PDF |
|---|---|---|---|
| Ouverture des vœux | 20 janvier | **18 janvier** | lundi 18 janvier |
| Dernier jour des vœux | 11 mars | 11 mars | jeudi 11 mars |
| Confirmation, dernier jour | 1er avril | 1er avril | jeudi 1er avril |
| Début de la phase d'admission | 2 juin | **1er juin** | mardi 1er juin |
| Classement des vœux en attente | 5 au 8 juin | **4 au 7 juin** | vendredi 4 au lundi 7 juin inclus |
| Phase complémentaire, début | 10 juin | 10 juin | jeudi 10 juin |
| Phase principale, fin | 10 juillet | 10 juillet | samedi 10 juillet |
| Phase complémentaire, fin | 10 septembre | **9 septembre** | jeudi 9 septembre |

Retirés, décision de Jarvis du 04/11, absents du PDF : « Ouvre le 11 mars » (confirmation) et « Ouvre le 2 avril »
(apprentissage). Le PDF permet ces vœux en apprentissage dès la phase du 18 janvier au 11 mars, et « toujours » après le
1er avril : un élève ne doit pas croire qu'il doit attendre.

## Effet sur la tête « Prochaine étape »

Les deux ouvertures rangeaient aussi les étapes. Les passer au 18 janvier aurait mis la confirmation en tête de 7.2 à la
place de la bourse, donc changé un écran validé. Elles restent comme rang seulement (`ouvertureRangSeul`, `echeances.ts`)
et ne s'affichent plus nulle part. Cas mesurés, jours simulés dans `dates-officielles.verif.mjs`, « avant » lu sur le build de `origin/main` :

| Jour et état | Avant | Après |
|---|---|---|
| 10/02/2027, vœux et bourse faits | Ouvre le 11 mars, Compléter votre dossier | **1er avril**, Compléter votre dossier |
| 10/02/2027, vœux, bourse et confirmation faits | Ouvre le 2 avril, Ajouter des vœux en apprentissage | **10 juillet**, Ajouter des vœux en apprentissage |

Même règle pour tout état où l'une de ces deux étapes est la première à venir, filtres compris. 7.1 et 7.2 ne changent pas. Une étape ouverte passe toujours avant une étape à venir.

## Gardé, à arbitrer

- **« Jusqu'au 10 juillet » de l'apprentissage** : absent du PDF. Gardé : `fin` porte la date et le mois de la ligne, la date du
  téléphone et la sortie de l'étape après son terme (`parMois`, `prochaineEtape`, `Echeances.tsx:95`). Le retirer demande une
  ligne sans date, à dessiner. Depuis le retrait de « Ouvre le 2 avril », elle peut aussi apparaître en tête (tableau ci-dessus).
- **« Premières réponses »** : le PDF écrit « Début de la phase d'admission principale » et « Je reçois les réponses des
  formations et je décide ». Même sens, gardé (Jarvis, 04/11).
- **Barre Découverte au 3 décembre** : date de démo, le PDF dit octobre à janvier. Repère visuel, gardé (Jarvis, 04/11).
- **Autres dates de démo non vérifiées** : barre Dossier (12 mars), bourse, Crous, CVEC, inscription, aide à la mobilité, alors
  que la note de la page dit « relevées sur les sites officiels » (BACKLOG).
- **Mon Master** : aucune date officielle trouvée, rien changé.

## Copie de l'atelier

Les JSON se génèrent depuis l'atelier et la conformité compare le site à l'atelier : les dates ont été corrigées dans les 13
écrans au manifeste, puis régénérées (`donnees.mjs`, `donnees-echeances.mjs`, `--verifier` à jour). Dir-2, Dir-3, Frise-A, B, C et
le prototype, absents des manifestes, gardent les anciennes dates (BACKLOG). Références : `--accepter-nouvelle-empreinte` sur les
écrans modifiés seulement ; les 58 autres, régénérés sans ce drapeau, redonnent leur empreinte du manifeste.

## Vérification (verify-kit v2)

1. **Porte statique** (`verify-web.sh`) : tsc OK, eslint 0 erreur (5 avertissements), vitest 354 sur 354, build OK.
2. **Harnais** : `dates-officielles.verif.mjs` tout vert, 0 erreur console, jour réel et jours charnières. Témoin : le même
   harnais sur un build de `origin/main` dafafff rend 33 échecs. `accueil.verif.mjs`, `echeances.verif.mjs` verts.
3. **Régression visuelle** : `survol-icones` 6 sur 6. Conformité au pixel : **43 sur 71, dont les 13 écrans modifiés**. Les **28
   rouges sont antérieurs** : rejoués sur un build propre de `origin/main` dafafff, mêmes écrans, mêmes valeurs d'écart. Hors du
   lot, au BACKLOG. La CI ne joue pas cette conformité (`.github/workflows/a11y.yml` : vitest a11y, eslint, e2e).
4. **Oracle vision** : verdict ci-dessous, sur `captures/`.

Falsification :

| Levier | Résultat |
|---|---|
| `CLAIRIERE_SABOTAGE=echeance` | 4 tests rouges, dont le test du calendrier officiel |
| `CLAIRIERE_SABOTAGE=jour` | 2 tests rouges |
| `CLAIRIERE_SABOTAGE=ouverture` (la tête réaffiche les ouvertures) | 2 tests rouges |
| Test du calendrier officiel, sur le code de `origin/main` | 2 tests rouges |
| 7.3 téléphone : `sous_pixel_1px`, `sous_pixel_un_element`, `sous_pixel_intrus`, `couleur_texte`, `un_px` | 5 rouges sur 5 |

### 7.3 téléphone : écart déclaré

Le retrait des deux phrases raccourcit la page, dont la hauteur ne tombe plus sur le pixel ; Chromium arrondit le défilement.
Mesure du 04/11 sur le site servi : 57 paires à dy = -0,21875, dx = 0, tailles identiques, 10 530 pixels avant translation ; puis 6
pixels à 1/255 au plus dans le coin de « Déjà fait », le même arc pointillé que 7.3 ordinateur. Déclaré à l'identique de
l'ordinateur (`ecarts-acceptes-lot3.json`, accord Jarvis du 04/11), le reste de l'écran à 0 pixel. Toute autre modification de la
hauteur de cette liste peut faire tomber ce contrôle : c'est voulu, il faudra remesurer.

### Oracle vision

```json
{
  "captures": [
    "captures/accueil-ordi-jour-reel.png",
    "captures/accueil-tel-15-janvier.png",
    "captures/echeances-ordi-10-fevrier.png",
    "captures/echeances-tel-10-fevrier.png"
  ],
  "reference": "PDF officiel du 04/11/2026 et écrans 1.1, 7.1 de l'atelier corrigé",
  "score": 1.0,
  "verdict": "pass",
  "differences": []
}
```

Lu sur les captures : 18 janv., 11 mars, 1er avril, 1er juin sur la frise ; barres Vœux et Réponses recalées ; « Un vœu non
confirmé est supprimé. » sans « Ouvre le » ; rien de coupé, couleurs et typographie inchangées. Hors périmètre headless : aucun
test sur un vrai téléphone.
