# Carte du lot 2 : fiche formation et Mes possibilités

Fichier PRODUIT par `node scripts/refonte-clairiere/carte-lot2.mjs` : ne pas l'éditer à la main. Textes lus dans les
artboards de `docs/refonte-clairiere/atelier` (zone propre au lot 2 de chaque écran ; le reste est dans CARTE.md),
déclarations dans `docs/refonte-clairiere/lot2/blocs.mjs`, couverture dans `lot2/mesures/couverture_fiche.json`.
`--verifier` échoue si ce fichier est périmé.

Mesure : base 8f1827b322de (prod), moteur 094f628f ; 3945 formations dans la base, 419 cartes des trames réelles (313 formations distinctes).

Compte : 8 écrans, 224 textes et aria-labels, 53 déclarations, 53 classes.

## Écrans

| Écran (fichier) | Route | Zone | Textes |
|---|---|---|---|
| 2.4 Fiche formation : ordinateur (barre latérale repliée tant que la fiche est ouverte)<br>`Conv-5-fiche-ordi.dc.html` (2. Conversation) | /conversation/[id]?fiche=<id> | `aside.fiche` | 47 |
| 2.4 Fiche formation : téléphone (feuille du bas)<br>`Conv-5-fiche-tel.dc.html` (2. Conversation) | /conversation/[id]?fiche=<id> | `aside.fiche` | 47 |
| 5.1 Mon parcours : ordinateur (frise par années, suites en pointillés)<br>`Pos-1-parcours-ordi.dc.html` (5. Mes possibilités) | /mes-possibilites | `section.poss` | 33 |
| 5.1 Mon parcours : téléphone (une formation par ligne, règle des années)<br>`Pos-1-parcours-tel.dc.html` (5. Mes possibilités) | /mes-possibilites | `section.lecture` | 34 |
| 5.2 Page vide : ordinateur (comment sauvegarder, bouton vers Claire)<br>`Pos-2-vide-ordi.dc.html` (5. Mes possibilités) | /mes-possibilites | `section.poss` | 12 |
| 5.2 Page vide : téléphone<br>`Pos-2-vide-tel.dc.html` (5. Mes possibilités) | /mes-possibilites | `section.lecture` | 13 |
| 5.3 Une formation : ordinateur (suites en pointillés, invitation à demander à Claire)<br>`Pos-3-une-ordi.dc.html` (5. Mes possibilités) | /mes-possibilites | `section.poss` | 20 |
| 5.3 Une formation : téléphone<br>`Pos-3-une-tel.dc.html` (5. Mes possibilités) | /mes-possibilites | `section.lecture` | 18 |

## Sources

| Source | État | Origine | Couverture, base entière | Couverture, cartes des trames réelles | Manque |
|---|---|---|---|---|---|
| `fiche.nom` | existe | M /v2/fiches `nom` (forme.nom_affiche) ; S src/lib/api/fiches.ts | - | - | - |
| `fiche.etablissement` | existe | M /v2/fiches `etablissement` (libellé de la base, pas le nom court de l'atelier) | - | - | - |
| `fiche.statut` | existe | M /v2/fiches `statut` (table formation) | statut : Parcoursup 2939/2939 (100 %), apprentissage 526/526 (100 %), MonMaster 0/480 (0 %) | statut : Parcoursup 371/371 (100 %), apprentissage 41/41 (100 %), MonMaster 0/7 (0 %) | - |
| `fiche.taux` | existe | M /v2/fiches rubriques.taux_acces (valeur et session) | taux_acces_route : Parcoursup 2937/2939 (100 %), apprentissage 0/526 (0 %), MonMaster 372/480 (78 %) | taux_acces_route : Parcoursup 371/371 (100 %), apprentissage 0/41 (0 %), MonMaster 6/7 (86 %) | - |
| `fiche.places_candidats` | existe | M /v2/fiches rubriques.places et rubriques.candidats | places_route : Parcoursup 2939/2939 (100 %), apprentissage 526/526 (100 %), MonMaster 480/480 (100 %)<br>candidats_route : Parcoursup 2800/2939 (95 %), apprentissage 526/526 (100 %), MonMaster 471/480 (98 %)<br>anneau_complet (taux, places, candidats) : Parcoursup 2800/2939 (95 %), apprentissage 0/526 (0 %), MonMaster 372/480 (78 %) | places_route : Parcoursup 371/371 (100 %), apprentissage 41/41 (100 %), MonMaster 7/7 (100 %)<br>candidats_route : Parcoursup 368/371 (99 %), apprentissage 41/41 (100 %), MonMaster 7/7 (100 %)<br>anneau_complet (taux, places, candidats) : Parcoursup 368/371 (99 %), apprentissage 0/41 (0 %), MonMaster 6/7 (86 %) | - |
| `fiche.mentions` | existe | M /v2/fiches rubriques.mentions_admis (5 parts disjointes, dont part_mention_tbf : l'atelier en dessine 4) | mentions_5_parts : Parcoursup 2939/2939 (100 %), apprentissage 0/526 (0 %), MonMaster 0/480 (0 %)<br>mention_tbf_non_nulle : Parcoursup 684/2939 (23 %), apprentissage 0/526 (0 %), MonMaster 0/480 (0 %) | mentions_5_parts : Parcoursup 371/371 (100 %), apprentissage 0/41 (0 %), MonMaster 0/7 (0 %)<br>mention_tbf_non_nulle : Parcoursup 99/371 (27 %), apprentissage 0/41 (0 %), MonMaster 0/7 (0 %) | - |
| `fiche.bac_general` | existe | M /v2/fiches rubriques.bac_admis, champ repartition_admis_bac_general | bac_general : Parcoursup 2788/2939 (95 %), apprentissage 0/526 (0 %), MonMaster 0/480 (0 %) | bac_general : Parcoursup 368/371 (99 %), apprentissage 0/41 (0 %), MonMaster 0/7 (0 %) | - |
| `fiche.cout` | existe | M /v2/fiches rubriques.cout ; la ligne de l'atelier est la forme droits + CVEC | cout_un_chiffre_au_moins : Parcoursup 2549/2939 (87 %), apprentissage 526/526 (100 %), MonMaster 0/480 (0 %)<br>cout_droits_et_cvec : Parcoursup 1618/2939 (55 %), apprentissage 0/526 (0 %), MonMaster 0/480 (0 %)<br>cout_scolarite_annuelle : Parcoursup 170/2939 (6 %), apprentissage 0/526 (0 %), MonMaster 0/480 (0 %) | cout_un_chiffre_au_moins : Parcoursup 333/371 (90 %), apprentissage 41/41 (100 %), MonMaster 0/7 (0 %)<br>cout_droits_et_cvec : Parcoursup 235/371 (63 %), apprentissage 0/41 (0 %), MonMaster 0/7 (0 %)<br>cout_scolarite_annuelle : Parcoursup 17/371 (5 %), apprentissage 0/41 (0 %), MonMaster 0/7 (0 %) | - |
| `fiche.sources` | site | M source de chaque chiffre (libellés longs) ; S table de noms courts à écrire (« Service-public.fr ») | - | - | `S-noms-courts-sources` |
| `fiche.lien` | existe | M /v2/fiches `lien` et `plateforme` | - | - | - |
| `C5.serie` | C5 | M valeur_lue, taux_acces sessions 2023 à 2025 (règle montre_au_modele) ; aucune rubrique de la route | serie_taux_3_sessions : Parcoursup 2682/2939 (91 %), apprentissage 0/526 (0 %), MonMaster 0/480 (0 %)<br>serie_taux_2_sessions_ou_plus : Parcoursup 2817/2939 (96 %), apprentissage 0/526 (0 %), MonMaster 0/480 (0 %) | serie_taux_3_sessions : Parcoursup 357/371 (96 %), apprentissage 0/41 (0 %), MonMaster 0/7 (0 %)<br>serie_taux_2_sessions_ou_plus : Parcoursup 364/371 (98 %), apprentissage 0/41 (0 %), MonMaster 0/7 (0 %) | `M-fiche-tendance` |
| `C5.lieu` | C5 | M table lieu (rang 1) : lat, lon, precision_geo, code_departement, departement ; lus par M src/v2/outils.py:651, jamais rendus | coordonnees : Parcoursup 2939/2939 (100 %), apprentissage 526/526 (100 %), MonMaster 462/480 (96 %)<br>coordonnees_precision_formation : Parcoursup 2937/2939 (100 %), apprentissage 516/526 (98 %), MonMaster 0/480 (0 %)<br>coordonnees_hors_metropole : Parcoursup 152/2939 (5 %), apprentissage 10/526 (2 %), MonMaster 5/480 (1 %)<br>coordonnees_a_plus_de_20_km_de_la_commune : Parcoursup 5/2939 (0 %), apprentissage 0/526 (0 %), MonMaster 0/480 (0 %)<br>departement : Parcoursup 2939/2939 (100 %), apprentissage 526/526 (100 %), MonMaster 480/480 (100 %) | coordonnees : Parcoursup 371/371 (100 %), apprentissage 41/41 (100 %), MonMaster 7/7 (100 %)<br>coordonnees_precision_formation : Parcoursup 371/371 (100 %), apprentissage 37/41 (90 %), MonMaster 0/7 (0 %)<br>coordonnees_hors_metropole : Parcoursup 7/371 (2 %), apprentissage 2/41 (5 %), MonMaster 0/7 (0 %)<br>coordonnees_a_plus_de_20_km_de_la_commune : Parcoursup 1/371 (0 %), apprentissage 0/41 (0 %), MonMaster 0/7 (0 %)<br>departement : Parcoursup 371/371 (100 %), apprentissage 41/41 (100 %), MonMaster 7/7 (100 %) | `M-fiche-carte` |
| `C5.boursiers` | C5 | M valeur_lue part_boursiers (session la plus récente) | boursiers : Parcoursup 2939/2939 (100 %), apprentissage 0/526 (0 %), MonMaster 0/480 (0 %) | boursiers : Parcoursup 371/371 (100 %), apprentissage 0/41 (0 %), MonMaster 0/7 (0 %) | `M-fiche-promo` |
| `C5.academie` | C5 | M valeur_lue part_meme_academie | academie : Parcoursup 2939/2939 (100 %), apprentissage 0/526 (0 %), MonMaster 0/480 (0 %)<br>promo_3_chiffres : Parcoursup 2788/2939 (95 %), apprentissage 0/526 (0 %), MonMaster 0/480 (0 %) | academie : Parcoursup 371/371 (100 %), apprentissage 0/41 (0 %), MonMaster 0/7 (0 %)<br>promo_3_chiffres : Parcoursup 368/371 (99 %), apprentissage 0/41 (0 %), MonMaster 0/7 (0 %) | `M-fiche-promo` |
| `C5.selectivite` | C5 | M formation.selectivite (« formation sélective » / « formation non sélective »), aussi dans la trame formations (Q16) | selectivite : Parcoursup 2939/2939 (100 %), apprentissage 526/526 (100 %), MonMaster 0/480 (0 %)<br>non_selective : Parcoursup 1002/2939 (34 %), apprentissage 2/526 (0 %), MonMaster 0/480 (0 %) | selectivite : Parcoursup 371/371 (100 %), apprentissage 41/41 (100 %), MonMaster 0/7 (0 %)<br>non_selective : Parcoursup 119/371 (32 %), apprentissage 0/41 (0 %), MonMaster 0/7 (0 %) | `M-selectivite` |
| `C5.prepa` | C5 | aucun champ dans la base : règle proposée sur formation.filiere = « Formation d'ingénieur Bac + 5 » (Q16) | prepa_integree_filiere_ingenieur_bac5 : Parcoursup 11/2939 (0 %), apprentissage 0/526 (0 %), MonMaster 0/480 (0 %)<br>prepa_integree_intitule : Parcoursup 3/2939 (0 %), apprentissage 0/526 (0 %), MonMaster 0/480 (0 %) | prepa_integree_filiere_ingenieur_bac5 : Parcoursup 0/371 (0 %), apprentissage 0/41 (0 %), MonMaster 0/7 (0 %)<br>prepa_integree_intitule : Parcoursup 0/371 (0 %), apprentissage 0/41 (0 %), MonMaster 0/7 (0 %) | `M-prepa-integree` |
| `Q7.insertion` | decision | M insertion_lue et champs insertion_nationale_* ; exclus de /v2/fiches par conception (M src/api/fiches.py:8-9, Matteo 11140) | insertion_etablissement_avec_taux : Parcoursup 478/2939 (16 %), apprentissage 42/526 (8 %), MonMaster 412/480 (86 %)<br>insertion_nationale_seule : Parcoursup 238/2939 (8 %), apprentissage 7/526 (1 %), MonMaster 55/480 (11 %) | insertion_etablissement_avec_taux : Parcoursup 102/371 (27 %), apprentissage 4/41 (10 %), MonMaster 7/7 (100 %)<br>insertion_nationale_seule : Parcoursup 75/371 (20 %), apprentissage 0/41 (0 %), MonMaster 0/7 (0 %) | `M-fiche-insertion` |
| `site.duree` | site | S src/lib/panneau/durees.ts (placer, texteDuree), depuis le type | - | - | - |
| `site.suites` | site | S src/lib/panneau/suites.ts:7-21 (repères validés par Matteo 11143), joints par « , ou » | - | - | - |
| `site.possibilites` | existe | S src/lib/storage/possibilites.ts (instantané : nom, établissement, commune, type, domaine(s), taux, places), rafraîchi par /v2/fiches | - | - | - |
| `site.domaine` | existe | S instantané `domaines` (M2) ou `domaine`, libellé en capitales | - | - | - |
| `site.type` | site | S instantané `type` : 3 couleurs dans l'atelier (licence, BUT, école), aucune pour les autres types | - | - | `S-couleurs-types` |
| `site.carrousel` | site | 4 formations réelles fixes, textes de l'atelier (psup:4098, psup:32743, psup:23251, psup:4188 dans la base 8f1827b322de) | - | - | - |
| `site.vignette` | site | contour SVG de l'atelier (France et Corse), repère projeté depuis C5.lieu ; clic vers la carte zoomée (fond de carte à choisir) | - | - | `S-fond-de-carte` |
| `site.derive` | site | texte construit à partir d'autres sources de la même fiche ou ligne | - | - | - |
| `site.fixe` | site | texte d'interface de l'atelier, recopié | - | - | - |

## Textes par écran

### Conv-5-fiche-ordi.dc.html

| Texte de l'atelier | Déclaration | Source | Composant | Règle |
|---|---|---|---|---|
| FICHE FORMATION | fiche-sur | `site.fixe` | fiche |  |
| Licence Informatique | fiche-nom | `fiche.nom` | entete |  |
| Université Toulouse III Paul Sabatier | fiche-etab | `fiche.etablissement` | entete |  |
| 3 ans | fiche-duree | `site.duree` | entete |  |
| Public | fiche-statut | `fiche.statut` | entete |  |
| Non sélective | fiche-non-selective | `C5.selectivite` | entete | étiquette seulement pour « formation non sélective » ; définition au toucher (texte à écrire, non dessiné) |
| Toulouse (31) | fiche-vignette | `C5.lieu` | vignette | commune (code du département) |
| ADMISSION 2025 | fiche-admission | `fiche.taux` | fiche | session du taux |
| 45 % | fiche-anneau | `fiche.taux` | acces |  |
| des candidats ont reçu une proposition | fiche-anneau-legende | `site.fixe` | acces |  |
| 294 places pour 3 054 candidats | fiche-places | `fiche.places_candidats` | acces |  |
| 53 % | fiche-tendance-valeur | `C5.serie` | acces |  |
| 57 % | fiche-tendance-valeur | `C5.serie` | acces |  |
| 45 % | fiche-tendance-valeur | `C5.serie` | acces |  |
| 2023 | fiche-tendance-annee | `C5.serie` | acces |  |
| 2024 | fiche-tendance-annee | `C5.serie` | acces |  |
| 2025 | fiche-tendance-annee | `C5.serie` | acces |  |
| QUI EST ADMIS | fiche-qui | `site.fixe` | fiche |  |
| Sans mention | fiche-mentions-nom | `site.fixe` | admis |  |
| 49 % | fiche-mentions-valeur | `fiche.mentions` | admis |  |
| AB | fiche-mentions-nom | `site.fixe` | admis |  |
| 34 % | fiche-mentions-valeur | `fiche.mentions` | admis |  |
| B | fiche-mentions-nom | `site.fixe` | admis |  |
| 15 % | fiche-mentions-valeur | `fiche.mentions` | admis |  |
| TB | fiche-mentions-nom | `site.fixe` | admis |  |
| 2 % | fiche-mentions-valeur | `fiche.mentions` | admis |  |
| 97 % | fiche-promo-bac | `fiche.bac_general` | admis |  |
| bac général | fiche-promo-bac | `fiche.bac_general` | admis |  |
| 21 % | fiche-promo-boursiers | `C5.boursiers` | admis |  |
| boursiers | fiche-promo-boursiers | `C5.boursiers` | admis |  |
| 68 % | fiche-promo-academie | `C5.academie` | admis |  |
| de l'académie | fiche-promo-academie | `C5.academie` | admis |  |
| COÛT | fiche-cout-titre | `site.fixe` | fiche |  |
| 178 € | fiche-cout-valeur | `fiche.cout` | fiche |  |
| par an, plus | fiche-cout-texte | `site.fixe` | fiche | forme droits + CVEC seulement dans l'atelier |
| 105 € | fiche-cout-valeur | `fiche.cout` | fiche |  |
| de CVEC | fiche-cout-texte | `site.fixe` | fiche | forme droits + CVEC seulement dans l'atelier |
| APRÈS LA LICENCE | fiche-apres-titre | `site.derive` | fiche | « APRÈS LA » + type : seule la licence est dessinée |
| Pas encore de chiffres d'insertion pour cette licence. | fiche-apres-vide | `Q7.insertion` | apres | ligne d'absence ; dépend de Q7 (le chiffre national de la mention existe pour cette licence) |
| Parcoursup 2025, Service-public.fr | fiche-note | `fiche.sources` | fiche |  |
| Sauvegarder dans Mes possibilités | fiche-sauver | `site.fixe` | pied |  |
| Parcoursup | fiche-lien | `fiche.lien` | pied |  |
| (aria) Fermer la fiche | fiche-fermer | `site.fixe` | fiche |  |
| (aria) Voir sur la carte : Toulouse, Haute-Garonne | fiche-vignette-aria | `C5.lieu` | vignette | « Voir sur la carte : <commune>, <département> » |
| (aria) 45 % des candidats ont reçu une proposition | fiche-anneau-aria | `fiche.taux` | acces |  |
| (aria) Taux de proposition : 53 % en 2023, 57 % en 2024, 45 % en 2025 | fiche-tendance-aria | `C5.serie` | acces |  |
| (aria) Mention au bac des admis : sans mention 49 %, assez bien 34 %, bien 15 %, très bien 2 % | fiche-mentions-aria | `fiche.mentions` | admis |  |

### Conv-5-fiche-tel.dc.html

| Texte de l'atelier | Déclaration | Source | Composant | Règle |
|---|---|---|---|---|
| FICHE FORMATION | fiche-sur | `site.fixe` | fiche |  |
| Licence Informatique | fiche-nom | `fiche.nom` | entete |  |
| Université Toulouse III Paul Sabatier | fiche-etab | `fiche.etablissement` | entete |  |
| 3 ans | fiche-duree | `site.duree` | entete |  |
| Public | fiche-statut | `fiche.statut` | entete |  |
| Non sélective | fiche-non-selective | `C5.selectivite` | entete | étiquette seulement pour « formation non sélective » ; définition au toucher (texte à écrire, non dessiné) |
| Toulouse (31) | fiche-vignette | `C5.lieu` | vignette | commune (code du département) |
| ADMISSION 2025 | fiche-admission | `fiche.taux` | fiche | session du taux |
| 45 % | fiche-anneau | `fiche.taux` | acces |  |
| des candidats ont reçu une proposition | fiche-anneau-legende | `site.fixe` | acces |  |
| 294 places pour 3 054 candidats | fiche-places | `fiche.places_candidats` | acces |  |
| 53 % | fiche-tendance-valeur | `C5.serie` | acces |  |
| 57 % | fiche-tendance-valeur | `C5.serie` | acces |  |
| 45 % | fiche-tendance-valeur | `C5.serie` | acces |  |
| 2023 | fiche-tendance-annee | `C5.serie` | acces |  |
| 2024 | fiche-tendance-annee | `C5.serie` | acces |  |
| 2025 | fiche-tendance-annee | `C5.serie` | acces |  |
| QUI EST ADMIS | fiche-qui | `site.fixe` | fiche |  |
| Sans mention | fiche-mentions-nom | `site.fixe` | admis |  |
| 49 % | fiche-mentions-valeur | `fiche.mentions` | admis |  |
| AB | fiche-mentions-nom | `site.fixe` | admis |  |
| 34 % | fiche-mentions-valeur | `fiche.mentions` | admis |  |
| B | fiche-mentions-nom | `site.fixe` | admis |  |
| 15 % | fiche-mentions-valeur | `fiche.mentions` | admis |  |
| TB | fiche-mentions-nom | `site.fixe` | admis |  |
| 2 % | fiche-mentions-valeur | `fiche.mentions` | admis |  |
| 97 % | fiche-promo-bac | `fiche.bac_general` | admis |  |
| bac général | fiche-promo-bac | `fiche.bac_general` | admis |  |
| 21 % | fiche-promo-boursiers | `C5.boursiers` | admis |  |
| boursiers | fiche-promo-boursiers | `C5.boursiers` | admis |  |
| 68 % | fiche-promo-academie | `C5.academie` | admis |  |
| de l'académie | fiche-promo-academie | `C5.academie` | admis |  |
| COÛT | fiche-cout-titre | `site.fixe` | fiche |  |
| 178 € | fiche-cout-valeur | `fiche.cout` | fiche |  |
| par an, plus | fiche-cout-texte | `site.fixe` | fiche | forme droits + CVEC seulement dans l'atelier |
| 105 € | fiche-cout-valeur | `fiche.cout` | fiche |  |
| de CVEC | fiche-cout-texte | `site.fixe` | fiche | forme droits + CVEC seulement dans l'atelier |
| APRÈS LA LICENCE | fiche-apres-titre | `site.derive` | fiche | « APRÈS LA » + type : seule la licence est dessinée |
| Pas encore de chiffres d'insertion pour cette licence. | fiche-apres-vide | `Q7.insertion` | apres | ligne d'absence ; dépend de Q7 (le chiffre national de la mention existe pour cette licence) |
| Parcoursup 2025, Service-public.fr | fiche-note | `fiche.sources` | fiche |  |
| Sauvegarder | fiche-sauver | `site.fixe` | pied |  |
| Parcoursup | fiche-lien | `fiche.lien` | pied |  |
| (aria) Fermer la fiche | fiche-fermer | `site.fixe` | fiche |  |
| (aria) Voir sur la carte : Toulouse, Haute-Garonne | fiche-vignette-aria | `C5.lieu` | vignette | « Voir sur la carte : <commune>, <département> » |
| (aria) 45 % des candidats ont reçu une proposition | fiche-anneau-aria | `fiche.taux` | acces |  |
| (aria) Taux de proposition : 53 % en 2023, 57 % en 2024, 45 % en 2025 | fiche-tendance-aria | `C5.serie` | acces |  |
| (aria) Mention au bac des admis : sans mention 49 %, assez bien 34 %, bien 15 %, très bien 2 % | fiche-mentions-aria | `fiche.mentions` | admis |  |

### Pos-1-parcours-ordi.dc.html

| Texte de l'atelier | Déclaration | Source | Composant | Règle |
|---|---|---|---|---|
| Mes possibilités | poss-titre | `site.fixe` | tete |  |
| 1RE ANNÉE | poss-annees | `site.fixe` | frise |  |
| 2E ANNÉE | poss-annees | `site.fixe` | frise |  |
| 3E ANNÉE | poss-annees | `site.fixe` | frise |  |
| 4E ANNÉE | poss-annees | `site.fixe` | frise |  |
| 5E ANNÉE | poss-annees | `site.fixe` | frise |  |
| ENSUITE | poss-annees | `site.fixe` | frise |  |
| INFORMATIQUE | poss-domaine | `site.domaine` | frise |  |
| Licence Informatique | poss-nom | `site.possibilites` | frise |  |
| Université Toulouse III, Toulouse | poss-lieu | `site.possibilites` | frise | établissement, commune |
| 294 places · 45 % ont reçu une proposition | poss-chiffres | `site.possibilites` | frise |  |
| Master | poss-suite | `site.suites` | frise |  |
| BUT Informatique | poss-nom | `site.possibilites` | frise |  |
| IUT de Toulouse, Toulouse | poss-lieu | `site.possibilites` | frise | établissement, commune |
| 148 places · 32 % ont reçu une proposition | poss-chiffres | `site.possibilites` | frise |  |
| Master, ou école d'ingénieurs en admission parallèle | poss-suite | `site.suites` | frise |  |
| BUT Informatique | poss-nom | `site.possibilites` | frise |  |
| IUT de Blagnac, Blagnac | poss-lieu | `site.possibilites` | frise | établissement, commune |
| 102 places · 40 % ont reçu une proposition | poss-chiffres | `site.possibilites` | frise |  |
| Master, ou école d'ingénieurs en admission parallèle | poss-suite | `site.suites` | frise |  |
| Diplôme d'ingénieur | poss-nom | `site.possibilites` | frise |  |
| INSA Toulouse, Toulouse | poss-lieu | `site.possibilites` | frise | établissement, commune |
| Pas de chiffres Parcoursup ici | poss-sans-chiffres | `site.fixe` | frise | formation sans taux ni places |
| Emploi, ou doctorat | poss-suite | `site.suites` | frise |  |
| Licence | poss-legende-type | `site.type` | frise |  |
| BUT | poss-legende-type | `site.type` | frise |  |
| École d'ingénieurs | poss-legende-type | `site.type` | frise |  |
| Suites possibles : repères généraux, à vérifier sur la fiche officielle | poss-legende-suites | `site.fixe` | frise |  |
| (aria) Formations sauvegardées, rangées par année d'études | poss-frise-aria | `site.fixe` | frise |  |
| (aria) Retirer Licence Informatique, Université Toulouse III, Toulouse | poss-retirer | `site.derive` | frise | « Retirer <nom>, <établissement>, <commune> » |
| (aria) Retirer BUT Informatique, IUT de Toulouse, Toulouse | poss-retirer | `site.derive` | frise | « Retirer <nom>, <établissement>, <commune> » |
| (aria) Retirer BUT Informatique, IUT de Blagnac, Blagnac | poss-retirer | `site.derive` | frise | « Retirer <nom>, <établissement>, <commune> » |
| (aria) Retirer Diplôme d'ingénieur, INSA Toulouse, Toulouse | poss-retirer | `site.derive` | frise | « Retirer <nom>, <établissement>, <commune> » |

### Pos-1-parcours-tel.dc.html

| Texte de l'atelier | Déclaration | Source | Composant | Règle |
|---|---|---|---|---|
| Mes possibilités | poss-titre | `site.fixe` | tete |  |
| 1re | poss-annees | `site.fixe` | frise |  |
| 2e | poss-annees | `site.fixe` | frise |  |
| 3e | poss-annees | `site.fixe` | frise |  |
| 4e | poss-annees | `site.fixe` | frise |  |
| 5e | poss-annees | `site.fixe` | frise |  |
| Après | poss-annees | `site.fixe` | frise |  |
| INFORMATIQUE | poss-domaine | `site.domaine` | frise |  |
| Licence Informatique | poss-nom | `site.possibilites` | frise |  |
| Université Toulouse III, Toulouse | poss-lieu | `site.possibilites` | frise | établissement, commune |
| 294 places · 45 % ont reçu une proposition | poss-chiffres | `site.possibilites` | frise |  |
| Ensuite : Master | poss-suite | `site.suites` | frise |  |
| BUT Informatique | poss-nom | `site.possibilites` | frise |  |
| IUT de Toulouse, Toulouse | poss-lieu | `site.possibilites` | frise | établissement, commune |
| 148 places · 32 % ont reçu une proposition | poss-chiffres | `site.possibilites` | frise |  |
| Ensuite : Master, ou école d'ingénieurs en admission parallèle | poss-suite | `site.suites` | frise |  |
| BUT Informatique | poss-nom | `site.possibilites` | frise |  |
| IUT de Blagnac, Blagnac | poss-lieu | `site.possibilites` | frise | établissement, commune |
| 102 places · 40 % ont reçu une proposition | poss-chiffres | `site.possibilites` | frise |  |
| Ensuite : Master, ou école d'ingénieurs en admission parallèle | poss-suite | `site.suites` | frise |  |
| Diplôme d'ingénieur | poss-nom | `site.possibilites` | frise |  |
| INSA Toulouse, Toulouse | poss-lieu | `site.possibilites` | frise | établissement, commune |
| Pas de chiffres Parcoursup ici | poss-sans-chiffres | `site.fixe` | frise | formation sans taux ni places |
| Ensuite : Emploi, ou doctorat | poss-suite | `site.suites` | frise |  |
| Suites possibles : repères généraux, à vérifier sur la fiche officielle | poss-legende-suites | `site.fixe` | frise |  |
| (aria) Menu | poss-menu | `site.fixe` | ligne |  |
| (aria) 3 ans, puis Master | poss-piste | `site.derive` | ligne | durée (site.duree) + suites (site.suites) |
| (aria) Retirer Licence Informatique, Université Toulouse III, Toulouse | poss-retirer | `site.derive` | frise | « Retirer <nom>, <établissement>, <commune> » |
| (aria) 3 ans, puis Master, ou école d'ingénieurs en admission parallèle | poss-piste | `site.derive` | ligne | durée (site.duree) + suites (site.suites) |
| (aria) Retirer BUT Informatique, IUT de Toulouse, Toulouse | poss-retirer | `site.derive` | frise | « Retirer <nom>, <établissement>, <commune> » |
| (aria) 3 ans, puis Master, ou école d'ingénieurs en admission parallèle | poss-piste | `site.derive` | ligne | durée (site.duree) + suites (site.suites) |
| (aria) Retirer BUT Informatique, IUT de Blagnac, Blagnac | poss-retirer | `site.derive` | frise | « Retirer <nom>, <établissement>, <commune> » |
| (aria) 5 ans, puis Emploi, ou doctorat | poss-piste | `site.derive` | ligne | durée (site.duree) + suites (site.suites) |
| (aria) Retirer Diplôme d'ingénieur, INSA Toulouse, Toulouse | poss-retirer | `site.derive` | frise | « Retirer <nom>, <établissement>, <commune> » |

### Pos-2-vide-ordi.dc.html

| Texte de l'atelier | Déclaration | Source | Composant | Règle |
|---|---|---|---|---|
| Mes possibilités | poss-titre | `site.fixe` | tete |  |
| BUT Informatique | vide-carrousel-nom | `site.carrousel` | vide |  |
| IUT de Toulouse, Toulouse | vide-carrousel-lieu | `site.carrousel` | vide |  |
| Licence Mathématiques, PPPE | vide-carrousel-nom | `site.carrousel` | vide |  |
| Université d'Angers, Angers | vide-carrousel-lieu | `site.carrousel` | vide |  |
| Formation en soins infirmiers | vide-carrousel-nom | `site.carrousel` | vide |  |
| IFSI du CHU de Toulouse, Toulouse | vide-carrousel-lieu | `site.carrousel` | vide |  |
| Licence Informatique | vide-carrousel-nom | `site.carrousel` | vide |  |
| Université Toulouse III, Toulouse | vide-carrousel-lieu | `site.carrousel` | vide |  |
| Rien de sauvegardé pour l'instant | vide-titre | `site.fixe` | vide |  |
| Quand Claire vous propose des formations, touchez le signet d'une carte pour la sauvegarder ici. | vide-texte | `site.fixe` | vide |  |
| Poser une question à Claire | vide-bouton | `site.fixe` | vide |  |

### Pos-2-vide-tel.dc.html

| Texte de l'atelier | Déclaration | Source | Composant | Règle |
|---|---|---|---|---|
| Mes possibilités | poss-titre | `site.fixe` | tete |  |
| BUT Informatique | vide-carrousel-nom | `site.carrousel` | vide |  |
| IUT de Toulouse, Toulouse | vide-carrousel-lieu | `site.carrousel` | vide |  |
| Licence Mathématiques, PPPE | vide-carrousel-nom | `site.carrousel` | vide |  |
| Université d'Angers, Angers | vide-carrousel-lieu | `site.carrousel` | vide |  |
| Formation en soins infirmiers | vide-carrousel-nom | `site.carrousel` | vide |  |
| IFSI du CHU de Toulouse, Toulouse | vide-carrousel-lieu | `site.carrousel` | vide |  |
| Licence Informatique | vide-carrousel-nom | `site.carrousel` | vide |  |
| Université Toulouse III, Toulouse | vide-carrousel-lieu | `site.carrousel` | vide |  |
| Rien de sauvegardé pour l'instant | vide-titre | `site.fixe` | vide |  |
| Quand Claire vous propose des formations, touchez le signet d'une carte pour la sauvegarder ici. | vide-texte | `site.fixe` | vide |  |
| Poser une question à Claire | vide-bouton | `site.fixe` | vide |  |
| (aria) Menu | poss-menu | `site.fixe` | ligne |  |

### Pos-3-une-ordi.dc.html

| Texte de l'atelier | Déclaration | Source | Composant | Règle |
|---|---|---|---|---|
| Mes possibilités | poss-titre | `site.fixe` | tete |  |
| 1RE ANNÉE | poss-annees | `site.fixe` | frise |  |
| 2E ANNÉE | poss-annees | `site.fixe` | frise |  |
| 3E ANNÉE | poss-annees | `site.fixe` | frise |  |
| 4E ANNÉE | poss-annees | `site.fixe` | frise |  |
| 5E ANNÉE | poss-annees | `site.fixe` | frise |  |
| ENSUITE | poss-annees | `site.fixe` | frise |  |
| INFORMATIQUE | poss-domaine | `site.domaine` | frise |  |
| Licence Informatique | poss-nom | `site.possibilites` | frise |  |
| Université Toulouse III, Toulouse | poss-lieu | `site.possibilites` | frise | établissement, commune |
| 294 places · 45 % ont reçu une proposition | poss-chiffres | `site.possibilites` | frise |  |
| Master | poss-suite | `site.suites` | frise |  |
| Licence | poss-legende-type | `site.type` | frise |  |
| BUT | poss-legende-type | `site.type` | frise |  |
| École d'ingénieurs | poss-legende-type | `site.type` | frise |  |
| Suites possibles : repères généraux, à vérifier sur la fiche officielle | poss-legende-suites | `site.fixe` | frise |  |
| Pour voir d'autres voies, demandez à Claire, par exemple : « Quelles autres formations en informatique près de Toulouse ? » | une-astuce | `site.derive` | astuce | domaine en minuscules et commune de la formation sauvegardée |
| Demander à Claire | une-bouton | `site.fixe` | vide |  |
| (aria) Formations sauvegardées, rangées par année d'études | poss-frise-aria | `site.fixe` | frise |  |
| (aria) Retirer Licence Informatique, Université Toulouse III, Toulouse | poss-retirer | `site.derive` | frise | « Retirer <nom>, <établissement>, <commune> » |

### Pos-3-une-tel.dc.html

| Texte de l'atelier | Déclaration | Source | Composant | Règle |
|---|---|---|---|---|
| Mes possibilités | poss-titre | `site.fixe` | tete |  |
| 1re | poss-annees | `site.fixe` | frise |  |
| 2e | poss-annees | `site.fixe` | frise |  |
| 3e | poss-annees | `site.fixe` | frise |  |
| 4e | poss-annees | `site.fixe` | frise |  |
| 5e | poss-annees | `site.fixe` | frise |  |
| Après | poss-annees | `site.fixe` | frise |  |
| INFORMATIQUE | poss-domaine | `site.domaine` | frise |  |
| Licence Informatique | poss-nom | `site.possibilites` | frise |  |
| Université Toulouse III, Toulouse | poss-lieu | `site.possibilites` | frise | établissement, commune |
| 294 places · 45 % ont reçu une proposition | poss-chiffres | `site.possibilites` | frise |  |
| Ensuite : Master | poss-suite | `site.suites` | frise |  |
| Suites possibles : repères généraux, à vérifier sur la fiche officielle | poss-legende-suites | `site.fixe` | frise |  |
| Pour voir d'autres voies, demandez à Claire, par exemple : « Quelles autres formations en informatique près de Toulouse ? » | une-astuce | `site.derive` | astuce | domaine en minuscules et commune de la formation sauvegardée |
| Demander à Claire | une-bouton | `site.fixe` | vide |  |
| (aria) Menu | poss-menu | `site.fixe` | ligne |  |
| (aria) 3 ans, puis Master | poss-piste | `site.derive` | ligne | durée (site.duree) + suites (site.suites) |
| (aria) Retirer Licence Informatique, Université Toulouse III, Toulouse | poss-retirer | `site.derive` | frise | « Retirer <nom>, <établissement>, <commune> » |

## Composants

| Composant | Description | Classes |
|---|---|---|
| fiche | Fiche formation (remplace S src/components/panneau/PanneauFiche.tsx) : panneau de droite sur ordinateur (barre latérale repliée), feuille du bas haute sur téléphone | .fiche .fiche-tete .sur .ico .fiche-corps2 .f-section .note-chiffres |
| entete | En-tête de fiche : nom, établissement, étiquettes (durée, statut, « Non sélective » avec définition au toucher), vignette | .f-entete .lieu-f .etiqs .etiq .info |
| vignette | Vignette carte de France (SVG de l'atelier, repère projeté), lien vers la carte zoomée | .f-carte |
| acces | Bloc Admission : anneau du taux, places et candidats, tendance sur 3 sessions | .f-acces .anneau .tendance .tendance-lib .der |
| admis | Bloc Qui est admis : barre des mentions, légende, 3 chiffres de promo | .barre-empilee .legende .f-promo .fait |
| cout | Bloc Coût en une ligne |  |
| apres | Bloc Après la formation (insertion, ou une ligne si absente) | .f-vide |
| pied | Pied de fiche : Sauvegarder, lien officiel | .fiche-pied .btn-f .plein .ligne |
| frise | Frise par années (remplace S src/components/possibilites/FriseOrdi.tsx), barres par type, suites en pointillés, croix | .poss .frise-p .frise-fond .frise-an .frise-dom .barre .licence .but .ecole .barre-x .suite-p .legende-p |
| ligne | Ligne téléphone (remplace S FriseTelephone.tsx) : une formation par ligne, piste alignée sur la règle | .lecture .regle .ligne-p .lieu-p .piste .pointille .suite-tel |
| vide | Page vide (remplace S FriseVide.tsx) : carrousel CSS décoratif (aria-hidden), repli prefers-reduced-motion, bouton vers Claire | .vide-p .carrousel .mini-carte .garder .btn-claire |
| astuce | Invitation à demander à Claire (une seule formation) | .astuce |
| tete | Titre de page | .poss-tete |

## Manques

| Manque | Description | Sources | Textes touchés |
|---|---|---|---|
| `M-fiche-tendance` | moteur : aucune série de sessions rendue pour l'anneau et sa tendance | `C5.serie` | 14 |
| `M-fiche-carte` | moteur : coordonnées jamais rendues par l'API | `C5.lieu` | 4 |
| `M-fiche-promo` | moteur : boursiers et part de l'académie absents de /v2/fiches (la base les a) | `C5.boursiers`, `C5.academie` | 8 |
| `M-fiche-insertion` | moteur : insertion exclue de /v2/fiches par conception ; décision de Matteo (Q7) | `Q7.insertion` | 2 |
| `M-selectivite` | moteur : sélectivité dans la base (formation.selectivite), ni dans /v2/fiches ni dans la trame formations | `C5.selectivite` | 2 |
| `M-prepa-integree` | moteur : aucun champ « prépa intégrée » ; règle sur la filière à valider | `C5.prepa` | 0 |
| `S-noms-courts-sources` | site : noms courts des sources pour la note sous la fiche (« Parcoursup 2025, Service-public.fr ») | `fiche.sources` | 2 |
| `S-couleurs-types` | site : l'atelier colore 3 types ; BTS, CPGE, PASS, LAS, IFSI, santé, master, CUPGE sans couleur | `site.type` | 6 |
| `S-fond-de-carte` | site : fond de carte réel de la vue zoomée, non dessinée dans l'atelier ; choix de Matteo | `site.vignette` | 0 |
