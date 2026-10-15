# Lot 2 Clairière, phase A : fiche formation et Mes possibilités

Ordre 2026-10-15-2322 (Jarvis), 15/10/2026 au soir. Phase A seulement : carte, contrat, mesures, deux questions pour
Matteo. **Aucune ligne de code d'écran**, aucun appel payant, aucun appel au moteur de prod (sauf `GET /health`, gratuit,
pour l'origine de la base), rien de déployé. Branche empilée sur 1b (`feat/clairiere-lot1b`, 0734b2d), 1b non modifiée.

Écrans : 2.4 Fiche formation (ordinateur, téléphone) ; 5.1 Mon parcours, 5.2 Page vide, 5.3 Une formation (ordinateur,
téléphone). 8 écrans.

## 1. Pièces

| Pièce | Produite par | Témoins |
|---|---|---|
| `CARTE-lot2.md` : 224 textes et aria-labels des 8 écrans, chacun avec sa source, son composant, la couverture mesurée de sa source | `node scripts/refonte-clairiere/carte-lot2.mjs [--verifier]`, déclarations dans `blocs.mjs` | section 7 |
| `mesures/couverture_fiche.json` : combien de formations ont chaque fait de la fiche | `mesures/couverture_fiche.py` (commande dans son en-tête) | section 7 |
| `../contrats/C5-fiche.md` et `../contrats/vecteurs/C5-fiche.json`, `empreintes-C5.json` | `scripts/refonte-clairiere/vecteurs_c5.py [--verifier]` | dans C5-fiche.md, section 5 |

Origine de la base mesurée : `GET /health` de la prod, 15/10 21:23:38Z : `base_sha_fichier` 8f1827b322de,
`base_empreinte` 8b2cd7faadd4, version v2l. Fichier local au même sha256 complet (8f1827b322de3114…, épinglé par
`ATTENDU_V2J`, M src/api/v2.py) : `~/projets/OrientIA-wt-v2m/data/embeddings/base_c_20261013_v2j/base_etape_c.sqlite`.
Code du moteur lu à 094f628f (merge de M1, déployé le 15/10), extrait par `git archive`, hors de tout arbre de travail.

## 2. Couverture : quels blocs de la fiche disparaîtront souvent

Base entière (2 939 Parcoursup, 526 apprentissage, 480 MonMaster) et, entre parenthèses, les 419 cartes des trames
réelles (371, 41, 7). Détail par fait : `CARTE-lot2.md`, section Sources.

| Bloc de 2.4 | Parcoursup | Apprentissage | MonMaster |
|---|---|---|---|
| Anneau (taux, places, candidats) | 95 % (99 %) | **0 %** (pas de taux) | 78 % (86 %) |
| Tendance (3 sessions) | 91 % (96 %) | 0 % | 0 % (une session) |
| Barre des mentions | 100 % | 0 % | 0 % |
| Promo : bac général, boursiers, académie | 95 %, 100 %, 100 % | 0 % | 0 % |
| Coût, forme dessinée (droits + CVEC) | 55 % (63 %) | 0 % (« gratuit pour l'apprenti » : 100 %) | **0 %** (aucun coût) |
| Vignette (lieu en métropole) | 95 % | 98 % | 95 % |
| « Non sélective » | 34 % | 0 % | 0 % (pas de sélectivité) |
| Statut (« Public ») | 100 % | 100 % | 0 % |
| Insertion de l'établissement (si Q7 B) | 16 % (27 %) | 8 % (10 %) | 86 % (100 %) |

Lecture : sur une fiche Parcoursup tout est là ou presque ; une fiche d'apprentissage n'a ni anneau, ni mentions, ni
promo ; une fiche de master n'a ni mentions, ni promo, ni coût, ni statut. Aucune fiche de la base n'est entièrement
vide (0 sur 3 945) : le cas « INSA Toulouse » de l'atelier est une formation **absente de la base**, pas une fiche sans
chiffres.

## 3. Ce que la phase A a trouvé en route

- **Types sans couleur.** L'atelier colore 3 types (licence, BUT, école d'ingénieurs). Sur les 419 cartes réelles, 125
  sont de ces types et **0 école d'ingénieurs** ; BTS 119, CPGE 42, PASS 42, LAS 40, IFSI 26, santé 14, master 7, CUPGE
  2, autre 2. Question 6.1.
- **Prépa intégrée** : aucun champ dans la base ; la règle sur la filière en trouve 11 formations, 0 dans les trames.
- **Lieux** : 5 lieux à plus de 20 km de leur commune, dont psup:42672 (orthoptie, Paris Cité) placé à Mayotte ;
  167 formations d'outre-mer, hors du contour de la vignette ; noms de département absents pour tous les masters et en
  deux graphies pour 6 codes. Règle de C5 : nom le plus fréquent.
- **Mentions** : la base a 5 parts disjointes (TBF à part), l'atelier en dessine 4 ; TBF non nulle sur 684 formations
  Parcoursup (23 %). Question 6.6.
- **Projection de la vignette** : c'est la fonction `proj()` du prototype ; avec les coordonnées de la base, elle
  redonne le repère de l'atelier au dixième.
- **Vue de carte agrandie** : l'atelier ne la dessine pas ; le prototype (périmé pour les écrans) la dessine
  (`carte-grande` : retour, ville, zoom, épingles nommées, échelle « 10 km », bouton « Ouvrir dans Plans »), sur le seul
  contour SVG. C'est elle qui attend un fond de carte réel (section 5).
- **Libellés** : l'atelier écrit des noms courts (« IUT de Toulouse », « Université Toulouse III ») là où la base a
  « I.U.T de Toulouse », « Université Toulouse III - Université Toulouse ». Comme au lot 1, l'état comparé reprend les
  textes de l'atelier et l'écran réel ceux de la base ; aucun raccourcissement inventé.

## 4. Q7 : l'insertion dans la fiche (pour Matteo)

**Pourquoi elle est exclue.** `src/api/fiches.py:8-9` (moteur) : « la vue `insertion_lue` et le champ `insertion` ne
sont jamais lus, les débouchés étant hors du lot (Matteo, 11140 ; garantie G-P5) ». Le contrat du panneau
(`docs/panneau/CONTRAT-panneau.md`, 02/10) le dit pour **ce lot-là** : « débouchés exclus du lot (11140) […] Chantier
débouchés après ce lot ». C'était un périmètre, pas un refus de principe. Depuis : le lot insertion du 12/10 a ajouté
InserSup, InserJeunes et le chiffre national de la mention, et Matteo a accepté le chiffre national **dit national**
dans les réponses de Claire (12174, lecture E4).

**Ce que l'atelier et le prototype en disent.** L'atelier dessine un bloc « APRÈS LA LICENCE » avec la ligne « Pas
encore de chiffres d'insertion pour cette licence. » pour psup:4188, **alors que la base a le chiffre national de la
mention** (37,92 % d'emploi salarié à 12 mois). L'atelier ne montre donc pas le national. Le prototype montre pour
Blagnac les chiffres de l'établissement, en mots : « 1 sur 3 en emploi 12 mois après », « 41 ont poursuivi leurs
études », « 21 entrés dans la vie active » (InserSup, UT2J, diplôme INFORMATIQUE : 33,33 %, 41 poursuivants, 21
sortants) et rien pour l'IUT de Toulouse, qui n'a que le national.

**Le piège du chiffre national.** Il décrit toutes les formations de la mention en France, pas celle-ci ; et pour une
licence, le taux d'emploi ne porte que sur ceux qui sortent (472 sortants contre 3 855 qui poursuivent, pour la mention
de psup:4188). Afficher « 38 % en emploi » sous une licence fait lire l'avenir de 11 % des diplômés comme celui de tous.

**Granularité.** `insertion_lue` est au niveau diplôme x établissement (`granularite = diplome_etablissement`), pas
formation Parcoursup : InserSup, 213 lignes (diplôme, établissement, périmètre) pour 536 formations distinctes, 129
lignes partagées par plusieurs formations (jusqu'à 15 : les masters INFORMATIQUE de Paris Cité ont tous le même chiffre) ;
InserJeunes, 584 lignes pour 595 rattachements, presque une par formation. Les effectifs peuvent être petits (21 sortants à Blagnac).

| Option | Ce que voit l'élève | Couverture | Ce qu'il faut |
|---|---|---|---|
| A. Garder l'exclusion | pas de bloc « Après » du tout (la ligne d'absence serait fausse là où la base a le chiffre et où Claire peut le citer dans la même conversation) | - | rien ; écart avec l'atelier, qui dessine le bloc |
| **B. Chiffres de l'établissement seulement** (reco) | les chiffres du prototype, en mots, avec la promotion et l'effectif ; ligne d'absence de l'atelier sinon | Parcoursup 16 % (cartes réelles 27 %), apprentissage 8 %, MonMaster 86 % | lever 11140 pour la fiche ; ajout C5-bis à la route (diplôme, établissement, promotion, effectifs, taux), nouvelle garantie « jamais le national » à la place de G-P5 ; écran de l'état « chiffres présents » validé (l'atelier ne le dessine pas) |
| C. B, plus le national dit national | B, et le national de la mention quand l'établissement manque | + 8 % Parcoursup (cartes : + 20 %) | B, plus un libellé « en France, toutes les licences d'informatique » et, pour les licences, le taux de poursuite plutôt que l'emploi ; c'est là qu'est le piège |

Recommandation : **B**. C'est ce que l'atelier (pas de national pour 4188) et le prototype (Blagnac) montrent ensemble,
et il évite le piège. En attendant la réponse : bloc absent (A), conformément à la règle « un état non dessiné
disparaît ».

## 5. Fond de carte de la vue agrandie (pour Matteo)

Dans toutes les options, la **vignette** reste le SVG de l'atelier (contour et repère calculé chez nous) : aucune donnée
ne part pour afficher la fiche. Le choix ne porte que sur la vue agrandie, ouverte par un geste de l'élève.

| Option | Données envoyées à un tiers | Coût | Poids, effort | Rendu |
|---|---|---|---|---|
| F1. Vue du prototype telle quelle (contour zoomé, épingles, échelle, « Ouvrir dans Plans ») | aucune (Plans : seulement si l'élève le touche) | 0 | 0 Ko de plus ; ~0,5 jour | celui du prototype ; à l'échelle d'une ville, rien autour des épingles : ce n'est pas un fond réel |
| F2. MapLibre GL 6.14.0 + tuiles OpenFreeMap | **IP de l'élève et zone regardée**, à chaque ouverture, à Hyperknot Software Kft. (Hongrie) ; journaux avec IP gardés seulement en cas d'incident, 30 jours au plus (politique du 26/02/2025) ; pas de cookie | 0 ; financé par dons, aucun engagement de service | 285 Ko + 143 Ko gzip (mesuré sur jsdelivr), chargés à l'ouverture ; CSP à ouvrir vers leurs tuiles et pour le worker ; ~1 jour | fond réel, style recoloré à la palette |
| **F3. MapLibre + extrait PMTiles hébergé chez nous** (reco) | aucune hors notre hébergeur | stockage ~1,2 Go : Vercel Blob (5 Go inclus en Pro, transfert 0,05 $/Go au-delà de 100 Go/mois) ou Cloudflare R2 (0,015 $/Go-mois, sortie gratuite) | même poids que F2 ; extrait de France métropolitaine **221 Mo au zoom 10, 1,2 Go au zoom 12** (dry run `pmtiles extract`, build Protomaps du 15/10) + outre-mer ; polices et pictos à héberger ; ~2 jours | fond réel, style libre ; données figées à la date de l'extrait |

Recommandation : **F3 au zoom 12 sur Vercel Blob** : les élèves sont mineurs pour beaucoup (public 16-18 ans, Matteo
12711), et F3 n'envoie leur IP à
personne d'autre que nos hébergeurs actuels ; le coût est nul à cette taille ; pas de nouveau fournisseur. Deux points
non vérifiés à lever avant le code : Vercel Blob sert-il les requêtes `Range` dont PMTiles a besoin, et la licence
d'affichage (OpenStreetMap, ODbL : mention « © OpenStreetMap » obligatoire sur la carte). Prix tirés de pages tierces
et de la doc Vercel de 2025 : à relire sur les pages officielles avant d'engager un coût. Ordre de grandeur des sources :
[OpenFreeMap, politique](https://openfreemap.org/privacy/), [Vercel Blob](https://examples.vercel.com/docs/vercel-blob/usage-and-pricing),
[R2, article Filebase](https://filebase.com/blog/cloudflare-r2-pricing-costs-savings-and-alternatives-in-2026/),
[Protomaps, téléchargements](https://docs.protomaps.com/basemaps/downloads).

## 6. Questions d'affichage (états que l'atelier ne dessine pas)

Par défaut, chacun fait disparaître son bloc ; rien n'est tranché par le code. Ma proposition entre parenthèses.

1. **Couleur des types hors licence, BUT, école** dans Mes possibilités (70 % des cartes réelles). Sans couleur, la
   frise ne peut pas ranger un BTS. (Une teinte par famille, à dessiner dans l'atelier : bloquant pour les données
   réelles, pas pour la comparaison des 6 écrans.)
2. **Coût hors « droits + CVEC »** : droits seuls (398), scolarité annuelle (170) : (« X € par an », la phrase de
   l'atelier sans sa seconde moitié) ; scolarité du cycle seule (312), fourchettes (42), « gratuit pour l'apprenti »
   (526) : (bloc absent tant qu'une phrase n'est pas validée).
3. **Apprentissage sans taux** : la section Admission disparaît et ses places avec. (Garder « N places » seul : à
   valider.)
4. **Outre-mer** (167 formations) : vignette absente (le contour n'a que la métropole et la Corse).
5. **Définition de « Non sélective » au toucher** : le texte n'existe pas dans l'atelier. (Reprendre la définition
   officielle de Parcoursup, texte à valider.)
6. **Mentions** : (TB = TB + TBF, 4 segments comme l'atelier ; la base les donne disjoints, somme 100.)
7. **Titre « Après la… »** pour les autres types : (« APRÈS LE BUT » du prototype, même règle par type ; dépend de Q7.)
8. **Note des sources** sous la fiche : (table de noms courts par source : « Parcoursup 2025 », « Service-public.fr ».)

## 7. Témoins (15/10, copies jetables dans le scratchpad)

Mesure de couverture :

| Levier | Attendu | Mesuré |
|---|---|---|
| aucun | écrit, témoin psup:4188 = atelier | écrit |
| `ORIENTIA_SABOTAGE_PROD=fiche_chiffre_invente` (levier existant du moteur, +1 sur chaque chiffre de la route) | refus | 6 faits rouges (taux, places, candidats, mentions, bac, coût), rien d'écrit, JSON d'avant intact (`cmp`) |
| distance lieu-commune | psup:42672 trouvé, psup:4188 non | trouvé, non (contrôle permanent du script) |

Limite dite : la série, les boursiers, l'académie et le lieu ne passent pas par la route ; leur seul témoin est
l'égalité avec l'atelier pour psup:4188, que le générateur de C5 rejoue sous levier (tendance changée : refus).

Carte du lot 2 :

| Levier | Mesuré |
|---|---|
| aucun, `--verifier` | à jour, exit 0 |
| texte « 12 € de frais » ajouté à 2.4 | « aucune déclaration », exit 1 |
| déclaration « boursiers » retirée | 4 textes orphelins, exit 1 |
| motif de « Rien de sauvegardé » faussé | 2 orphelins + « déclaration sans texte », exit 1 |
| classe inconnue ajoutée | « classe non déclarée », exit 1 |
| mesure sur une autre base | refus (sha contre la base de prod), exit 1 |
| carte modifiée à la main, `--verifier` | « périmé », exit 1 |
| écran Pos-3 téléphone retiré des déclarations | « écran du lot 2 non déclaré », exit 1 |

## 8. Suite

- **Mes possibilités** (5.1 à 5.3), sans C5 : branche empilée sur 1b. Composants : frise, ligne téléphone, page vide
  (carrousel `aria-hidden`, cartes conformes à pleine opacité, repli `prefers-reduced-motion`), invitation ; toutes les
  classes sont déjà dans `clairiere.css` (copie de l'atelier), aucune feuille partagée à toucher. Le toucher d'une barre
  ouvre la fiche : jusqu'à la fiche du lot 2, le panneau actuel. Question 6.1 avant les données réelles.
- **Fiche 2.4** : après Q7, le fond de carte et les questions 6.x. Le site lit C5 dès qu'il est là et tombe sur C5-R1
  sinon ; elle peut donc se comparer à l'atelier sur les vecteurs **avant** le déploiement du moteur.
- **Fichiers partagés à annoncer avant d'y toucher** : `src/components/clairiere/conversation/Cartes.tsx` (1b ; coût,
  « Non sélective », « Prépa intégrée » des cartes, Q16), `docs/refonte-clairiere/BACKLOG.md` (conflit déjà signalé
  entre 1b et refonte/clairiere).
- **Moteur C5** : PR séparée, ajouts seulement, garanties G-C5-1 à G-C5-4 de C5-fiche.md ; déploiement sur go de Matteo.

## 9. À reporter au BACKLOG (dans la première PR qui touche BACKLOG.md)

- Ligne « Fiche : tendance, coordonnées, boursiers, académie, insertion » : contrat C5 proposé (C5-fiche.md), couverture
  mesurée (lot2/README.md, section 2) ; insertion = Q7.
- Ligne « Cartes de formation : coût annuel, « Non sélective », « Prépa intégrée » » : dans C5 (trame `formations`).
- Nouvelles : couleurs des types hors licence, BUT, école (6.1) ; lieux à plus de 20 km de leur commune dont psup:42672
  (moteur, données) ; noms de département des masters et doubles graphies (moteur, réglé par la règle de C5) ;
  « Prépa intégrée » sans champ dans la base (règle sur la filière, 11 formations).
- Ligne « Ancienne suite visuelle : domaines-frise ordi et tél » : à retirer avec les anciennes frises (lot 2, Mes
  possibilités).
- Et les 3 lignes du 3c (`_orientai-ref/clairiere-lot3-3c/README.md`, « À reporter au BACKLOG »).
