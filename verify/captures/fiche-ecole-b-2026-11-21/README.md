# Fiche d'école, variante B : captures et oracle vision (ordre 2026-11-21-1625)

Sorties réelles de la route (`fiches_ecole_b.json`, base `6c6761484548`, moteur `feat/fiche-ecole-b`). `ordi-*` : fiche
entière à 1280 px. `tel-*-haut` : haut de la feuille à 390 x 844. Harness `verify/ecole-b.verif.mjs` : 98 contrôles sur
98, 0 erreur console ; avec le levier `VK_SANS_ECOLE=1`, 70 échecs. `verify/ecole.verif.mjs` reste vert. Spec visuelle
`fiche-ecole-b` : 4 références à 390 px, vertes sur 2 passes avec celles de B592 (7 sur 7).

Première passe de l'oracle (même jour), deux défauts corrigés avant ces captures :
- une fiche hors Parcoursup renvoyait au « bloc Admission », qu'elle n'a pas ;
- « au concours Admission sur dossier » devient « en admission sur dossier ».

```json
{
  "captures": ["ordi-psup-26156.png", "ordi-univ-ed51e2fcf34.png", "tel-univ-ef185526a77-haut.png", "../../__baselines__/fiche-ecole-b-390-egc-sans-devenir-haut.png"],
  "reference": "maquette B choisie par Matteo (15887), branche maquette/fiche-ecole-variantes ; oracle du contrat (vecteurs.json, affichage)",
  "score": 0.9,
  "verdict": "pass",
  "differences": [
    { "zone": "places de Clermont", "attendu": "portée lisible", "constate": "titre de section « tout le programme », ligne « au concours BCE (campus Clermont) » : la ligne dit le campus, le titre reste général (B597)", "gravite": "mineur" },
    { "zone": "titre au repli", "attendu": "aucun type inventé", "constate": "« Diplôme visé par l'État, ESSEC Business School » sur une fiche de grade master : juste, mais moins parlant qu'un type (B635)", "gravite": "mineur" }
  ]
}
```
