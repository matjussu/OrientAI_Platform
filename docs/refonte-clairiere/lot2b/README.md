# Lot 2 Clairière, sous-lot b : Mes possibilités (5.1 à 5.3)

Ordre 2026-10-15-2322 (Jarvis), reprise du 16/10 après l'arrêt de WSL (session-resume de 07h20). Branche
`feat/clairiere-lot2-b`, empilée sur la phase A (`feat/clairiere-lot2-a`, PR #76), elle-même sur `refonte/clairiere`
(0c37444, 1b et 1c compris). Sans C5 : la page vit des instantanés sauvegardés. Moteur non touché, rien de payant.

## Ce que le sous-lot pose

- Page `/mes-possibilites` (src/components/clairiere/possibilites/MesPossibilites.tsx), écrans 5.1 Mon parcours,
  5.2 Page vide, 5.3 Une formation, ordinateur et téléphone. Classes et styles en ligne repris de vers-jsx.mjs.
- Règles dans `src/lib/clairiere/possibilites.ts`, testées (possibilites.test.ts, 11 tests) : familles de couleurs,
  chiffres (« 294 places · 45 % ont reçu une proposition », moitié seule si l'autre manque, « Pas de chiffres
  Parcoursup ici » sinon), suites jointes par « , ou », cases de la piste, colonnes de la grille, couloirs par domaine,
  légende, question de l'invitation.
- Couleurs : une teinte par famille (proposition du 16/10, Matteo 12807) ; `.barre.sante`, `.barre.autre`,
  `.piste .plein.sante`, `.piste .plein.autre` ajoutées à l'atelier et au site (sha256 ae31895916ee…, sauvegarde
  reportée par Jarvis à l'identique). Mesures : `_orientai-ref/clairiere-lot2/couleurs/`.
- Légende : les trois teintes de l'atelier toujours montrées avec leur libellé (5.3 les montre pour une seule
  formation) ; les autres types présents rejoignent leur famille (« BUT, BTS ») ; santé et autre seulement s'ils sont
  là. Règle déduite de 5.1 et 5.3, la seule qui rende les deux.
- Nom affiché : celui de la carte de la conversation (nom du moteur, comme Cartes.tsx au lot 1), pas `nomLisible`.
  L'atelier écrit « Diplôme d'ingénieur », que `nomLisible` aurait rendu « Formation d'ingénieur, … ».
- Suite du BUT alignée sur l'atelier : « École d'ingénieurs en admission parallèle », sans virgule (lib/panneau/suites.ts).
- Ancienne page retirée : FriseOrdi, FriseTelephone, FriseVide, l'ancien MesPossibilites et leurs tests,
  lib/panneau/frise.ts ; deux baselines de l'ancienne suite visuelle (domaines-frise). `components/possibilites/commun.ts`
  réduit aux teintes que lit encore le panneau de fiche.
- Réglages : confirmation « Tout effacer » en `div role="dialog"` (505c564), voir plus bas.

## Écarts de balisage avec l'atelier, sans écart de pixel

| Atelier | Site | Pourquoi, mesure |
|---|---|---|
| `<a class="barre" role="listitem">` enfant direct de la liste | `div role="listitem"` en `display: contents` autour de la barre, de la croix et des suites | axe sur l'atelier : aria-allowed-role (4), aria-required-children (1) ; sonde sur copie : 0 pixel, axe 0 ; témoin du harnais : le balisage de l'atelier rejoué dans la page fait rougir axe |
| barre et ligne en `<a href="#">` | `<button>` (elles ouvrent la fiche dans un panneau), styles du bouton ramenés à ceux du lien | conformité 0 pixel |
| titre en `h2` au téléphone | `h1`, comme Réglages | axe page-has-heading-one sur l'atelier |
| en-tête du téléphone sans fond | sans fond aussi | un fond repris de Réglages repeignait l'anticrénelage des coins arrondis : 172 pixels sur les 3 écrans du téléphone, trouvés au compte strict |

## Mesures (16/10, serveur de prod local, arbre fusionné avec refonte/clairiere 0c37444)

| Étape | Résultat |
|---|---|
| Types, lint, tests | tsc 0, eslint 0 erreur, vitest 305 sur 305 ; lint jsx-a11y strict de la CI 0, suite a11y 3 sur 3 |
| Conformité au compte strict, 6 écrans du lot | 0 pixel, 3 passages |
| Leviers sur les 6 écrans | luminosité, un_px, gardien_decalage : 6 rouges chacun, motif lu ; gardien_taille : 4 rouges, et « levier sans effet » sur les 2 pages vides (rien n'y déborde) : non mesuré là, couvert par le levier du décalage |
| Tous les écrans du dépôt | atelier 67 sur 67, site 67 sur 67 |
| Comportement (`possibilites.verif.mjs`) | 32 sur 32 : carrousel aria-hidden, animé sans mouvement réduit, première carte pleine en mouvement réduit ; liens vers l'accueil et vers la question ; couloirs, familles, teintes, légende ; formation sans durée ; une entrée de liste par formation ; ouvrir la fiche, Échap, retour du focus ; retirer (stockage, compteur, légende) ; téléphone : pistes, défilement ; axe 0 ; console 0 ; témoin de balisage rouge |
| Autres harnais Clairière | accueil 24, coquille 32 (deux contrôles mis à jour : Mes possibilités n'est plus une page ancienne), conversation-a11y 20, conversation-mouvement 20, conversation-suite 10, pannes 97, échéances 32, rendez-vous 32, réglages 39, défilement 3, dérivation 70 : tout vert |
| e2e | 9 rouges, les mêmes sur la tête de 1b (46557a0, copie jetable) : e2e de l'ancienne conversation, au BACKLOG |

## Harnais : le mouvement réduit n'était jamais appliqué

`visual.config.mjs` du verify-kit déclare `reducedMotion: 'reduce'` dans `use`, où Playwright Test ne le connaît pas :
dans le runner, `matchMedia("(prefers-reduced-motion: reduce)")` rendait `false` (sonde du 16/10). Effet ici : le
carrousel de 5.2 était photographié à un instant quelconque, identité de l'atelier rouge (136 589 pixels, deux passages).

Correctif propre à Clairière (172cd40) : nature « mouvement réduit » déclarée pour 5.2 (ecarts-acceptes-lot2.json),
appliquée par references.mjs et par la spec. Posé pour tous les écrans, il cassait 1.4 et 1.5 côté site (le recul de
la page derrière le menu est retiré en mouvement réduit). Le kit lui-même n'est pas modifié : le corriger change le
rendu des autres projets, à décider avec Jarvis (BACKLOG). Accord de Jarvis sur cette nature le 16/10 à 08h36.

Écart de ma main en le cherchant : une première lecture des images par `getbbox()` sur une différence RGBA ne regarde
que l'alpha et rendait « aucun écart » ; numpy a confirmé les 172 pixels du compte strict.

## Réglages : « Tout effacer »

`aside role="alertdialog"` (atelier 9.2) refusé par axe (aria-allowed-role, ordinateur et téléphone). Le harnais du
3b ne lançait axe que page fermée ; il le lance maintenant confirmation ouverte. Témoin : 2 rouges sur la version
fautive (37 verts), 39 sur 39 après. 5 écrans de Réglages à 0 pixel, levier un_px sur 9.2 : 2 rouges.

## États que l'atelier ne dessine pas : décisions de Matteo (12823, 16/10)

- Formation sans durée, filtres par domaine non repris : tels quels.
- Retrait : toast d'Échéances (« Retirée de Mes possibilités. », Annuler, 8 s), par `retirer` et `remettre` du contexte ;
  l'ancien `basculer` (sonner) reste pour les cartes de la conversation et le panneau.
- Barre d'une année (PASS) : nom seul dans la barre, lieu et chiffres sur une ligne sous elle, sur toute la largeur du
  couloir. Barres de 2 et 3 ans et lignes du téléphone : 0 pixel de différence avant et après (captures élément par
  élément, `_orientai-ref/clairiere-lot2/retours-12823/`). 6 écrans de l'atelier à 0 pixel, deux passages ; tous les
  écrans du site 67 sur 67 ; possibilites.verif.mjs 41 sur 41.

Planches : `planche-<écran>.png` (atelier, site, carte des écarts), toutes à 0 pixel, faites sur les captures que le
compte strict a lues.
