# Fiche d'école, variante B, version 3 : captures et oracle vision (ordre 2026-11-21-1625)

Tête finale `3d960bc` (contrôle ciblé du 21/11 au soir) : part non détaillée dès 10 % quel que soit l'effectif, puis
« sur N diplômés » sous 50 ; « poursuivent leurs études en France ». Harness 331 sur 331 (lignes des étiquettes comprises),
levier 246 échecs, `ecole.verif.mjs` vert, spec visuelle 7 sur 7 sur 2 passes. Fiche ESRA (psup:26443) ajoutée.

Version 3 (contre-relecture du 21/11 au soir) : tête `f28d7c0`.
- harness : 313 contrôles sur 313, dont les lignes des étiquettes du bandeau au téléphone (deux au plus, mesurées dans
  le navigateur) ; la première passe à `309da7d` en avait trouvé 8 à trois lignes, d'où les tuiles de places et de
  devenir sur toute la largeur et deux étiquettes raccourcies ;
- levier `VK_SANS_ECOLE=1` : 232 échecs ; `verify/ecole.verif.mjs` : vert ;
- spec `fiche-ecole-b` : les références de la version 2 rougissent sur 4 sur 4 ; les nouvelles sont vertes sur 2 passes,
  avec celles de B592 (7 sur 7).
Oracle vision : pass ; ESSEC « 445 places au concours BCE, après une prépa » ; ASCENCIA « Gratuit pour l'apprenti »
en tête de la section Coût, puis le prix hors apprentissage ; Clermont « Plusieurs voies » et « sur titres » dans chaque
ligne d'admission sur titres.

Ce qui suit décrit la version 2.

Version 2, après la relecture indépendante E1 et E2 du 21/11 (constats B1 à B5 et C1 à C11 classés par Jarvis). Sorties
réelles de la route (`fiches_ecole_b.json`, base `6c6761484548`, moteur `feat/fiche-ecole-b`), 14 fiches des vecteurs et
psup:25821.

Fichiers :
- `ordi-*` : fiche entière à 1280 px ;
- `tel-*-haut` : premier écran à 390 x 844 ;
- `tel-*-sections`, `tel-*-places`, `tel-*-devenir` : le bas de la fiche au téléphone. E2 ne l'avait pas en version 1.

Vérification, tête `538fbfd` :
- harness `verify/ecole-b.verif.mjs` : 245 contrôles sur 245, 0 erreur console ;
- levier `VK_SANS_ECOLE=1` : 192 échecs ;
- `verify/ecole.verif.mjs` : vert ;
- spec `fiche-ecole-b` : les références de la version 1 rougissent sur 4 sur 4, comme attendu ; les nouvelles références
  sont vertes sur 2 passes, avec celles de B592 (7 sur 7).

Défaut trouvé par l'oracle en version 2, corrigé avant ces captures : chez GEM, 200 places « sur titres » entrent après
le bac, alors que la définition disait « avec un premier diplôme ». Elle dit maintenant « au vu des diplômes déjà obtenus
(le bac pour une entrée en 1re année) ».

```json
{
  "captures": ["ordi-univ-ea785331ae9.png", "tel-psup-51917-haut.png", "tel-psup-26156-places.png", "ordi-univ-eb39fbd029e.png", "tel-univ-ed51e2fcf34-devenir.png", "../../__baselines__/fiche-ecole-b-390-egc-sans-devenir-haut.png"],
  "reference": "constats E1 et E2 du 21/11 ; oracle du contrat version 2 (vecteurs.json, affichage)",
  "score": 0.9,
  "verdict": "pass",
  "differences": [
    { "zone": "bandeau à trois tuiles", "attendu": "pas de tuile de places pour un parcours ou sans porte de l'entrée", "constate": "case vide en bas à droite (ISC Sport-Études)", "gravite": "mineur" },
    { "zone": "fond derrière la feuille au téléphone", "attendu": "la page de la conversation", "constate": "fond d'une autre fiche, effet du harness (B642)", "gravite": "mineur" }
  ]
}
```
