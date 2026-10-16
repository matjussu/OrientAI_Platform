# C5 : fiche formation visuelle (écran 2.4) et compléments des cartes (écran 2.3, Q16)

Ordre 2026-10-15-2322 (Jarvis), phase A du lot 2, 15/10/2026. **Proposé**, codé d'aucun côté. Amendé le 16/10/2026
par C5-bis (insertion de l'établissement, Q7 B, décision de Matteo 12803), section 2 bis.

Écrans : 2.4 Fiche formation, ordinateur et téléphone (`Conv-5-fiche-ordi`, `Conv-5-fiche-tel`) ; 2.3 Cartes de
formation (`Conv-3-formations-*`) pour les trois faits que Q16 reporte ici (Matteo 12739) : coût annuel, « Non
sélective », « Prépa intégrée ». Carte complète des textes et de leurs sources : `../lot2/CARTE-lot2.md`.

## 1. Règles

Celles des contrats C1 à C4 (`README.md`), plus :

1. **Ajouts seulement**, dans `src/api/fiches.py` et `src/api/forme.py` du moteur. Aucun champ existant de la route ni
   de la trame `formations` ne change, `src/v2` n'est pas touché (donc `src_v2_sha` et les empreintes épinglées de
   `/health` ne bougent pas : `src_v2_sha` ne couvre que `src/v2` à plat, mémoire `reference_orientia_src_v2_sha_perimetre`).
2. **Une clé absente vaut « on ne sait pas »**, jamais zéro ni chaîne vide. Le site fait disparaître le bloc, sans
   texte de remplacement inventé (atelier : « chaque bloc doit savoir disparaître proprement »).
3. **L'insertion entre dans C5 au niveau de l'établissement seulement** (C5-bis, Q7 B, Matteo 12803, qui lève 11140
   pour la fiche). Le chiffre national de la mention n'est **jamais** rendu : la garantie G-C5-2 « jamais le national »
   remplace G-P5 (section 6).
4. **Les valeurs se lisent dans la base de prod**, avec la règle d'exposition de la route (`montre_au_modele`, table
   `champ`) et sa règle de session (la plus récente, à égalité la fiche publique).

## 2. Ajouts à `GET /v2/fiches` (chaque fiche)

| Clé | Forme | Lue dans | Absente quand | Couverture (base de prod 8f1827b322de) |
|---|---|---|---|---|
| `selectivite` | `"selective"` ou `"non_selective"` | `formation.selectivite` (« formation sélective », « formation non sélective ») | valeur nulle | Parcoursup et apprentissage 100 %, MonMaster 0 % ; « non sélective » : 1 002 Parcoursup, 2 apprentissage |
| `prepa_integree` | `true` | **aucun champ dans la base** : règle proposée `formation.filiere = « Formation d'ingénieur Bac + 5 »` | règle fausse | 11 formations, 0 dans les trames réelles ; l'intitulé seul (« CPI », « prépa intégrée ») en donne 3 |
| `lieu` | `{commune, code_departement, departement, lat, lon, precision}` | `lieu` rang 1 ; `departement` = nom le plus fréquent de la base pour ce code | `lat` nulle (`departement` seul absent si le code n'a aucun nom : « 98 ») | Parcoursup et apprentissage 100 %, MonMaster 96 % ; précision « formation » : Parcoursup 100 %, apprentissage 98 %, MonMaster 0 % (centre de la commune) |
| `rubriques.taux_acces_serie` | liste de chiffres `taux_acces`, une par session visible, sessions croissantes | `valeur_lue`, champ `taux_acces` | moins de 2 sessions | 3 sessions : Parcoursup 91 % (trames : 96 %) ; apprentissage et MonMaster 0 % |
| `rubriques.boursiers` | un chiffre, `part_boursiers` | `valeur_lue`, session la plus récente | aucune session visible | Parcoursup 100 %, autres 0 % |
| `rubriques.academie` | un chiffre, `part_meme_academie` | idem | idem | Parcoursup 100 %, autres 0 % |

Chiffre : forme des chiffres existants de la route (`champ`, `libelle`, `session`, `valeur`, `unite`, `source`). Les
vecteurs en gardent `champ`, `libelle`, `session`, `valeur`, `unite` et l'identifiant de la source.

Cohérence mesurée sur la base entière (15/10) : aucune session du taux n'a deux sources ; la rubrique `taux_acces`
existante est toujours la session la plus récente de la série ; boursiers et académie sont toujours de la même session
que le taux. La dernière valeur de la série est donc le chiffre de l'anneau, par construction.

Défauts de la base relevés au passage, rendus tels quels par C5 (le contrat ne corrige pas les données) :
- 5 lieux à plus de 20 km du centre de leur commune, dont `psup:42672` (orthoptie, Université Paris Cité, commune
  Paris) placé à Mayotte (-12,87 ; 45,21) : à vérifier dans la source, liste dans `../lot2/mesures/couverture_fiche.json` ;
- 6 départements à deux graphies (« Deux-Sèvres » et « Deux-sèvres », …) : la règle du nom le plus fréquent les ramène
  à une seule.

## 2 bis. C5-bis : insertion de l'établissement (Q7 B)

Clé `insertion` de chaque fiche, absente quand la formation n'a aucune ligne, ou aucun des chiffres ci-dessous.

| Champ | Lu dans | Note |
|---|---|---|
| `dispositif`, `promotion`, `regime`, `etablissement`, `diplome`, `source_id` | `insertion_lue`, **rang 1** (promotion la plus récente) | `etablissement` et `diplome` sont ceux de la source (InserSup : « Université Toulouse - Jean Jaurès », « INFORMATIQUE » pour le BUT de Blagnac), pas ceux de la formation |
| `chiffres` | même ligne, non nuls seulement | InserSup : `taux_emploi_salarie_fr_12m` (%), `effectif_poursuivants`, `effectif_sortants` (diplômés) ; InserJeunes : `taux_emploi_12m`, `taux_poursuite_etudes` (%) |

- Une seule ligne, une seule promotion : jamais un chiffre de 2022 sous une étiquette 2024 (454 formations ont deux
  lignes, deux promotions). Le générateur refuse si le rang 1 n'est pas la promotion la plus récente.
- **Jamais le national** : toutes les lignes de `insertion_lue` sont au niveau `diplome_etablissement` (mesure du 16/10 :
  1 427 lignes, 0 autre granularité) ; le national vit dans `valeur_lue`, champs `insertion_nationale_*`, que C5 n'ouvre
  pas. Le générateur refuse une autre granularité.
- Exposition : règle `montre_au_modele` du champ `insertion` (table `champ`).
- Couverture : Parcoursup 478 formations, apprentissage 42, MonMaster 453 (vue entière, rang 1 compris).
- Recoupements : Blagnac (psup:4197) contre le prototype, « 33.33 % » pour « 1 sur 3 en emploi 12 mois après », 41
  poursuivants, 21 sortants ; Toulouse III (psup:4188) : aucune ligne, comme la ligne d'absence de l'atelier 2.4.
- Affichage (lot du site) : en mots comme le prototype ; la forme exacte des phrases est une question d'écran, posée à
  Matteo avec les planches.

## 3. Ajouts à la trame `formations` (chaque formation d'un bloc) : Q16

| Clé | Forme | Règle |
|---|---|---|
| `selectivite` | comme la route | idem |
| `prepa_integree` | comme la route | idem |
| `cout` | liste de chiffres, **identique** à `rubriques.cout` de la route pour cette formation | même fonction ; la carte affiche `cout.droits_inscription_eur`, sinon `cout.scolarite_annuel_eur`, suivi de « par an » |

Aujourd'hui : 0 coût, 0 sélectivité, 0 prépa intégrée sur les 419 cartes des trames réelles (`trames_v2f_72.jsonl`,
mesure de 1b, BACKLOG).

## 4. Affichage côté site

Ce que l'atelier dessine se reproduit à l'identique ; un état qu'il ne dessine pas fait **disparaître** le bloc (règle
1.2). Les états non dessinés où la disparition perd une information utile sont dans les questions de
`../lot2/README.md`, section 6 : rien n'y est tranché par le code avant la réponse.

| Bloc de 2.4 | Affiché quand | Sinon |
|---|---|---|
| Étiquette « Non sélective » (définition au toucher) | `selectivite = non_selective` | absente |
| Étiquette « Prépa intégrée » (classe `etiq`, comme 2.3) | `prepa_integree` | absente |
| Vignette | `lieu` en métropole (boîte 41,2 à 51,2 N, -5,3 à 9,7 E) | absente (167 formations d'outre-mer, question 6.4) |
| Repère de la vignette | projection `proj()` du prototype : x = (lon + 5,2) cos(46,5°) 14,2 ; y = (51,3 - lat) 14,2, au dixième ; redonne exactement le repère de l'atelier pour psup:4188 (65,2 ; 109,9) | - |
| Texte et étiquette de la vignette | « Commune (code) », « Voir sur la carte : Commune, Département » | sans « , Département » si le nom manque |
| Tendance | 3 sessions consécutives se terminant à la session du taux | absente (la série reste dans la trame) |
| Promo : boursiers, académie | chacun présent | ce fait seul disparaît ; la rangée disparaît si aucun des trois n'est là |
| Ligne de coût sur la carte 2.3 | `cout.droits_inscription_eur` ou `cout.scolarite_annuel_eur` | pas de troisième fait (forme du lot 1) |

Vecteur de repli (`C5-R1`) : moteur sans C5 (prod v2l). La fiche s'affiche sans aucun bloc de C5 et les cartes sans
coût, exactement comme au lot 1.

## 5. Vecteurs et empreintes

`vecteurs/C5-fiche.json`, produit par
`~/projets/OrientIA/.venv/bin/python -B -I scripts/refonte-clairiere/vecteurs_c5.py --depot ~/projets/OrientIA --ref fb5bf25d --base <base de prod>`
(prod depuis M2 ; `fiches.py`, `forme.py` et `base_c` identiques à 094f628f, `git diff` vide),
jamais édité à la main ; `--verifier` échoue s'il est périmé. Empreinte : `vecteurs/empreintes-C5.json` (fichier à part
de `empreintes.json`, que la branche 1b modifie : aucun fichier partagé n'est touché par la phase A). La copie côté
moteur et son épinglage arrivent avec la PR du moteur, et `cmp` des deux copies est joué avant chaque PR qui touche C5.

| Vecteur | Formation (choisie par règle dans la base) | Ce qu'il fixe |
|---|---|---|
| C5-V1 | psup:4188, Licence Informatique, Toulouse III | tous les ajouts ; textes de l'atelier 2.4 recoupés contre la base |
| C5-V2 | psup:4197, BUT Informatique, Blagnac | sélective, coût de la carte 2.3 recoupé |
| C5-V3 | premier `Formation d'ingénieur Bac + 5` | « Prépa intégrée » |
| C5-V4 | première formation en apprentissage avec lieu | ni série, ni promo |
| C5-V5 | premier master à une session, lieu au centre de la commune | ni statut, ni sélectivité ; nom du département retrouvé |
| C5-V6 | première formation Parcoursup à 2 sessions | série rendue, tendance absente |
| C5-V7 | première formation à mention TBF non nulle | proposition TB = TB + TBF (question 6.6) |
| C5-V8 | psup:42672 | lieu hors métropole pour une commune de métropole : vignette absente |
| C5-V2 (C5-bis) | psup:4197 | insertion InserSup de l'établissement, recoupée contre le prototype |
| C5-V9 | premier InserJeunes avec taux d'emploi ({V['C5-V9']['entree']['id']}) | insertion sans effectifs (taux d'emploi et de poursuite) |
| C5-V10 | premier Parcoursup à deux promotions ({V['C5-V10']['entree']['id']}) | seule la plus récente est rendue |
| C5-R1 | (aucune) | repli sans C5 |

Le générateur refuse d'écrire si l'atelier contredit la base (tendance, boursiers, académie, étiquette « Non sélective »,
texte et étiquette de la vignette en 2.4 ; coût et étiquettes des cartes de Toulouse III et de Blagnac en 2.3), si
`proj()` ne redonne pas le repère de l'atelier, ou si un exemple est introuvable.

### Témoins du générateur (15/10, copie jetable)

| Levier | Attendu | Mesuré |
|---|---|---|
| aucun (`--verifier` sur la sortie) | exit 0 | exit 0 |
| tendance de l'atelier 53 % -> 54 % | refus | refus (tendance contre la base), exit 1 |
| `proj()` du prototype, 14,2 -> 14,3 sur y | refus | repère (65,2 ; 110,7) contre (65,2 ; 109,9), exit 1 |
| coût de la carte de Blagnac 178 € -> 179 € | refus | refus (coût contre la base), exit 1 |
| étiquette « Non sélective » remplacée en 2.4 | refus | refus, exit 1 |
| base 9b47dad5f5e5 au lieu de la prod | périmé | C5-fiche.json et empreintes-C5.json périmés, exit 1 |

Témoins de C5-bis (16/10, `VECTEURS_C5_SABOTAGE`, toujours avec `--verifier` : rien n'est écrit, sortie inchangée
au sha256) :

| Levier | Attendu | Mesuré |
|---|---|---|
| aucun | exit 0 | « C5 : à jour », exit 0 |
| `granularite_nationale` (psup:4197 lu comme ligne nationale) | refus | « granularité national (jamais le national) », exit 1 |
| `rang_ancien` (rangs inversés) | refus | « le rang 1 n'est pas la promotion la plus récente », exit 1 |
| `insertion_4188` (une insertion prêtée à Toulouse III) | refus | « l'atelier dit l'absence (True) et la base a l'insertion », exit 1 |
| `prototype_faux` (« 1 sur 2 ») | refus | « prototype « 1 sur 2 » contre la base 33.33 % », exit 1 |

Écart de `proj()` aux sommets extrêmes du contour (publié, non contrôlé, le contour étant simplifié) : Lauterbourg 0,2 px,
Bray-Dunes 1,5, Cerbère 0,3, Ersa 0,2, Plouarzel 6,3.

## 6. Garanties à livrer avec la PR du moteur (chacune avec son levier)

| Garantie | Levier (`ORIENTIA_SABOTAGE_PROD`, jamais en prod) | Test |
|---|---|---|
| G-C5-1 champs existants inchangés | `fiches_c5_modifie_existant` (à créer) | sortie de la route sur les 3 945 formations, clés de C5 retirées, identique à celle de 094f628f ; trames `formations` des vecteurs SSE existants identiques hors ajouts |
| G-C5-2 jamais le national (remplace G-P5) | `fiches_insertion_nationale` (à créer : la route ajoute le chiffre national de la mention) | aucune clé ni valeur d'un champ `insertion_nationale_*` dans la sortie de la route sur les 3 945 formations ; `insertion` égale à C5-V2, V5, V9, V10 |
| G-C5-3 valeurs des vecteurs | `fiche_chiffre_invente` (existe, étendu aux nouveaux chiffres) | `entree -> trame` sur C5-V1 à C5-V8 |
| G-C5-4 `src/v2` intact | aucun : structurelle | `git diff --quiet <base> -- src/v2` et `src_v2_sha` inchangé, vérifiés à part |

Déploiement : sur go de Matteo seulement ; aucune base ni variable à changer (les données sont déjà dans 8f1827b322de).
