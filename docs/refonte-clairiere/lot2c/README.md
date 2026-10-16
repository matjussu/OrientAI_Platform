# Lot 2 Clairière, sous-lot c : fiche formation 2.4 (ordinateur)

Ordre 2026-10-15-2322 (Jarvis). Branche `feat/clairiere-lot2-fiche-site`, base `refonte/clairiere` (après #81 C5-bis,
#80 3d et #82 avis). Le site lit C5 dès que le moteur le rend et retombe sur la route actuelle sinon (vecteur C5-R1) :
la fiche se compare donc à l'atelier **avant** le déploiement du moteur. Moteur non touché. Le téléphone (feuille du bas)
est une étape suivante, après le sous-lot mouvement de la Coquille (Jarvis 16/10) ; d'ici là, l'ancien panneau sert de
pont sous 768 px.

## Ce que le sous-lot pose

- `src/lib/clairiere/fiche.ts` : les blocs de 2.4 tirés de la fiche de la route plus C5 (en-tête, vignette, admission et
  tendance, mentions, promo, coût, après, note des sources). Chaque état que l'atelier ne dessine pas suit une
  proposition isolée sous un nom `CHOIX_*`, pour basculer sans refonte. Testé sur le contrat lui-même
  (`contrats/vecteurs/C5-fiche.json`, qui porte maintenant la fiche complète de chaque vecteur), 13 tests.
- `src/components/clairiere/fiche/` : `Fiche.tsx` (classes et styles de l'atelier), `HoteFiche.tsx` (pose la fiche dans
  la conversation et dans Mes possibilités), `largeur.ts` (seuil de 768 px de la coquille).
- Placement (accords Jarvis 16/10) : colonne de 440 px à droite, non modale ; la barre latérale se cache pendant
  l'ouverture par le repli existant de la Coquille (`basculerRepli`, aucune ligne de `Coquille.tsx`) ; focus à la fiche,
  Échap ferme, focus rendu au déclencheur.
- Fichiers du lot 1 touchés, sur accord : `VueConversation.tsx` (main en ligne quand la fiche est ouverte, en-tête replié
  de 2.4), `Cartes.tsx` (classe `ouverte` de l'atelier ; le nom annonce un dialogue au téléphone, `aria-expanded` et
  `aria-controls` à l'ordinateur), `etats-lot1.mjs` (export d'`etatConversation`, comme #80).
- Le contexte des possibilités expose la fiche ouverte et cesse de rendre l'ancien panneau à l'ordinateur.

## Mesures (16/10, serveur de prod local, arbre fusionné avec refonte/clairiere)

| Étape | Résultat |
|---|---|
| 2.4 ordinateur, compte strict | 0 pixel, 3 passages ; planche `planche-Conv-5-fiche-ordi.png` |
| Leviers | luminosité, un_px, gardien_decalage, gardien_taille : rouges, motif lu ; témoin `VK_FICHE=C5-R1` (moteur sans C5) : 344 307 pixels, tous dans la colonne de la fiche |
| Tous les écrans | atelier 70 sur 70, site 70 sur 70 (fiche fermée : toute la conversation du lot 1 à 0 pixel) |
| Comportement | possibilites.verif 45 sur 45 (barre cachée puis revenue, focus, colonne de 440 px) ; conversation-a11y 20 (annonce selon la vue), conversation-suite, conversation-mouvement, pannes, coquille, accueil, réglages : verts |
| Gate statique | tsc 0, eslint 0 erreur, vitest 318 sur 318 (panneau.test.tsx joué en largeur de téléphone, où l'ancien panneau sert encore de pont) |

## Fiche au téléphone (GO Jarvis 16/10 10h44)

- `Coquille.tsx`, lignes accordées seulement : le contexte expose `pageEnRecul` (menu ouvert ou fiche ouverte) et
  `poserFicheTel` ; le fond, `inert`, `aria-hidden` et le recul de la page du téléphone suivent `pageEnRecul` au lieu du
  seul menu. Mesure de l'atelier : Conv-5-fiche-tel recule la page à l'identique de Home-1d (translateY 22 px, .93,
  coins de 34 px, fond #0F1F16). Le menu et l'ancienne coquille sont inchangés.
- `HoteFiche.tsx` : au téléphone, voile de l'atelier puis feuille, posés par un portail dans `.cq-tel`, hors de la page
  qui recule (sinon la feuille reculerait avec elle). Le signal à la Coquille est posé pendant le commit, avant que
  `fermerFiche` rende le focus au déclencheur : la page n'est déjà plus inerte quand le nom de la carte le reprend.
- `Fiche.tsx` : au téléphone, la racine est un `div` à rôle `dialog` (axe refuse `role="dialog"` sur `aside`,
  aria-allowed-role, mesuré le 16/10) ; l'ordinateur garde l'`aside` non modal de l'atelier.
- L'ancien panneau (`PanneauFiche.tsx`, `panneau.test.tsx`) et son pont sous 768 px sont retirés.
- 2.4 téléphone est comparé (71 écrans) : 0 pixel contre l'artboard d'origine, sans dérivation, les cartes et la note des
  sources étant sous la feuille. Leviers VK_FICHE=C5-R1, luminosite, un_px, gardien_decalage, gardien_taille : rouges.
  Planche : `planche-Conv-5-fiche-tel.png`.
- `verify/clairiere/fiche-tel.verif.mjs` (28) : dialogue modal, feuille hors de la page, page inerte et cachée, recul
  mesuré, focus au bouton Fermer, Échap, voile et bouton qui ferment, focus rendu au nom de la carte puis à la ligne de
  Mes possibilités, six tabulations restent dans la fiche, axe sans violation, aucune transition de page à l'ouverture ni
  à la fermeture, avec son témoin dans le même passage (la navigation par le menu en lance une).

## Le corps de la fiche défile (défaut trouvé par Claudette, 16/10)

L'atelier pose `.fiche-corps2` en overflow hidden, son artboard ayant une hauteur fixe ; sur données réelles, le contenu
était coupé et la molette sans effet. `src/styles/clairiere/lot2.css` (feuille du site, `clairiere.css` reste la copie
de l'atelier) le fait défiler ; en-tête et barre d'actions restent fixes. Le corps est focalisable et nommé (« Contenu de
la fiche ») : une fiche sans bouton ni lien dans son corps ne se faisait pas défiler au clavier. Au téléphone, Tab tourne
dans la feuille modale : il en sortait vers le lien d'évitement, et le contrôle de #87 ne le voyait pas (six
tabulations, longueur exacte du cycle sortant).

| Mesure (419 cartes des trames réelles, 313 fiches de la base du 13/10) | 1280 x 800 | 375 x 667 |
|---|---|---|
| Dernier élément du corps coupé après défilement, avant | 304 cartes (médiane 31 px, max 212) | 381 cartes (médiane 290 px, max 493) |
| Après | 0 | 0 |
| Après, levier qui remet overflow hidden | 304 | 381 |

Sonde et fiches : `~/projets/_orientai-ref/clairiere-lot2/defile/` (`sonde.mjs`, fiches écrites par
`vecteurs_c5.py --fiches-de`). Harnais versionné : `verify/clairiere/fiche-defile.verif.mjs` (molette, clavier, geste
tactile, dernier élément atteint par la molette seule, en-tête et barre fixes ; levier `VK_FICHE_DEFILE=hidden` : 7
rouges). 2.4 ordinateur et téléphone restent à 0 pixel (corps déclaré défilant, figé en haut pour la comparaison).

## Écarts avec l'atelier (référence dérivée déclarée, `ecarts-acceptes-lot2.json`)

- Conversation : les dérivations de 2.3 au lot 1 (Q16), restreintes aux cartes (elles ne portent pas encore les faits
  de C5), recopiées par programme. Les exposants et la phrase « Coût : … » de la note sont sous la fiche : leur retrait
  ne change aucun pixel (derivation.verif.mjs, 16/10 : 0 pixel chacun ; empreinte de la dérivée inchangée sans eux), ils
  ne sont donc pas déclarés.
- Note des sources de la fiche : les vraies sources, « Parcoursup 2023 à 2025, Ministère de l'Enseignement supérieur,
  Service-public.fr » au lieu de « Parcoursup 2025, Service-public.fr » (question 6.8).

## Tranché par Matteo (12865, 16/10 : « tout me va très bien pour les recos, go »)

Toutes les recos ci-dessous sont validées, y compris les deux états sans maquette. Planches dans `planches-6x/`, fiches
réelles de la base 8f1827b322de choisies par règle (`vecteurs_c5.py --planches`), ouvertes dans le site lui-même.

| Cas | Planches (avec / sans la donnée) | Reco validée (comportement) |
|---|---|---|
| 6.2 Coût hors « droits + CVEC » | `6.2-droits-et-CVEC-atelier` (avec) ; `6.2-droits-à-0` ; `6.2-scolarité-annuelle` ; `6.2-scolarité-du-cycle-seule`, `6.2-fourchette` (bloc absent) | « X € par an » pour les droits seuls ou la scolarité annuelle ; « Pas de droits d'inscription » à 0 € (398 formations) ; scolarité du cycle, fourchette, apprentissage : bloc absent tant qu'une phrase n'est pas validée |
| 6.3 Apprentissage sans taux | `6.3-apprentissage-sans-taux` | « N places » seul, sans anneau |
| 6.4 Outre-mer | `6.4-outre-mer` (sans vignette) ; `6.2-droits-et-CVEC-atelier` (avec) | pas de vignette hors de la métropole et de la Corse |
| 6.5 « Non sélective » au toucher | `6.5-Non-sélective-définition` | « Dans la limite des places, aucun vœu n'est refusé : la réponse est « oui » ou « oui-si ». S'il y a plus de vœux que de places, les dossiers sont classés. » D'après parcoursup.gouv.fr, « Comment les formations examinent les candidatures ? » (citations relevées par recherche, la page refusant la lecture automatique : à relire) |
| 6.6 Mentions | `6.6-mention-TBF-non-nulle` | 4 segments comme l'atelier, TB = très bien + très bien avec félicitations |
| 6.7 Titre « Après la… » | `6.7-BUT-avec-insertion-InserSup`, `6.7-BTS-avec-insertion-InserJeunes`, `6.7-prépa`, `6.7-master` | « APRÈS LE BUT », « APRÈS LE BTS », « APRÈS LA PRÉPA », « APRÈS LE MASTER »… même règle que l'atelier par type ; ligne d'absence « Pas encore de chiffres d'insertion pour ce BTS. » accordée au type |
| 6.8 Note des sources | toutes | noms courts par source, Parcoursup regroupé sur ses années (vraies sources, voir plus haut) |
| Taux d'insertion | `6.7-BUT-avec-insertion-InserSup` ; tableau ci-dessous | **pourcentage** arrondi à l'unité, « 33 % en emploi 12 mois après » (décision Matteo 12865) |
| Hauteur de la tendance | `6.2-droits-et-CVEC-atelier` | la plus haute barre fait 25 px, les autres au prorata (redonne 23, 25, 20 de l'atelier) |
| Fiche depuis Mes possibilités (sans maquette) | `sans-maquette-fiche-depuis-mes-possibilites` | la même colonne qu'en 2.4, à droite de la frise |
| Bouton une fois sauvegardée (sans maquette) | `sans-maquette-bouton-sauvegardee` | « Sauvegardée dans Mes possibilités », signet plein, `aria-pressed` |

### Taux d'insertion : pourcentage (décision Matteo 12865)

Le prototype écrivait « 1 sur 3 ». Neuf taux réels, quantiles 0 à 100 % de l'emploi salarié à 12 mois des 486 lignes
InserSup de rang 1, passés dans la fiche de Blagnac (`~/projets/_orientai-ref/clairiere-lot2/planches-6x/lus.json`),
montraient que la forme « sur » mêlait deux échelles (« 2 sur 3 » à côté de « 7 sur 10 ») et arrondissait fort (15 %
écrit « 2 sur 10 »). Le site écrit désormais le pourcentage arrondi à l'unité, comme les autres chiffres de la fiche
(`tauxInsertion`, `src/lib/clairiere/fiche.ts`).

Espace devant « % » : insécable (U+00A0) dans toute la fiche, règle « nombre et unité » du README de l'atelier, que
l'atelier n'applique pas (espace ordinaire, 22 sur Conv-5-fiche-ordi, relevé du 16/10). Le contrat C5 est régénéré en
conséquence ; un test exige l'insécable sur tous les vecteurs et rougit rejoué sur la fiche d'avant.

Effet mesuré sur la tendance (planche `6.2-fourchette`) : « 100 % » fait 32 px pour une colonne de 30 px. Avec l'espace
ordinaire, le « % » passait seul à la ligne ; avec l'insécable, le libellé déborde. Il est centré sur sa barre (1 px de
chaque côté, 4 px entre deux libellés) par un style en ligne de `Fiche.tsx`, `clairiere.css` restant la copie de
l'atelier. 209 fiches sur 2 682 à tendance ont au moins un 100 % (base du 13/10). Sans effet sous la largeur de la
colonne : 2.4 reste à 0 pixel.
