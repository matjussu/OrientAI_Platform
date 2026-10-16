# Noms et lieux lisibles partout (voie b, étendue le 16/10)

Décision Jarvis du 16/10 sur la règle 11169 de Matteo : une seule règle pour afficher le nom d'une formation et son lieu,
dans les cartes de la conversation, la fiche 2.4 et Mes possibilités. Affichage seul : l'id, la route et les données
stockées (instantané de Mes possibilités) restent brutes.

## Ce que la PR pose

- `src/lib/panneau/noms.ts` : `nomLisible` rendu idempotent (un nom déjà lisible passe inchangé), `etablissementLisible`
  (sigles à points de la base : « I.U.T. » devient « IUT »), `lieuLisible` (la ville n'est pas répétée quand elle est déjà
  dans le nom de l'établissement, sans tenir compte des accents ni de la casse).
- Branchée dans `Cartes.tsx` (nom, lieu, nom accessible du signet), `Fiche.tsx` (titre et établissement),
  `possibilites.ts` (nom, lieu, libellé de la croix) et le carrousel de la page vide (`MesPossibilites.tsx`).

## Mesures (16/10, 313 formations réelles des trames `trames_v2f_72.jsonl`)

| Motif | Formations |
|---|---|
| intitulé à tiret réécrit | 280 |
| établissement à sigle à points | 33 |
| ville répétée retirée | 133 |
| nom inchangé | 2 |

Aucun nom ni lieu vide, règle idempotente (`noms-affichage.test.ts`). Tableau complet régénérable :
`NOMS_MESURE=<fichier.json> vitest run src/lib/panneau/noms-affichage.test.ts`.

Mots que la règle écrit sans qu'ils soient dans l'intitulé, la spécialité ou le libellé de type : « Prépa » (40 CPGE),
« diplôme d'État » (10, développé de « D.E »), « en apprentissage » (1, tiré du champ `apprentissage`). « option » de
« PASS, option Droit » est dans la spécialité de la base (« option Droit », 31 PASS sur 31).

### 20 exemples (tirage de graine 20261016)

| id | avant (nom ; lieu) | après (nom ; lieu) |
|---|---|---|
| psup:6148 | BTS - Production - Cybersécurité, Informatique et réseaux, ELectronique - Option B : Electronique et réseaux ; lycée Georges BRIERE, Reims | BTS Cybersécurité, Informatique et réseaux, Electronique, Option B : Electronique et réseaux ; lycée Georges BRIERE, Reims |
| psup:27884 | Licence - Parcours d'Accès Spécifique Santé (PASS) ; Universite Jean Monnet, Saint-Etienne, Saint-Étienne | PASS, option Droit ; Universite Jean Monnet, Saint-Etienne |
| psup:26393 | Certificat de capacité d'Orthophoniste ; FACULTE DE SANTE UNIVERSITE TOULOUSE 3, Toulouse | Orthophoniste (certificat de capacité) ; FACULTE DE SANTE UNIVERSITE TOULOUSE 3 |
| psup:26631 | Licence - Parcours d'Accès Spécifique Santé (PASS) ; Université Clermont Auvergne, Clermont-Ferrand | PASS, option Mathématiques ; Université Clermont Auvergne, Clermont-Ferrand |
| psup:32225 | Licence - Portail MPC - Mathématiques, Physique, Chimie ; Université Angers, Angers | LAS MPC, Mathématiques, Physique, Chimie ; Université Angers |
| psup:19305 | Licence - Portail Portail Mathématiques et applications ; Université de Rennes (EPE), Rennes | Licence Portail Portail Mathématiques et applications ; Université de Rennes (EPE) |
| psup:3318 | BTS - Services - Services informatiques aux organisations ; Lycée Francois Rabelais, Saint-Brieuc | BTS Services informatiques aux organisations ; Lycée Francois Rabelais, Saint-Brieuc |
| psup:29014 | Licence - Portail Sciences et Techniques des Activités Physiques et Sportives ; Université de Rennes 2, Rennes | LAS Sciences et Techniques des Activités Physiques et Sportives ; Université de Rennes 2 |
| psup:32219 | Licence - Parcours d'Accès Spécifique Santé (PASS) ; Université de Tours, Tours | PASS, option Sciences et Techniques des Activités Physiques et Sportives ; Université de Tours |
| psup:7192 | BUT - Informatique ; I.U.T. de Valenciennes - Site de Maubeuge, Maubeuge | BUT Informatique ; IUT de Valenciennes - Site de Maubeuge |
| psup:4957 | CPGE - PTSI ; Lycée Ferdinand Buisson, Voiron | Prépa PTSI (physique, technologie et sciences de l'ingénieur) ; Lycée Ferdinand Buisson, Voiron |
| psup:10686 | BUT - Informatique ; I.U.T du Limousin - site de Limoges, Limoges | BUT Informatique ; IUT du Limousin - site de Limoges |
| psup:31928 | Licence - Portail Physique, Chimie, Mécanique, Mathématiques (PCMM) ; Université Grenoble Alpes, Saint-Martin-d'Hères | Licence Portail Physique, Chimie, Mécanique, Mathématiques (PCMM) ; Université Grenoble Alpes, Saint-Martin-d'Hères |
| psup:30760 | Licence - Parcours d'Accès Spécifique Santé (PASS) ; Université Grenoble Alpes, Saint-Martin-d'Hères | PASS, option Droit ; Université Grenoble Alpes, Saint-Martin-d'Hères |
| psup:30000 | BTS - Production - Cybersécurité, Informatique et réseaux, ELectronique - Option A : Informatique et réseaux ; Lycée professionnel Lavoisier, Méru | BTS Cybersécurité, Informatique et réseaux, Electronique, Option A : Informatique et réseaux ; Lycée professionnel Lavoisier, Méru |
| psup:31687 | Licence - Portail Mathématiques - MI - Mathématiques, Informatique ; Université Angers, Angers | Licence Portail Mathématiques, MI, Mathématiques, Informatique ; Université Angers |
| psup:48170 | Licence - Mathématiques - Parcours Intelligence Artificielle et Sciences des Données ; ICES - Institut Catholique de Vendée, La Roche-sur-Yon | Licence Mathématiques, Parcours Intelligence Artificielle et Sciences des Données ; ICES - Institut Catholique de Vendée, La Roche-sur-Yon |
| psup:32007 | Licence - Portail Mathématiques et informatique appliquées aux sciences humaines et sociales - Mathématiques et informatique appliquées aux sciences humaines et sociales (MIASHS) ; Université Grenoble Alpes, Saint-Martin-d'Hères | LAS Mathématiques et informatique appliquées aux sciences humaines et sociales, Mathématiques et informatique appliquées aux sciences humaines et sociales (MIASHS) ; Université Grenoble Alpes, Saint-Martin-d'Hères |
| psup:27640 | Licence - Portail Chimie / Informatique / Mathématiques / Physique / Sciences pour l'Ingénieur (Electronique ou Mécanique) ; Université Bourgogne Europe (ex université de Bourgogne), Dijon | LAS Chimie / Informatique / Mathématiques / Physique / Sciences pour l'Ingénieur (Electronique ou Mécanique) ; Université Bourgogne Europe (ex université de Bourgogne), Dijon |
| psup:10239 | BTS - Production - Cybersécurité, Informatique et réseaux, ELectronique - Option A : Informatique et réseaux ; Lycée La Providence, Amiens | BTS Cybersécurité, Informatique et réseaux, Electronique, Option A : Informatique et réseaux ; Lycée La Providence, Amiens |

## Écarts avec l'atelier (référence dérivée déclarée)

L'atelier répète la ville (« Université Toulouse III, Toulouse ») parce que ses textes sont écrits à la main ; la règle
s'applique aussi à lui (décision Jarvis 16/10, voie A). 34 lieux visibles sur 12 écrans, relevés par script et passés
dans la règle : 2.3 et 4.1 (`ecarts-acceptes-lot1.json`), 2.4, 5.1, 5.2, 5.3 (`ecarts-acceptes-lot2.json`), en
`remplacer_texte`. Sur 5.2, trois mini-cartes du carrousel sont invisibles en mouvement réduit : les remplacer ne
change aucun pixel, elles sont listées dans `lieux_invisibles` et non dans la dérivation. 2.4 au téléphone n'est pas
encore comparé (fiche du téléphone à venir). Le test exige que chaque lieu changé soit déclaré avec le texte de la règle
(levier `NOMS_ECARTS_SABOTAGE=1` : rouge). Les noms de l'atelier passent tous inchangés.

Planches dans `planches/` (atelier d'origine, référence dérivée, site, écarts).

| Étape | Résultat |
|---|---|
| Conformité | atelier 70 sur 70, site 70 sur 70, 0 pixel |
| Témoins de dérivation | 29 écrans dérivés ; chaque remplacement retiré fait rougir (705 à 996 pixels) ; empreintes des artboards d'origine inchangées |
| Comportement | possibilités 45, réglages 41, avis 20, conversation-suite 10, conversation-a11y 20, conversation-mouvement 20, pannes 97, coquille 32, accueil 24, rendez-vous 32 : verts |
| Gate statique | tsc 0, eslint 0 erreur, vitest 324 sur 324 |

## Mot et segment répétés (PR suivante, accord Jarvis 16/10)

Deux règles ajoutées à `noms.ts`, mesurées sur les 3 945 formations de `noms_base.json` :

- un mot écrit deux fois de suite par la base n'est écrit qu'une fois (« Portail Portail », « option option ») ;
- un morceau de l'intitulé (entre tirets) qui redit un morceau précédent, accents, casse et parenthèse finale mis à part,
  n'est écrit qu'une fois et garde sa parenthèse (« Droit - Droit - Grenoble », MIASHS, STAPS). « Portail » n'est ignoré
  que sur le morceau écrit en premier : « Informatique - Parcours Licence - Portail Informatique » garde son portail. Pour
  les masters, un morceau du parcours qui redit la mention est retiré de la même façon. Les virgules ne coupent pas, elles
  sont internes à des libellés (« Physique, chimie »).

36 lignes et 37 formations changent sur 3 945, aucune ne perd un mot de son intitulé (test « aucun mot
de l'intitulé ne se perd »), règle idempotente. Dans les trames, 3 cartes changent (psup:19305, psup:32005, psup:32007) ; les écrans de
l'atelier ne bougent pas (70 sur 70 des deux côtés). Le test « aucun mot écrit deux fois de suite, aucun morceau redit »
échoue rejoué sur la règle d'avant (copie extraite du commit, hors de l'arbre).

| Type | Avant | Après |
|---|---|---|
| las | LAS Chimie, Chimie | LAS Chimie |
| las | LAS Droit, Droit (Faculté de Droit et Science Politique) | LAS Droit (Faculté de Droit et Science Politique) |
| las | LAS Droit, Droit, Grenoble | LAS Droit, Grenoble |
| las | LAS Droit, Droit, Martinique | LAS Droit, Martinique |
| las | LAS Droit, Droit, Valence | LAS Droit, Valence |
| las | LAS Economie, Economie (Faculté d'Economie) | LAS Economie (Faculté d'Economie) |
| las | LAS Economie et gestion, Economie et Gestion, Grenoble | LAS Economie et gestion, Grenoble |
| las | LAS Economie et gestion, Economie et Gestion, Valence | LAS Economie et gestion, Valence |
| las | LAS Histoire, Histoire, Grenoble | LAS Histoire, Grenoble |
| las | LAS Histoire de l'art et archéologie, Histoire de l'art et archéologie, Grenoble | LAS Histoire de l'art et archéologie, Grenoble |
| las | LAS Information et communication, Information et communication, Martinique | LAS Information et communication, Martinique |
| las | LAS Mathématiques et informatique appliquées aux sciences humaines et sociales, Mathématiques et informatique appliquées aux sciences humaines et sociales (MIASHS) | LAS Mathématiques et informatique appliquées aux sciences humaines et sociales (MIASHS) |
| las | LAS Musicologie, Musicologie, Grenoble | LAS Musicologie, Grenoble |
| las | LAS Physique, Physique, L1 Antenne Toulouse | LAS Physique, L1 Antenne Toulouse |
| las | LAS Science politique, Science Politique, Martinique | LAS Science politique, Martinique |
| las | LAS Science politique, Science politique, Guadeloupe | LAS Science politique, Guadeloupe |
| las | LAS Sciences et Techniques des Activités Physiques et Sportives, STAPS, Sciences et Techniques des Activités Physiques et Sportives | LAS Sciences et Techniques des Activités Physiques et Sportives, STAPS |
| las | LAS Sciences et Techniques des Activités Physiques et Sportives, Sciences et Techniques des Activités Physiques et Sportives (STAPS) | LAS Sciences et Techniques des Activités Physiques et Sportives (STAPS) |
| las | LAS Sciences et Techniques des Activités Physiques et Sportives, Sciences et Techniques des Activités Physiques et Sportives (STAPS), Grenoble | LAS Sciences et Techniques des Activités Physiques et Sportives (STAPS), Grenoble |
| las | LAS Sciences et Techniques des Activités Physiques et Sportives, Sciences et Techniques des Activités Physiques et Sportives (STAPS), Valence | LAS Sciences et Techniques des Activités Physiques et Sportives (STAPS), Valence |
| las | LAS Sciences et Techniques des Activités Physiques et Sportives, Sciences et techniques des activités physiques et sportives (STAPS) | LAS Sciences et Techniques des Activités Physiques et Sportives (STAPS) |
| licence | Double licence Informatique / Droit, Informatique / Droit | Double licence Informatique / Droit |
| licence | Double licence Sciences biomédicales / Droit, Sciences biomédicales / Droit | Double licence Sciences biomédicales / Droit |
| licence | Double licence Sciences biomédicales / Economie et gestion, Sciences biomédicales / Economie et gestion | Double licence Sciences biomédicales / Economie et gestion |
| licence | Double licence Sciences biomédicales / Mathématiques, Sciences biomédicales / Mathématiques | Double licence Sciences biomédicales / Mathématiques |
| licence | Licence Portail Mathématiques et informatique appliquées aux sciences humaines et sociales, Mathématiques et informatique appliquées aux sciences humaines et sociales (MIASHS) | Licence Portail Mathématiques et informatique appliquées aux sciences humaines et sociales (MIASHS) |
| licence | Licence Portail Portail BI : Biologie, Informatique, mention Sciences de la vie | Licence Portail BI : Biologie, Informatique, mention Sciences de la vie |
| licence | Licence Portail Portail Mathématiques et applications | Licence Portail Mathématiques et applications |
| licence | Licence Portail portail Mathématiques / Informatique | Licence Portail Mathématiques / Informatique |
| master | Master Informatique, Informatique (alternance), en apprentissage | Master Informatique (alternance), en apprentissage |
| master | Master Informatique, M1 - Informatique | Master Informatique, M1 |
| master | Master Informatique, informatique (amiens) | Master Informatique (amiens) |
| master | Master Informatique, informatique (amiens), en apprentissage | Master Informatique (amiens), en apprentissage |
| master | Master Informatique, informatique - cloud computing and mobility (insset) | Master Informatique, cloud computing and mobility (insset) |
| master | Master Informatique, informatique - cloud computing and mobility (insset), en apprentissage | Master Informatique, cloud computing and mobility (insset), en apprentissage |
| pass | PASS, option option Biotechnologies pour la Santé | PASS, option Biotechnologies pour la Santé |

## Points ouverts

- Établissement à tiret laissé tel quel (« Université d'Artois - Site de Lens ») : 55 cartes (décision Jarvis 16/10).
- Casse de la base laissée telle quelle (« FACULTE DE SANTE… », « Georges BRIERE ») : pas de règle de casse (Jarvis 16/10).
- « LAS » gardé : lu dans la donnée (`fili_code` Licence_Las, règle T02), seul endroit où la différence avec la licence
  de même intitulé est écrite (66 couples dans la base) ; vérifié sur 5 fiches Parcoursup le 16/10 (Jarvis : levée).
