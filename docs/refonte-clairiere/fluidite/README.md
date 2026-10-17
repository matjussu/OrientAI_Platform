# Fluidité, étape 1 : diagnostic et défauts du téléphone

Ordre Jarvis 2026-10-16-2115, sur les retours de test de Matteo du 16/10 (Telegram 12936, texte et captures dans
`~/projets/_orientai-ref/retours-matteo-2026-10-16/`). Étape 1 seulement : mesurer, séparer « ça rame » de « ça manque
de mouvement », corriger les défauts nommés du téléphone. Aucune animation de style ajoutée (étape 2).

Mesures brutes, captures, vidéos et sorties des témoins : `~/projets/_orientai-ref/clairiere-fluidite-2026-10-16/`
(hors dépôt). Les tableaux ci-dessous en sont recopiés ; `mesures/` garde les fichiers JSON.

## 1. Instruments, et ce qu'ils ne disent pas

- **Chromium** (CDP) : téléphone 390 x 844, tactile, processeur ralenti x4 ; ordinateur 1280 x 800. Images par seconde
  (intervalles entre deux `requestAnimationFrame`), tâches longues, CLS, durées de peinture et de tramage de la trace,
  et **dérive** : position de chaque élément du conteneur défilant dans son contenu, pendant le geste (un élément qui
  « bouge » au défilement a une dérive > 1 px). Défilement au doigt réel (`Input.dispatchTouchEvent`) au téléphone, à
  la molette à l'ordinateur. Script : `verify/clairiere/fluidite.mesure.mjs`.
- **WebKit** (moteur de Safari, Playwright 26.5, lancé sur cette machine depuis le 16/10) : sans CDP, donc ni
  ralentissement ni trace ; images, dérive, défilement à la molette.
- **Témoin d'instrument** : une page nue de 300 paragraphes défile à 60 images/s dans les deux navigateurs (p95 17 ms).
  Une page du site n'est jugée lente que par écart à ce témoin. Second témoin, WebKit : un carré qui glisse au-dessus
  d'un disque flouté reste à p95 17 ms, seule la première image paie le flou (161 ms) ; ce WebKit compose donc sur des
  calques comme Safari, et ses gels sont des coûts de tramage, pas un défaut de l'outil.
- **Limite, à garder en tête pour toute la suite** : navigateurs sans écran, tramage logiciel, sous WSL. Les chiffres
  comparent les pages, les variantes et les versions entre elles ; ils ne disent pas ce que fait un iPhone 16e
  (règle du verify-kit : les images par seconde sans écran sont un test de fumée, jamais un verdict de performance).
  Le verdict sur le téléphone de Matteo vient de la recette (section 6).

## 2. Diagnostic par page (main, 2c18ffe, avant correctifs)

Chromium, téléphone ralenti x4 (doigt) et ordinateur (molette) ; WebKit, molette. « > 20 ms » : part des images qui
en perdent au moins une à 60 Hz.

| Page | Chromium tél. x4 | Chromium ordi | WebKit tél. | WebKit ordi | Dérive des cartes | Verdict |
|---|---|---|---|---|---|---|
| Conversation (54 cartes réelles) | 60 ips, max 33 ms | 60 ips | 39 ips, 69-71 % > 20 ms | 36 ips, 60-62 % > 20 ms | 0 px | **rame sous WebKit**, et manque de mouvement |
| Mes possibilités (12 formations réelles) | 60 ips | 60 ips | 48-53 ips, 23 % | 35-45 ips, 22 %, pics 103-263 ms | 0 px | **rame un peu sous WebKit** ; « les cartes bougent » non reproduit |
| Échéances | 60 ips | 60 ips | 56 ips, 15 % | 49 ips, 24 % | 0 px | manque de mouvement |
| Rendez-vous | 60 ips | (page sans défilement) | 57 ips, 5 % | 60 ips | 0 px | manque de mouvement |
| Menu du téléphone (ouvrir, fermer) | 58 ips, tramage 982 ms | - | **gel de 547 à 764 ms** | - | - | **rame** |
| Barre latérale (replier, rouvrir) | - | 60 ips, **CLS 0,40** | - | **gel de 267 à 640 ms** | - | manque de mouvement (saut sec), et rame sous WebKit |
| Navigation entre pages (ordi) | - | 58 ips, une image de 50 ms à chaque fois | - | 43 ips, p95 103 ms, max 152 ms | - | à-coup au départ, puis manque de mouvement |
| Accueil (immobile) | 60 ips | 60 ips | - | - | - | rien à signaler |

Attribution (variantes posées par une feuille injectée, jamais par le code) :

- **Menu, WebKit** : sans les flous (`filter: blur`, halos de l'accueil de 24 à 90 px), les pires images passent de
  500-590 ms à 100-136 ms ; sans le grain (filtre SVG `feTurbulence` en `mix-blend-mode: overlay`), à environ 200 ms ;
  sans la cascade ou sans le voile, rien ne change. Chromium : tramage du menu 982 ms, 363 ms sans les flous, 548 ms
  sans le grain.
- **Conversation, WebKit** : sans ombres, ou sans le champ flottant (ombre de 40 px de flou), 36 -> 45 ips ; sans flous,
  36 -> 39 (ordinateur) et 39 -> 48 (téléphone).
- **Mes possibilités, WebKit** : aucune variante (flous, grain, ombres, fondus, dégradés, animations) ne bouge le
  chiffre (45 ips) ; cause non trouvée.
- **Barre latérale, WebKit** : pire image de 267 à 640 ms selon le passage ; 95 ms sans les flous, 129 ms sans le grain.
- **Navigation, Chromium** : l'image de 50 ms reste dans toutes les variantes : c'est le rendu de la page suivante,
  pas la peinture.

**Cartes « qui bougent » au défilement** : non reproduit. Dérive 0 px sur Mes possibilités, Échéances et
Rendez-vous, dans les deux navigateurs, au doigt et à la molette, et CLS 0. La cause la plus probable est celle du
défilement horizontal (section 3.1) : une page qui glisse aussi de côté fait bouger les cartes sous le doigt. C'est
**supposé**, à confirmer par la recette (scénario R2).

## 3. Défauts corrigés

### 3.1 L'écran glisse de droite à gauche (mobile n° 4)

Deux causes mesurées sur main, Chromium et WebKit, 360 et 390 px :

1. **Zoom de Safari sur les champs de moins de 16 px.** Safari sur iPhone zoome la page quand on touche un champ plus
   petit, et garde le zoom en sortant du champ, d'une page à l'autre (navigation sans rechargement). Champs mesurés :
   e-mail de Rendez-vous 15 px, prénom de Réglages 15,5 px, sélecteur de conversation de Rendez-vous 13,3 px
   (Chromium). Correctif : 16 px au téléphone (`coquille.css`), valeurs de l'atelier gardées à l'ordinateur.
2. **Rendez-vous plus large que l'écran sous WebKit** : le sélecteur de conversation (invisible, posé sur le bouton
   « Résumé de… ») fait compter l'option la plus longue dans la largeur défilable de la page : 447 px pour 372 à 390 px
   de large, 835 px pour 342 à 360 px, avec un titre long ; Chromium n'a pas le défaut. Correctif : `overflow: hidden`
   sur l'enveloppe du sélecteur (`RendezVous.tsx`).

Garde : `verify/clairiere/ecran-fixe.verif.mjs` (document, tout conteneur défilable en largeur, champs à 16 px ; 9
états, 2 largeurs, 2 navigateurs, données réelles et titres longs). 116 contrôles verts. Elle rougit sous ses deux
leviers (`VK_TEMOIN=deborde` : 20 rouges sur 20 poses, 5 pages x 2 largeurs x 2 navigateurs ; `VK_TEMOIN=police` : 16 rouges) et
sur main (10 rouges : Rendez-vous sous WebKit, champs de Rendez-vous et Réglages).

### 3.2 Bord à bord au téléphone (mobile n° 2)

L'atelier pose chaque page dans un cadre crème de 8 px, sa surface arrondie (22 ou 30 px) et bordée. Relevé du 16/10
sur les 8 pages du téléphone : même structure partout. Le site pose maintenant la page sans cadre, sans coins ni
bordure (`coquille.css`), sur le téléphone seulement. Couleur de la barre du navigateur : `theme-color` papier
(`#FBF9F3`), vert de l'accueil (`#2A4C37`) sur l'accueil ; **effet sur la barre de Safari 26 non mesuré** (recette R1).

### 3.3 Menu du téléphone (mobile n° 3, iphone-3.jpg)

- **La page ne recule plus** derrière le menu ni derrière la fiche (échelle 0,93, 22 px, coins de 34 px, d'où le
  « liseré gris ») : elle reste en place sous le voile, qui l'assombrit (`Coquille.tsx`, `use-mouvement-menu.ts`).
- **Rangé en glissant vers le bas** : la feuille suit le doigt, le voile s'éclaircit d'autant ; elle se range au-delà de
  30 % de sa hauteur ou d'une vitesse moyenne de 0,11 px/ms, sinon revient en 240 ms (courbe tiroir) ; vers le haut
  elle ne suit qu'à 20 %. Valeurs de la charte et du code du prototype (`prototype-clairiere.html`, l. 989, 1193-1207).
  La sortie part de la position lâchée. **Écart au prototype, déclaré** : le geste part de toute la feuille, pas de la
  seule zone de la poignée et du compte ; un glissé n'ouvre donc pas le lien sous le doigt, et un geste d'abord
  horizontal reste à la rangée « Vos questions ».
- **Ouverture plus douce** : la courbe et la durée de la charte sont gardées (320 ms, tiroir). Ce qui la rendait dure
  était le coût, pas la courbe : le recul retiré, Chromium passe de 3 à 6 % d'images perdues à 1 % (trois passages
  A/B dans la même session). **Sous WebKit, le gel à l'ouverture reste** (510 à 540 ms, contre 529 à 553 sur main) :
  il vient des flous et du grain (section 2), pas du recul. Voir 5.1.

Harnais : `verify/clairiere/menu-glisse.verif.mjs` (doigt réel, 14 contrôles, vitesses relevées sur les événements
reçus par la page). Témoin : sur main, 6 rouges (suivi du doigt, résistance, rangement par la distance et par la
vitesse). `accueil.verif.mjs` et `fiche-tel.verif.mjs` vérifient la page immobile, inerte, sous le voile.

### 3.4 Écran vide après l'envoi d'une question

Cause, lue dans le code : tant que le moteur n'a envoyé aucune étape, la liste d'étapes est vide ; le symbole de Claire
n'a pas de place où se poser et s'efface (`SymboleVoyageur`, opacité 0 sans cible). Seule la question restait visible,
4 à 16 s (premier événement du moteur, chiffres de l'ordre). Correctif, page seulement, moteur non touché : une étape
« Claire lit votre question » en cours dès la fin de la scène du passage, le symbole posé dessus ; la première étape du
moteur la remplace à la même place (`page-conversation.tsx`). Le prototype pose sa première étape et le symbole dès
l'envoi (l. 1394-1397).

Harnais : `verify/clairiere/attente.verif.mjs` (moteur doublé muet 4 s puis conversation réelle L-doux). Apparition
mesurée après le clic, trois passages : Chromium 531 à 1 051 ms, WebKit 795 à 1 565 ms (scène de 420 ms et navigation
comprises). Témoin : sur main, rien avant la première étape du moteur (4,1 à 5 s), symbole effacé.

### 3.5 « Bonjour matteo. »

Majuscule à l'initiale de chaque partie du prénom à l'affichage (accueil, carte de compte, menu) : `prenomAffiche`
(`src/lib/clairiere/prenom.ts`, testé). Le stockage et le champ de Réglages gardent la saisie.

## 4. Vérification

Vérification par verify-kit v2 : porte statique (tsc, eslint, vitest, build), harnais, suite de conformité au pixel
près, oracle vision. Résultats : section 8.

Suite de conformité (`conformite.spec.mjs`) : le bord à bord touche les 37 écrans du téléphone. Le rendre dans les
références aurait déplacé tout le contenu de 8 à 9 px et rendu fausses les déclarations en pixels absolus déjà
accordées (zones d'anticrénelage, décalages sous-pixel, gardes). La décision est donc déclarée une fois
(`verify/clairiere/ecarts-communs.json`, fusionnée par `lots.mjs`) : la spec **mesure d'abord le bord à bord sur la
page servie** (page sans marge, surface de la largeur de l'écran, sans coins ni bordure), puis pose
`html[data-cadre-atelier]`, qui ne neutralise que les règles bord à bord, vérifie le cadre rendu, et compare le reste à
l'atelier au pixel près. Deux autres décisions sont déclarées de même, par des références dérivées : le recul retiré
(2.4 téléphone) et les champs à 16 px (4.5, 9.1 haut et bas, 9.2 téléphone). Le témoin des dérivations
(`derivation.verif.mjs`) a refusé trois déclarations qui ne changeaient aucun pixel comparé : sur 1.4 et 1.5, la page
derrière le menu est entièrement masquée (zone déjà accordée, étendue aux côtés et au bas de la feuille, que la page
découvre maintenant) ; sur 8.4 téléphone bas, le champ e-mail est masqué (texte posé un pixel plus haut, placement
sous-pixel ; même texte, même boîte, 0 écart une fois recalé). Les 16 px et la page immobile y sont mesurés sur la page
servie, par `ecran-fixe.verif.mjs` et `accueil.verif.mjs`.

## 5. Ce qui reste, pour l'étape 2 (et une décision de Matteo)

### 5.1 Flous et grain : le coût mesuré du décor

Les halos flous de l'accueil et de la barre latérale (`filter: blur` de 24 à 90 px) et le grain (`feTurbulence` en
`mix-blend-mode: overlay`, sur l'accueil, la barre latérale et le menu) sont les premiers postes de coût mesurés
(section 2). Proposition : les remplacer par des images pré-calculées de même rendu (dégradés radiaux, grain en tuile).
**Cela change des pixels par rapport à l'atelier** : décision de Matteo, et recette sur iPhone avant/après.

### 5.2 Écarts prod / prototype (charte du mouvement, tableau du prototype l. 970-1006)

| Moment de la charte | Prod au 16/10 |
|---|---|
| Appui : échelle 0,97, 100 ms | absent |
| Barre latérale repliée : glisse de 24 px et s'efface, la colonne se referme, mini-barre à mi-course (320 ms) | absent : saut sec (CLS 0,40) |
| Menu ouvert (téléphone) | posé ; recul de la page retiré sur décision (3.3) |
| Feuille glissée vers le bas | posée pour le menu (3.3) ; pas pour la fiche ni Signaler |
| Historique en cartes : chaque carte s'aimante au bord | absent (glissé libre) |
| Prénom ajouté, retour sur l'accueil | absent |
| Calendrier vide : frise qui s'efface, cartes qui prennent sa place | absent |
| Question envoyée, Claire réfléchit, étapes, arrivée de la réponse | posés (lots 1b et mouvement) |
| Formation gardée : marque-page qui se remplit avec un rebond | absent |
| Fiche ouverte : depuis la droite (ordinateur), du bas (téléphone) | absent : la fiche apparaît d'un coup |
| Graphiques de la fiche qui se remplissent | absent |
| Carte agrandie | posée (F3) |
| Transitions entre pages | fondu croisé de 100 et 150 ms (décision Matteo 12825) ; à-coup de 50 ms au départ (section 2) |

Hors charte, retours de Matteo pour l'étape 2 et 3 : rythme des animations de Claire (« saccadé ou trop rapide »),
logo à la même place barre ouverte ou fermée, animation propre à chaque icône au survol (souris seulement, la charte
l'interdit au toucher).

## 6. Protocole de recette sur l'iPhone de Matteo (Safari)

Sur l'aperçu Vercel de la PR, puis sur la prod après fusion. Pour chaque scénario : une note de 1 à 5 de fluidité
ressentie, et une capture ou un enregistrement d'écran si quelque chose accroche. Mêmes scénarios à chaque recette, pour
comparer d'une fois à l'autre.

- **R1 Bord à bord** : accueil, puis Échéances. Plus de marge crème autour du bloc vert ? La barre de Safari en haut et
  en bas prend-elle la couleur de la page (vert sur l'accueil, papier ailleurs) ?
- **R2 Écran fixe** : Réglages, toucher le champ Prénom, taper une lettre, revenir. Puis Rendez-vous, toucher le champ
  e-mail. Dans chaque page, glisser le doigt en diagonale : la page bouge-t-elle de côté ? Les cartes de Mes
  possibilités et d'Échéances bougent-elles encore au défilement ?
- **R3 Menu** : l'ouvrir ; le ranger en glissant vers le bas, lentement puis d'un geste vif ; le lâcher à mi-course
  (il doit revenir) ; glisser la rangée « Vos questions » de côté (le menu ne doit pas bouger). L'ouverture accroche-t-elle
  encore ?
- **R4 Envoi** : poser une question depuis l'accueil. « Claire lit votre question » apparaît-il tout de suite ?
- **R5 Défilement** : une longue réponse de conversation, Mes possibilités, Échéances : note de fluidité de chacun.
- **R6 Ordinateur** : « Bonjour Matteo. » avec la majuscule.

## 7. Rejouer

Depuis la racine, après `next build` et `next start -p 4410` :

```
node verify/clairiere/ecran-fixe.verif.mjs            # VK_TEMOIN=deborde | police
node verify/clairiere/menu-glisse.verif.mjs
node verify/clairiere/attente.verif.mjs
node verify/clairiere/accueil.verif.mjs ; node verify/clairiere/fiche-tel.verif.mjs
SORTIE=<dossier> [NAVIGATEUR=webkit] [VARIANTES=base,sans-flou,...] node verify/clairiere/fluidite.mesure.mjs
CIBLE=site VK_BASE_URL=http://localhost:4410 VK_TEST_DIR=$PWD/verify/clairiere \
  ~/projets/.claude/verify-kit/node_modules/.bin/playwright test --config ~/projets/.claude/verify-kit/visual.config.mjs --retries=0
```

Témoins de version : les mêmes harnais avec `BASE` sur une copie de main construite à part
(`git archive 2c18ffe | tar -x -C <dossier>`).

## 8. Résultats de la vérification (16/10, branche fix/clairiere-fluidite-etape1)

- Porte statique : tsc sans erreur ; eslint 0 erreur (4 avertissements, tous dans des fichiers non touchés) ; vitest
  311 sur 311 (38 fichiers) ; `next build` réussi.
- Nouveaux harnais : `ecran-fixe` 116 sur 116, `menu-glisse` 14 sur 14, `attente` 24 sur 24 ; témoins de version
  rouges sur main (10, 6 et 8 échecs) et leviers rouges (`ecran-fixe` : 20 et 16).
- Harnais existants, en régression : accueil 31, avis 20, carte-agrandie 19, conversation-a11y 20,
  conversation-mouvement 20, conversation-suite 10, coquille 32, défilement 3, échéances 32, fiche-défile 15, fiche-tel
  28, menu-tel 4, pannes 97, possibilités 45, réglages 41, rendez-vous 32, transitions 252 (Chromium et Firefox),
  vos-questions 10 : tous verts. Transitions sous WebKit : 124 sur 126, 2 rouges identiques sur main (avis pendant
  une transition, BACKLOG).
- Conformité au pixel près : 71 sur 71 en un passage ; `derivation.verif.mjs` 140 sur 140 ; garde du bord à bord rouge
  sur main pour les 37 écrans du téléphone, levier de luminosité rouge sur les 37.
- Oracle vision (planches avant / après, `_orientai-ref/clairiere-fluidite-2026-10-16/planche-*.png`, vidéos
  `videos/avant-apres-menu.mp4` et `avant-apres-envoi.mp4`) : passe ; bord à bord sur les 6 écrans du téléphone, page
  en place sous le menu, « Bonjour Matteo. » aux deux tailles, ordinateur inchangé par ailleurs.

## 9. Étape 2a : décor pré-calculé (17/10)

Ordre Jarvis 2026-10-16-2355, décision de Matteo 12954 (section 5.1). Branche `feat/clairiere-fluidite-2a`, sur main
586f68b. Mesures brutes, captures et vidéos : `~/projets/_orientai-ref/clairiere-fluidite-2a-2026-10-17/` ; sorties
recopiées dans `mesures/2a-*`.

### 9.1 Ce qui change

- **Six halos flous** (`filter: blur` de 16 à 90 px : accueil ordinateur et téléphone, deux chacun ; bas de la
  conversation, ordinateur et téléphone) deviennent des images, rendues une fois par Chromium depuis le style de l'atelier
  recopié tel quel, dans une boîte élargie de 3 fois le flou de chaque côté (`public/clairiere/decor/halo-*.png`).
  Échelle 0,5 pixel par px CSS, sauf le halo doré de l'accueil ordinateur, à 1 (à 0,5 il dépassait le seuil de 2 niveaux
  sur 1 à 2 pixels par écran).
- **Le grain** (filtre SVG `feTurbulence`, recalculé à chaque peinture) devient une tuile de 128 px CSS (échelle 2) du
  même filtre, raccordée (`stitchTiles` sur la région exacte de la tuile), toujours en `mix-blend-mode: overlay` à
  l'opacité de l'atelier : accueil, barre latérale, menu du téléphone.
- **Les suggestions de l'accueil (ordinateur)** perdent leur `backdrop-filter: blur(6px)`, dont le seul effet était
  d'adoucir le grain sous elles.
- **Source unique** : `src/lib/clairiere/decor.json` ; composants `Halo` et `Grain` (`src/components/clairiere/Decor.tsx`) ;
  générateur `scripts/refonte-clairiere/decor-precalcule.mjs`, déterministe (deux passes : images identiques à l'octet),
  qui écrit aussi les déclarations d'écart (`verify/clairiere/ecarts-communs-decor.json`, écrans relevés dans l'atelier).
- Poids : 337 Ko pour les sept images (grain 117 Ko, servi partout où il y a du vert ; halos de 18 à 78 Ko). Une page en
  charge au plus trois : l'accueil ordinateur, 240 Ko au premier chargement, puis en cache.
- **Défaut trouvé en route, corrigé** : la boîte de l'image, plus grande que celle du halo, prenait les clics du bas de la
  conversation (garde « .aide attendu sous le point » de 3.3 téléphone, rouge sur la première version) ; les halos sont
  maintenant en `pointer-events: none`. Le halo flou de main prenait déjà les clics sur les 90 px du bas de la
  conversation, sous le champ.

### 9.2 Avant / après (main 586f68b contre 2a, même session, passes alternées)

Mêmes instruments que l'étape 1 (`fluidite.mesure.mjs`), WebKit 3 passes de chaque, Chromium 2. Le témoin nu reste à 60
images/s des deux côtés.

| Scène | Mesure | main | 2a |
|---|---|---|---|
| Menu du téléphone, ouvrir puis fermer (WebKit) | pire image | 553, 1 342, 563 ms | 247, 214, 186 ms |
| | images/s | 8, 3, 8 | 29, 33, 36 |
| Barre latérale, replier puis rouvrir (WebKit) | pire image | 256, 272, 243 ms | 87, 96, 90 ms |
| | images/s | 45 | 57 |
| Conversation au téléphone, défilement (WebKit) | images/s | 43, 24, 44 | 54, 53, 55 |
| | images au-delà de 20 ms | 72, 65, 72 % | 11, 26, 11 % |
| Conversation à l'ordinateur (WebKit) | images/s | 36, 35, 36 | 38, 38, 39 |
| Navigation entre pages, ordinateur (WebKit) | p95 | 109, 107, 100 ms | 76, 77, 74 ms |
| Mes possibilités (WebKit) | images/s | 44-45 ordi., 58-59 tél. | inchangé |
| Menu du téléphone (Chromium, x4) | tramage | 115, 114 ms | 62, 63 ms |
| Barre latérale (Chromium) | tramage | 96, 103 ms | 36, 32 ms |
| Navigation (Chromium) | tramage | 73, 73 ms | 59, 56 ms |

Ce que 2a ne change pas, mesuré : le CLS de 0,40 du repli de la barre latérale (saut sec, 2b), l'image de 50 ms au départ
d'une navigation sous Chromium (2b), Mes possibilités sous WebKit (cause toujours non trouvée).

**Ce qui reste du gel du menu sous WebKit (150 à 196 ms), attribué** (`mesures/2a-webkit-attribution-menu.txt`, deux
passes) : ni le grain, ni les mélanges, ni un flou (variantes sans effet). **Les ombres** : 71 à 78 ms sans aucune ombre ;
105 à 114 ms sans la seule ombre de la feuille (`0 -16px 50px`), 173 à 186 ms sans celles de la page d'accueil. Promouvoir
la feuille ou le voile en calque (`will-change`) n'y change rien de net. Les ombres ne sont pas dans la décision 12954 :
les pré-calculer aussi changerait des pixels de l'atelier (même méthode, même déclaration) ; **décision de Matteo**, au
BACKLOG.

### 9.3 Écart à l'atelier, écran par écran

La conformité compare le site à l'atelier **dérivé** : les mêmes images posées dans l'atelier (déclarations
`decor-*`, écrans tirés de l'atelier par le générateur). Elle reste au pixel près : 71 écrans sur 71. Ce que la dérivation
change à l'atelier lui-même, c'est-à-dire l'écart réel entre le flou rendu en direct et l'image, est mesuré par
`verify/clairiere/decor.verif.mjs` sur les 56 écrans concernés :

- **halos** : au plus 2 niveaux sur 255 par canal sur les 44 écrans à halo au DPR 2 (celui des références ; 133 contrôles
  sur 133). Au DPR 3 (celui de l'iPhone), deux passes complètes à 132 sur 133 : un écran rouge par passe, jamais le même
  (passe 1 : Pan-2-connexion-perdue-tel, 4 pixels à 6 niveaux ; passe 2 : Cas-2-aide-fort-ordi, 24 pixels à 50 niveaux),
  et 0 pixel au-delà du seuil en 4 passes ciblées sur le premier et 3 sur le second. **Intermittent, non attribué.** Seul
  indice mesuré : avant le correctif de l'instrument ci-dessous, des écarts de cette forme étaient sur des icônes SVG de
  la barre latérale, loin des halos ;
- **suggestions** : 6 à 7 niveaux sur 5 176 à 5 568 pixels (DPR 2) par écran d'accueil ordinateur : le grain apparaît
  sous la suggestion au lieu d'y être adouci ;
- **grain** : le bruit de la tuile n'est pas le même tirage que celui de l'atelier ; comparé sur sa seule contribution
  (rendu avec grain moins rendu sans), même moyenne au millième de niveau près et même énergie (rapport 0,998 à 0,999).

Leviers (règle 9) : `VK_TEMOIN=halo-decale` (images décalées de 3 px) rougit sur 43 des 44 écrans à halo ; il reste
vert sur Pan-5-signaler-ordi (écart max 2), cause non établie ; `VK_TEMOIN=grain-absent` rougit sur les 44 surfaces à
grain (énergie 0). Deux défauts de l'instrument trouvés en route et corrigés : une première mesure du grain portait sur
la luminance de tout le rendu, dominée par le texte (le levier faisait MONTER l'énergie) ; et le rendu de l'atelier original ne passait pas par le même
chemin que le rendu dérivé (au DPR 3, une vingtaine de pixels d'icônes SVG différaient de 50 niveaux avec une dérivation
**vide**).

| Écran | Halos (niveaux sur 255) | Suggestions sans flou d'arrière-plan | Grain (énergie tuile / atelier) |
|---|---|---|---|
| Dir-1-matiere | max 2 | 6 niv., 5 176 px | 0,998, 0,999 |
| Home-1-tel-d1 | max 2 | - | 0,999 |
| Home-1d-menu-tel-feuille-verte | - | - | 0,999 |
| Home-1b-sans-menu-ordi | max 2 | 7 niv., 5 568 px | 0,999 |
| Home-2-menu-tel-retour | - | - | 0,999 |
| Home-1c-calendrier-vide-ordi | max 2 | 6 niv., 5 176 px | 0,998, 0,999 |
| Home-1c-calendrier-vide-tel | max 2 | - | 0,999 |
| Home-2-retour-ordi | max 2 | 6 niv., 5 176 px | 0,998, 0,999 |
| Home-2-retour-tel | max 2 | - | 0,999 |
| Home-3-rdv-ordi | max 2 | 6 niv., 5 176 px | 0,998, 0,999 |
| Home-3-rdv-tel | max 2 | - | 0,999 |
| Home-4-recherche-ordi | max 2 | 6 niv., 5 176 px | 0,998, 0,999 |
| Conv-1-attente-ordi | max 2 | - | 0,998 |
| Conv-1-attente-tel | max 2 | - | - |
| Conv-2C-reponse-ordi | max 2 | - | 0,998 |
| Conv-2C-reponse-tel | max 2 | - | - |
| Conv-3-formations-ordi | max 2 | - | 0,998 |
| Conv-3-formations-tel | max 2 | - | - |
| Ver-1-ouvert-ordi | max 2 | - | 0,998 |
| Ver-1-ouvert-tel | max 2 | - | - |
| Ver-2-absence-ordi | max 2 | - | 0,998 |
| Ver-2-absence-tel | max 2 | - | - |
| Cas-1-crise-ordi | max 2 | - | 0,998 |
| Cas-1-crise-tel | max 2 | - | - |
| Cas-2-aide-fort-ordi | max 2 | - | 0,998 |
| Cas-2-aide-fort-tel | max 2 | - | - |
| Cas-3-aide-leger-ordi | max 2 | - | 0,998 |
| Cas-3-aide-leger-tel | max 2 | - | - |
| Cas-4-phrase-douce-ordi | max 2 | - | 0,998 |
| Cas-4-phrase-douce-tel | max 2 | - | - |
| Cas-5-hors-sujet-ordi | max 2 | - | 0,998 |
| Cas-5-hors-sujet-tel | max 2 | - | - |
| Pan-1-reponse-incomplete-ordi | max 2 | - | 0,998 |
| Pan-1-reponse-incomplete-tel | max 2 | - | - |
| Pan-2-connexion-perdue-ordi | max 2 | - | 0,998 |
| Pan-2-connexion-perdue-tel | max 2 | - | - |
| Pan-3-claire-indisponible-ordi | max 2 | - | 0,998 |
| Pan-3-claire-indisponible-tel | max 2 | - | - |
| Pan-4-reponse-arretee-ordi | max 2 | - | 0,998 |
| Pan-4-reponse-arretee-tel | max 2 | - | - |
| Pan-5-signaler-ordi | max 2 | - | 0,999 |
| Pan-6-signale-ordi | max 2 | - | 0,998 |
| Pan-6-signale-tel | max 2 | - | - |
| Pos-1-parcours-ordi | - | - | 0,998 |
| Pos-2-vide-ordi | - | - | 0,998 |
| Pos-3-une-ordi | - | - | 0,998 |
| Conv-5-fiche-ordi | max 2 | - | - |
| Ech-1-annee-ordi | - | - | 0,998 |
| Ech-2-coche-ordi | - | - | 0,998 |
| Ech-3-bas-ordi | - | - | 0,998 |
| Reg-1-page-ordi | - | - | 0,998 |
| Reg-2-effacer-ordi | - | - | 0,999 |
| Rdv-4-equipe-ordi | - | - | 0,998 |
| Rdv-5-equipe-confirme-ordi | - | - | 0,998 |
| Reg-3-tres-grand-ordi | max 2 | - | 0,998 |
| Reg-3-tres-grand-tel | max 2 | - | - |
Témoins de dérivation (`derivation.verif.mjs`) : 334 sur 334. Ils ont refusé deux déclarations qui ne changeaient aucun
pixel comparé : le halo de conversation sous la fiche et sous Signaler au téléphone (2.4 et 4.5), retirés du motif. Les
écrans que seul le décor dérive n'ont pas d'essentiel visible : leur retrait de trop porte sur les textes et boutons.

### 9.4 Recette sur l'iPhone (Safari), en plus de R1 à R6

- **R7 Menu** : l'ouvrir et le fermer cinq fois. Accroche-t-il encore, moins, plus du tout ?
- **R8 Accueil** : le halo doré et le grain de l'accueil sont-ils les mêmes qu'avant (à l'œil, capture si doute) ?
- **R9 Conversation** : défiler une longue réponse : note de fluidité, à comparer à R5.

### 9.5 Vérification (verify-kit v2, 17/10)

- Porte statique : tsc sans erreur ; eslint 0 erreur (5 avertissements, tous dans des fichiers non touchés) ; vitest 311
  sur 311 (38 fichiers) ; `next build` réussi.
- Conformité au pixel près : 71 sur 71 contre l'atelier dérivé ; `derivation.verif.mjs` 334 sur 334 ; `decor.verif.mjs`
  et ses leviers : section 9.3. Références : 0 originale changée sur 71, 58 dérivées ou masquées réécrites (les écrans
  qui portent un élément de décor, et eux seuls).
- Harnais en régression : accueil 31, attente 24, avis 20, carte-agrandie 19, conversation-a11y 20,
  conversation-mouvement 20, conversation-suite 10, coquille 32, défilement 3, échéances 32, écran-fixe 116, fiche-défile
  15, fiche-tel 28, menu-glisse 14, menu-tel 4, pannes 97, possibilités 45, réglages 41, rendez-vous 32, vos-questions 10,
  transitions 126 (Chromium) et 126 (Firefox) : tous verts. Un premier passage de transitions s'est arrêté sous Firefox
  sur une attente de 30 s (carte de formation jamais visible) ; rejoué sous Firefox sur main et sur 2a : 126 sur 126 des
  deux côtés, non reproduit.
- Oracle vision (`captures-2a/planche-atelier-site-*.png`, atelier au flou en direct contre site 2a : accueil, menu et
  conversation, ordinateur et téléphone) : pass, score 0,95. Halos et grain indiscernables à l'œil ; les autres
  différences visibles (exposants, page sous le menu, bord à bord) sont les écarts déjà déclarés des lots précédents.
- Vidéos WebKit avant / après (`_orientai-ref/clairiere-fluidite-2a-2026-10-17/videos/`, script
  `scripts/refonte-clairiere/videos-fluidite.mjs`) : menu du téléphone, barre latérale, accueil ordinateur et téléphone.
  À 1,5 s de la barre latérale, main a encore la barre ouverte quand 2a l'a repliée.

### 9.6 Rejouer

```
node scripts/refonte-clairiere/decor-precalcule.mjs        # images + ecarts-communs-decor.json
node verify/clairiere/references.mjs [--manifeste references-lot<N>.json] --accepter-nouvelle-empreinte <écrans>
DPR=2|3 [VK_TEMOIN=halo-decale|grain-absent] node verify/clairiere/decor.verif.mjs
AVANT=<main> APRES=<branche> SORTIE=<dossier> node scripts/refonte-clairiere/videos-fluidite.mjs
```

`--accepter-nouvelle-empreinte` accepte aussi une originale changée : après coup, vérifier que seules les dérivées et
les masquées ont bougé (17/10 : 0 originale changée sur 71).

## 10. Recette iPhone de 2a (17/10) : menu recouvert, bandes de Safari

Recette de Matteo sur l'aperçu de #108, iPhone 16e, Safari (Telegram 12970-12973, ordre 2026-10-17-1220) : « c'est
déjà plus fluide », menu « mieux, accroche beaucoup moins ». Deux défauts, corrigés ici. Captures de Matteo :
`~/projets/_orientai-ref/retours-matteo-2026-10-17/`.

### 10.1 Le menu passe sous des éléments de la page

Constat (iphone-2a-1, 2a-2) : sur Rendez-vous, la barre fixe « Lundi 19 octobre, 18 h 30 / Réserver » passe au-dessus
de la feuille ; sur Échéances, « Ouvrir Parcoursup » et « C'est fait ».

Cause, mesurée : la page du téléphone (`[data-page-tel]`) n'est pas un contexte d'empilement. Ses éléments à z-index
(barre de Rendez-vous à 4, enfants de Prochaine étape et en-têtes des pages à 1) se rangent donc avec le menu et son
voile, posés après elle sans z-index, et passent devant. Jusqu'au 16/10, le recul de la page sous le menu (transform)
créait ce contexte par effet de bord ; son retrait (section 3.3, main 586f68b) l'a supprimé. **Le défaut est en prod
depuis 586f68b** : la garde, jouée en lecture seule sur orientai-platform.fr (Chromium, WebKit y est arrêté par la
protection anti-bot), y rend 9 échecs, les mêmes que sur 2a avant correctif sous WebKit. Elle trouve aussi ce que les
captures ne montraient pas : les en-têtes de Rendez-vous, Échéances, Réglages et de la recherche passaient au-dessus
du voile (non assombris).

Correctif : `isolation: isolate` sur `[data-page-tel]` (`coquille.css`). Aucun effet visuel ; contrairement à
transform, isolation ne fait pas de la page le bloc conteneur des éléments fixes (l'avis, `position: fixed`, reste en
place : avis.verif.mjs vert).

Garde : `verify/clairiere/menu-dessus.verif.mjs`. Sur 10 pages du téléphone (accueil, recherche, conversation, Mes
possibilités, Échéances haut et bas, Réglages, Rendez-vous haut et bas avec la barre, accessibilité) et sur la fiche
formation : feuille immobile, `elementFromPoint` sur une grille de 77 points de la feuille et de 85 à 170 points du
voile. Piège mesuré : la page sous la feuille est inerte, et `elementFromPoint` traverse un élément inerte comme s'il
n'était pas peint ; la première version était verte sur la version fautive (Rendez-vous : lien du menu rendu avec
inert, `<p>` de la barre « Réserver » sans). La sonde lève donc l'inertie le temps de la mesure, vérifie qu'il y en
avait une, et rétablit tout.

### 10.2 Bandes crème en haut et en bas (Safari 26)

Constat (iphone-2a-3, 2a-4) : sur l'accueil vert, bande crème dans la zone de l'heure et autour de la barre flottante
de Safari.

Comportement de Safari 26 sur iPhone, d'après les sources (recherche du 17/10) :
- theme-color n'agit plus en pratique : caniuse (https://caniuse.com/meta-theme-color) classe Safari iOS 26.0 à 26.6
  « Not supported » ; témoignages concordants (Ben Frain, 16/11/2025 ; grooovinger, 27/02/2026). Aucun texte d'Apple
  ne l'écrit, et les notes WebKit de Safari 26.0, 26.1, 26.2 n'en parlent pas : **abandon officiel non établi**.
- Safari peint ces zones d'après un élément fixed ou sticky collé au bord, sinon d'après le fond du document :
  WebKit, bug 301756, commentaire de Wenson Hsieh du 07/11/2025 (https://bugs.webkit.org/show_bug.cgi?id=301756).
  Les seuils de l'heuristique (distance au bord, largeur, hauteur) ne viennent que de rétro-ingénierie : **non
  établis**.
- viewport-fit=cover n'étend pas la page en haut ni en bas en portrait (bug 306465, Tim Horton, 19/08/2026,
  https://bugs.webkit.org/show_bug.cgi?id=306465) : `env(safe-area-inset-*)` ne permet pas de peindre sous les barres.
  Piste écartée.

Cause, mesurée sous WebKit (17/10) sur l'accueil, Échéances et Rendez-vous : html transparent, body crème (#F4F1E8,
`clairiere.css`, copie de l'atelier), aucun élément fixed ou sticky aux bords, donc un canevas crème partout.

Correctif (`coquille.css`, téléphone seul) : fond du document à #2A4631 sous l'accueil (moyenne des bords de l'accueil
relevés sur la capture : haut #34573F, bas #203524 ; une seule couleur possible pour les deux bords). Sous une feuille
ouverte, le voile rgba(15,31,22,.42) est composé sur le canevas : #1F3626 sur l'accueil, #949990 ailleurs ; sans cela,
la bande resterait claire au-dessus d'une page assombrie (iphone-2a-4). Sélection par `:has`, sans script : juste dès
le rendu serveur et à chaque navigation. L'ordinateur ne change pas.

Garde : `verify/clairiere/fond-document.verif.mjs` : couleur du canevas sur 6 pages, menu fermé puis ouvert ;
navigation sans rechargement accueil -> Échéances -> accueil par le menu ; aucun élément fixe collé aux bords ;
ordinateur inchangé. Rouge sur 2a avant correctif (8 échecs), vert après sous WebKit, Chromium et Firefox.

Parcours demandé par Matteo (Telegram 12980 : les bandes suivent le fond de chaque page, dynamiquement), ajouté à la
même garde : question posée depuis l'accueil (flux du moteur doublé), relevé à chaque image du passage accueil ->
conversation, menu sur la conversation, retour à l'accueil par « Nouvelle question », menu sur l'accueil. Sous WebKit,
le canevas suit la page présente dans le DOM sur les 37 images relevées ; il passe au crème à 637 ms après l'envoi,
quand l'accueil quitte le DOM, pendant la transition de page (de 200 à 2 058 ms). Pendant une transition, l'écran
montre des instantanés : la bande change donc au moment où la nouvelle page est posée, pas à la fin du fondu.

Compromis à juger sur l'iPhone : une seule couleur de fond pour deux bords qui n'ont pas la même. La bande du bas
(#2A4631) est un peu plus claire que le bas de l'accueil (#203524), celle du haut un peu plus sombre que l'en-tête
(#34573F) ; visible sur la planche `captures-recette-2a/planche-accueil.png` (bandes simulées). Si la jointure gêne
sur le vrai Safari, option : deux éléments fixes collés aux bords, chacun de la couleur de son bord, que Safari
échantillonnerait séparément (témoignages seulement, seuils non établis ; ajoutent quelques pixels sur l'atelier).

**Ce qui reste invérifiable sans iPhone** : ce que Safari peint réellement. La garde mesure ce que Safari lit, pas ce
qu'il en fait (Playwright WebKit n'a pas l'habillage de Safari). Deux risques signalés par les sources, non mesurés :
la teinte peut ne pas suivre une navigation sans rechargement (bug 305546, régression 26.2, correctif non fusionné au
01/06/2026 ; témoignage du forum Lay Theme, iOS 26.5.2) ; Safari peut lisser ou éclaircir la couleur sous la barre
flottante (Liquid Glass). D'où R10 et R11.

### 10.3 Recette sur l'iPhone, en plus de R7 à R9

- **R10 Menu au-dessus** : ouvrir le menu sur Rendez-vous (après avoir choisi un créneau), Échéances, Réglages, Mes
  possibilités, une conversation. Rien de la page ne doit passer au-dessus de la feuille, et toute la page doit être
  assombrie, en-tête compris.
- **R11 Bandes** : accueil, menu fermé puis ouvert : la zone de l'heure et celle de la barre du bas sont-elles vertes ?
  Puis aller sur Échéances par le menu, et revenir à l'accueil par « Nouvelle question » : les bandes suivent-elles
  (crème sur Échéances, vertes à l'accueil) ? Noter la version d'iOS (Réglages, Général, Informations).

### 10.4 Vérification (verify-kit v2, 17/10, branche feat/clairiere-fluidite-2a)

- Porte statique : tsc sans erreur ; eslint 0 erreur (5 avertissements, aucun dans les fichiers touchés) ; vitest 311
  sur 311 ; `next build` réussi.
- Nouvelles gardes : `menu-dessus` 44 sur 44 (WebKit, Chromium, Firefox), rouge sur la prod 586f68b (9) et sur 2a
  avant correctif (9) ; `fond-document` 32 sur 32 (WebKit ; 23 sur 23 sans le parcours sous Chromium et Firefox), rouge
  sur 2a avant correctif (8).
- Harnais en régression : accueil 31, attente 24, avis 20, carte-agrandie 19, conversation-a11y 20,
  conversation-mouvement 20, conversation-suite 10, coquille 32, décor 133, défilement 3, échéances 32, écran-fixe 116,
  fiche-défile 15, fiche-tel 28, menu-glisse 14, menu-tel 4, pannes 97, possibilités 45, réglages 41, rendez-vous 32,
  vos-questions 10, transitions 252 : tous verts. attente a rendu un rouge de minutage dans la batterie complète
  (« Claire lit votre question » à 2 165 ms pour un budget de 2 000, machine chargée), vert rejoué seul.
- Conformité au pixel près : 71 sur 71. Références de 2a reconstruites dans ce worktree par `references.mjs` sur les 71
  écrans, sans `--accepter-nouvelle-empreinte` : toutes les empreintes égales à celles des manifestes commités.
  Piège : les manifestes de 2a portent des chemins absolus vers le worktree où 2a a été produite (`file:///…/wt-fluidite2/…`
  dans les retraits du décor) ; `references.mjs` les réécrit selon le worktree courant, empreintes inchangées. Remis
  à leur version commitée.
- Oracle vision (planches `captures-recette-2a/`, WebKit, 390 x 844, DPR 2, avant = 7ca5963 construite à part) :

```json
{
  "captures": ["captures-recette-2a/planche-rdv-menu.png", "captures-recette-2a/planche-echeances-menu.png",
               "captures-recette-2a/planche-accueil.png", "captures-recette-2a/planche-accueil-menu.png"],
  "reference": "captures iPhone de Matteo iphone-2a-1 à 2a-4 et intention de l'ordre 2026-10-17-1220",
  "score": 0.9,
  "verdict": "pass",
  "differences": [
    { "zone": "Rendez-vous, menu ouvert", "attendu": "feuille au-dessus de la barre Réserver, page entière voilée",
      "constate": "corrigé : barre sous la feuille, en-tête voilé", "gravite": "mineur" },
    { "zone": "Échéances, menu ouvert", "attendu": "C'est fait et Ouvrir Parcoursup sous la feuille",
      "constate": "corrigé", "gravite": "mineur" },
    { "zone": "Accueil, bandes simulées", "attendu": "vert continu jusqu'aux bords",
      "constate": "vert, jointure légère : bande du bas plus claire que le bas de page, haut plus sombre que l'en-tête",
      "gravite": "mineur" }
  ]
}
```

### 10.5 Rejouer

Depuis la racine, après `next build` et `next start -p 4410` :

```
node verify/clairiere/menu-dessus.verif.mjs       # NAVIGATEUR=webkit|chromium|firefox ; BASE=https://orientai-platform.fr (lecture seule)
node verify/clairiere/fond-document.verif.mjs     # NAVIGATEUR=...
BASE=<serveur> SORTIE=<dossier> node docs/refonte-clairiere/fluidite/captures-recette-2a/captures.mjs
AVANT=<dossier> APRES=<dossier> CAS=accueil BANDES=1 SORTIE=<png> node docs/refonte-clairiere/fluidite/captures-recette-2a/planche.mjs
```

Version fautive à part : `git archive 7ca5963 | tar -x -C <dossier>`, puis `CI=1 pnpm install --frozen-lockfile
--offline` (Turbopack refuse un `node_modules` en lien qui sort du dossier).

## 11. Étape 2b-a : barre latérale qui glisse, logo (17/10, ordinateur)

**Les sections 11.1 à 11.5 décrivent la première livraison (transition de vue). Après le retour de Matteo du 17/10
(13002), la barre s'anime en largeur et le logo est aligné au pixel : section 11.6, qui fait foi.**

Ordre Jarvis 2026-10-17-1325. Retour de Matteo du 16/10 : « travailler la transition ouverture/fermeture sidebar, il
faut que ça soit beaucoup plus fluide et moderne, et il y a quelque chose à faire avec le logo qui est à la même
position entre sidebar ouverte/fermée ». Branche `feat/clairiere-fluidite-2b`, remise à niveau par un merge de main
e38e448 (923db65, annoncé avant, sans réécriture).

**Décision Matteo 12995 (17/10), appliquée à tout ce lot** : plus aucune passe WebKit, et pas de vérification du
téléphone. Tout ce qui suit est mesuré sous Chromium (et Firefox pour les transitions entre pages). Le téléphone n'est
**pas vérifié** dans ce lot ; la liste des harnais à rejouer est au BACKLOG. Cause : sous WebKit sans écran,
`document.getAnimations()` appelé pendant une transition de vue fait planter WPEWebProcess (5 sur 5 avec la lecture,
0 sur 6 sans, repli de la barre), et un tel plantage a précédé de quelques secondes chacun des trois arrêts de WSL du
17/10 (journalctl, relevé par Jarvis ; corrélation 3 sur 3, causalité non prouvée).

### 11.1 Le mouvement

Une transition de vue (`document.startViewTransition`, Coquille.tsx `basculerRepli`, scène « barre » dans
coquille.css). La colonne de la barre reste montée et se masque (`.cq-barre[data-repliee]`), même rendu que la barre
démontée d'avant. Animer la largeur de la colonne, comme le prototype, a été mesuré à 22-33 i/s sous WebKit (17/10,
avant la décision 12995) : chaque image recalculait la page.

- **Repli** : la barre glisse de 24 px vers son bord et s'efface (320 ms tiroir, opacité 240 ms sortie), sous le contenu.
  Le contenu, dans sa mise en page finale (large), glisse de sa place à la nouvelle, ancré à gauche ; le héros de
  l'accueil a son propre groupe, ancré au centre, pour que le texte se recentre sans saut. La mini-barre arrive à
  mi-course (240 ms, retard 144 ms = 320 x 0,45).
- **Dépli** : le chemin inverse. Deux défauts vus sur la vidéo Chromium du 17/10 et corrigés (89d5a1f) : la barre,
  absente de l'état de départ, était empilée au-dessus du contenu (contenu passé en `z-index: 1`) ; l'image étroite
  dans une boîte encore large faisait sauter le bord droit des panneaux de 264 px. Au dépli, c'est donc l'image de
  départ (large) qui glisse vers la droite sous le bord droit fixe, puis un fondu de 100 ms vers la mise en page finale.
  Ce fondu dédouble brièvement le texte de la frise d'Échéances, dont les colonnes changent de largeur (planche
  `captures-2b-a/planche-barre-ordi-echeances-depli.png`, images 8 et 9 du ralenti).
- **Mouvement réduit** : fondus seuls (charte : « Fondu »), le contenu change d'un coup.
- Toutes les durées et courbes viennent des jetons de `mouvement.css` (source unique, 26727e9, contrôlée par
  `mouvement.test.ts`). La charte du prototype n'a **aucun ressort** : son seul « rebond » est celui du marque-page
  (morceau 4), sans valeur chiffrée ; il n'y a donc rien de plus à poser dans la source unique.
- À signaler : 26727e9, dans cette branche, a aussi passé les transitions entre pages aux valeurs de la charte (entrée
  240 ms, sortie 180 ms) au lieu de 150 et 100 ms, sur le retour de Matteo du 16/10 au soir (« transitions assez
  brusques »). C'est le terrain du morceau 2 ; c'est dans cette PR.

### 11.2 Le logo : proposition

Mesure (Chromium, 1280 x 800, 17/10) : barre ouverte, le lockup est en (32, 37), 117 x 27 ; barre repliée, le symbole
de la mini-barre est en (38, 40), 26 x 26. Le symbole est donc **quasiment à la même place** dans les deux états (6 et
3 px d'écart) : c'est ce qu'a vu Matteo. Mouvement retenu : le symbole ne part pas avec la barre, il reste en place et
glisse de ces quelques pixels ; le mot « Clairière » se replie dans le symbole (le lockup et le symbole forment une
paire de la transition, `logo`, découpée à gauche) ; au dépli, le mot se déplie depuis le symbole. Sur l'accueil et la
conversation, les deux pages dont la barre repliée porte le symbole. La conversation n'est pas mesurée (même code).

Sur Échéances, Mes possibilités, Rendez-vous et Réglages, la barre repliée n'a pas de symbole (bouton dans le titre,
comme l'atelier) : le logo y part avec la barre. Proposition à Matteo : poser le symbole devant le titre de ces pages,
pour que le logo glisse partout pareil. Cela change des écrans de l'atelier : décision de Matteo (BACKLOG).

### 11.3 Mesures (Chromium sans écran, ordinateur, même session)

| Scène | i/s | p95 | > 20 ms | tâches longues | CLS navigateur / brut |
|---|---|---|---|---|---|
| Barre, main e38e448 (saut sec, rien ne bouge) | 60 | 16,8 ms | 0 % | 0 | 0 / 0,40 |
| Barre, 2b-a | 46-47 | 33-50 ms | 24-28 % | 0 | 0 / 0,40 |
| Témoin : transitions entre pages, 2b-a | 58 | 16,8 ms | 3 % | 0 | 0 / 0 |
| Barre, 2b-a, sans l'animation de taille des groupes | 56 | 16,8 ms | 4 % | 0 | 0 / 0,40 |
| Barre, 2b-a, sans arrondi / sans découpe / sans fond | 42-48 | 33-50 ms | 23-32 % | 0 | 0 / 0,40 |

Lecture : aucun gel (0 tâche longue, pire image 50 ms). Le coût vient du redimensionnement des groupes de la transition
(contenu, héros, logo), retramé à chaque image ; l'instrument trame en logiciel, et les i/s sans écran sont un test de
fumée, pas un verdict (verify-kit, frontières). Le CLS brut reste à 0,40 parce que la page bascule d'un coup derrière la
transition ; le CLS des navigateurs, qui exclut les décalages qui suivent un geste, est à 0. Alternative mesurable si
le repli accroche sur l'ordinateur de Matteo : contenu en translation seule (groupe fixe), au prix d'un saut de 132 px
du texte du héros au départ. Sorties : `mesures/2b-a-*.json`.

### 11.4 Vérification (verify-kit v2, 17/10)

- Porte statique : tsc, lint, tests (vitest), build : 4 sur 4.
- `barre.verif.mjs`, Chromium : 48 sur 48, accueil et Échéances, deux sens, mouvement réduit compris (groupes, durées et
  courbes relevés à `ready`, aucun nom de transition au repos, état final identique au pixel près à la page posée sans
  animation, 0 erreur console). Levier `VK_TEMOIN=sans-noms` : 22 échecs (`mesures/2b-a-barre-verif-*.txt`).
- `coquille.verif.mjs` : 32 sur 32. `transitions.verif.mjs` : Chromium et Firefox, 252 sur 252 après correction de
  l'instrument (Firefox rend `calc(240ms * .75)` à 179,999984 : comparaison à la milliseconde arrondie ; 6 échecs sur 6
  avant, tous sur ce seul point).
- Régression visuelle (conformité, 71 écrans, Chromium, ordinateur et téléphone) : 71 sur 71.
- Oracle vision (planches `captures-2b-a/`, ralenti x4, une image toutes les 40 ms réelles) :

```json
{
  "captures": ["captures-2b-a/planche-barre-ordi-repli.png", "captures-2b-a/planche-barre-ordi-depli.png",
               "captures-2b-a/planche-barre-ordi-echeances-repli.png", "captures-2b-a/planche-barre-ordi-echeances-depli.png"],
  "reference": "prototype, tableau de la charte du mouvement (barre latérale repliée) ; retour de Matteo du 16/10",
  "score": 0.85,
  "verdict": "pass",
  "differences": [
    { "zone": "barre pendant son effacement", "attendu": "glisse et s'efface", "constate": "elle pâlit sur le fond crème avant de disparaître, conforme à la charte mais visible", "gravite": "mineur" },
    { "zone": "frise d'Échéances, fin du dépli", "attendu": "aucun dédoublement", "constate": "texte dédoublé pendant le fondu de 100 ms vers la mise en page finale", "gravite": "mineur" },
    { "zone": "logo, pages sans symbole barre repliée", "attendu": "logo qui glisse", "constate": "le logo part avec la barre (pas de symbole à rejoindre)", "gravite": "mineur" }
  ]
}
```

- Vidéos avant / après, Chromium, vitesse réelle et ralenti x4, accueil et Échéances :
  `~/projets/_orientai-ref/clairiere-fluidite-2b-a-2026-10-17/videos/`. Pas de vidéo WebKit (décision 12995).
- Non vérifié : téléphone (décision 12995), Safari, la conversation, la fluidité sur une vraie machine.

### 11.5 Rejouer

```
next build && next start -p 4410            # et main e38e448 construit à part sur 4411 (git archive)
BASE=http://localhost:4410 [VK_TEMOIN=sans-noms] node verify/clairiere/barre.verif.mjs
BASE=http://localhost:4410 SORTIE=<dossier> APPAREILS=ordi SCENES=barre \
  [VARIANTES=base,vt-sans-arrondi,vt-sans-decoupe,vt-sans-fond,vt-sans-taille] node verify/clairiere/fluidite.mesure.mjs
AVANT=http://localhost:4411 APRES=http://localhost:4410 SORTIE=<dossier> [LENT=4] SCENES=barre-ordi,barre-ordi-echeances \
  node scripts/refonte-clairiere/videos-fluidite.mjs
python3 docs/refonte-clairiere/fluidite/captures-2b-a/planches.py <dossier des vidéos> docs/refonte-clairiere/fluidite/captures-2b-a
```

### 11.6 Retour de Matteo sur #109 (17/10, 13002) : logo aligné, plus de réajustement

Verdict de Matteo sur la première livraison : « c'est beaucoup mieux ! », avec deux demandes. (1) Le symbole devant le
bouton du menu sur Échéances, Mes possibilités, Rendez-vous et Réglages, « réaligner bien comme il faut pour que ça soit
clean, vraiment c'est important » (capture : `_orientai-ref/retours-matteo-2026-10-17/ordi-2b-a-echeances.jpg`).
(2) « Quand on ouvre le menu, la page principale glitch un peu pour se réajuster ». Chromium seul (décision 12995).

**Le logo.** Mesure de départ (17/10, 1280 x 800), barre repliée : symbole de l'accueil en (38 ; 40), 26 px ; de la
conversation en (35 ; 37), 24 px ; aucun sur les 4 autres pages ; barre ouverte, symbole du lockup en (32 ; 36,5),
27 px. Référence unique retenue : celle du lockup, la seule qui tienne les deux demandes (le symbole ne bouge ni d'une
page à l'autre, ni au repli). Un seul symbole, posé par la coquille (`SymboleReplie`, position fixe) : il ne voyage pas
avec la page qui glisse et passe en fondu (100 ms) avec celui de la barre, au même endroit. Les pages lui gardent sa
place (`PlaceRepli`) ; bouton « Afficher le menu » en (71 ; 30), 40 px, sur la ligne du bouton « Replier le menu » de la
barre ouverte ; titre des 4 pages centré sur cette ligne (y 50), sous-titre de Rendez-vous aligné sous le titre.
Accueil et conversation bougent de 3 à 6 px par rapport à l'atelier (références dérivées, `ecarts-communs.json`).
`verify/clairiere/logo-alignement.verif.mjs` : 35 sur 35 sur les 6 pages, levier `VK_TEMOIN=decale` (2 px) rouge sur
les 6 ; planche `captures-2b-a/planche-alignement-logo.png` (repères rouges en x 32 et y 36,5).

**Le réajustement : cause mesurée.** Différence entre images successives dans la zone du contenu, vidéos ralenties x4
(`captures-2b-a/fin-de-mouvement.py`, « rebond » = image rapportée à la médiane des 4 précédentes). Transition de vue
(c6b6318) : rebonds de 2,1 à 39 sur les 8 gestes de deux passes (au dépli de l'accueil, après une descente à 2,0, un
pic à 26,7 : la mise en page étroite qui arrive d'un coup). Une transition de vue fige deux images ; la mise en page
d'arrivée (colonnes de la frise, cartes) ne peut venir que d'un coup ou par un fondu. Ce n'était pas réparable dans ce
mécanisme.

**Le correctif : la colonne s'anime en largeur** et la page se remet en page à chaque image (comme le prototype). Ce
choix avait été écarté sur une mesure WebKit (22-33 i/s) ; WebKit est hors périmètre (12995). Mesures Chromium :
- intervalles entre images pendant le geste (rAF, machine calme, charge environ 2) : 17 ms partout, 0 image au-delà de
  20 ms sur 8 gestes (accueil et Échéances, deux allers-retours), contre 7 à 10 sur 40 avec la transition de vue ;
- même minute, machine chargée (4,2 à 4,5, autre session en cours) : transition de vue, pire image 83 à 117 ms ; largeur
  animée, 17 à 67 ms (Échéances : 0 image au-delà de 20 ms sur 3 gestes sur 4) ;
- rebond (vidéos, deux passes) : 1,15 à 1,79 sur 7 gestes sur 8 ; le 8e (repli de l'accueil, passe 2, charge 3,9) finit
  par un tassement mesuré d'environ 1 px (l'écart entre les deux dernières images tombe de 3,0 à 1,46 en décalant d'un
  pixel) : la fin de la courbe tiroir, rattrapée d'un coup quand la dernière image arrive tôt. Résidu non éliminé
  (BACKLOG) ;
- délai entre l'appui et le premier mouvement de la colonne (ResizeObserver) : 29 à 83 ms, sous les 100 ms de la charte
  (le plus long au premier repli de la page).
Tout ce qui dépend de l'état de la barre suit la même course (320 ms tiroir) : largeur et gouttière de la colonne, place
du symbole, padding de l'en-tête, salutation et champ de l'accueil (atelier 1.2). Écart à la charte : la barre ne glisse
plus de 24 px (son symbole reste en place, 13002) ; elle est coupée par le bord de la colonne et s'efface (240 ms
sortie). Mouvement réduit : la mise en page change d'un coup, les fondus restent.

**Vérification (verify-kit v2, 17/10, tête bbd4a96 puis docs).**
- Porte statique : 4 sur 4 (tsc, lint, vitest, build).
- `barre.verif.mjs` réécrit : durées et courbes de la colonne et du fondu, barre hors d'atteinte au clavier repliée,
  largeur d'un coup en mouvement réduit, mise en page au repos identique avec et sans mouvement (élément par élément,
  98 et 270 éléments), images longues. Dernière passe : 33 sur 34, l'échec étant une image à 33 ms sur un geste sur 4
  sous une charge de 3,85 (`mesures/2b-a-13002-barre-verif.txt`). Leviers : `saut` rouge (8 échecs), `fin-decalee` rouge
  (221 écarts sur Échéances). Une comparaison au pixel a été écartée pour l'état final : l'anticrénelage des coins d'un
  panneau composité varie d'une passe à l'autre (1 puis 2 niveaux) sans rien de la mise en page.
- `logo-alignement.verif.mjs` 35 sur 35 ; `coquille.verif.mjs` 32 sur 32 ; `transitions.verif.mjs` 252 sur 252
  (Chromium, Firefox).
- Conformité visuelle : 71 sur 71. Chemin : une découpe permanente de la colonne coupait l'ombre de la barre et
  changeait l'anticrénelage de son contour (23 écrans rouges) : découpe seulement pendant le mouvement ; état de la
  fiche (2.4) qui attend la fin du repli ; fin de scène sur le `transitionend` de la largeur (le minuteur parti au clic
  finissait une image trop tôt) ; 1.2 et 2.4 en références dérivées (géométrie du symbole aligné) puis, pour 22 et
  2 pixels de 1 à 4 niveaux tous dans le carré du symbole (tramage du SVG de 27 px, même résultat posé en absolu), une
  zone déclarée avec garde (`.logo-coin` sous le point). Conteneur de l'en-tête de la conversation déclaré sans paire
  sur 3.3 et 3.4.
- Vidéos avant / après (transition de vue contre largeur animée), Chromium, vitesse réelle et ralenti x4 :
  `_orientai-ref/clairiere-fluidite-2b-a-2026-10-17/videos-13002/` et `videos-13002-passe2/`. Planches de fin de geste :
  `captures-2b-a/fin-*.png`.
- Oracle vision : planche d'alignement et planches de fin de geste lues ; pass. Écarts : tassement d'un pixel en fin de
  repli sous charge (1 geste sur 8) ; la barre pâlit en s'effaçant sur le fond crème (charte).
- Non vérifié : téléphone et Safari (décision 12995) ; WebKit avait mesuré la largeur animée à 22-33 i/s (BACKLOG) ;
  fluidité sur une vraie machine (l'ordinateur de Matteo fait foi).

Rejouer : `node verify/clairiere/logo-alignement.verif.mjs [SORTIE=<dossier>] [VK_TEMOIN=decale]` ;
`node verify/clairiere/barre.verif.mjs [VK_TEMOIN=saut|fin-decalee]` ; vidéos `LENT=4 AVANT=<transition de vue>
APRES=<branche> node scripts/refonte-clairiere/videos-fluidite.mjs` puis
`python3 docs/refonte-clairiere/fluidite/captures-2b-a/fin-de-mouvement.py <vidéos> <sortie>`.

## 12. Morceau 2 : transitions entre pages et rythme de Claire (17/10, ordinateur)

Ordre Jarvis 2026-10-17-1610. Retours de Matteo du 16/10 : « l'animation quand on pose une question ou que Claire
réfléchit est bien mais tout est un peu saccadé ou trop rapide » ; « les transitions entre pages sont aussi assez
brusques ». Chromium seul, ordinateur 1280 x 800 (décision 12995). Branche `feat/clairiere-rythme-claire`, partie de main
1edb1b4.

### 12.1 Instrument

`verify/clairiere/rythme.mesure.mjs` (relevé, pas verdict), résumé par `verify/clairiere/rythme.resume.py`.
- **Pages** : cinq navigations par la barre (Échéances, Mes possibilités, Rendez-vous, Réglages, accueil), après une
  première visite de chaque page. Depuis l'appui : début de la transition de vue, `ready`, fin ; intervalles entre images ;
  progression des images sortante et entrante à chaque image.
- **Claire** : question posée à l'accueil, moteur doublé avec les trames réelles de L-fiche (`fixtures/trames-L-fiche.json`,
  moteur de prod du 16/10) selon une cadence. À chaque image : étapes affichées (texte, en cours ou faite), symbole
  (position, opacité), réponse montrée, opacité de la première ligne.
- **Cadence du moteur, mesurée sans dépense** (traces v2f du 01/10, `~/projets/OrientIA/results/multiversion/
  2026-10-01_v2f_juge/v2f__gatef.jsonl`, 10 premiers tours) : un outil dure 0 à 48 ms. Le moteur envoie donc chaque étape
  avec sa fin, et les outils d'un même appel du modèle s'enchaînent sans attente (`src/v2/pipeline.py`, boucle sur
  `m.tool_calls`) ; filtre 0,52 à 1,08 s ; modèle et vérification 2,6 à 22 s. **Non mesuré** : comment un tour se découpe
  en appels du modèle. Cadence par défaut, un modèle : étapes 1 et 2 à 3 s, 3 et 4 à 6,5 s, réponse à 11 s.
- **Témoin sur le vrai Chrome de Matteo** (Windows, GPU Intel UHD, prod) : tenté, **inutilisable**. La fenêtre n'était pas
  à l'écran, Chrome bridait les images à une par seconde (intervalles de 1 017 ms), et la page s'est rechargée deux fois
  en cours de relevé. Rien n'en est tiré.
- Limite habituelle : Chromium sans écran, tramage logiciel. Les images par seconde comparent des versions entre elles ;
  la fluidité réelle se juge sur l'ordinateur de Matteo.

### 12.2 Diagnostic de l'existant (main 1edb1b4, 3 passes, charge 0,4 à 0,6)

Relevés : `mesures/rythme/main/` (`resume-main.txt`).

| Navigation | appui -> ready | à-coup de départ | images > 20 ms pendant | appui -> fin |
|---|---|---|---|---|
| vers Échéances | 50-55 ms | 33-50 ms | 3-4 sur 14 | 318-341 ms |
| vers Mes possibilités | 38-43 ms | 33 ms | 1-2 sur 17 | 314-330 ms |
| vers Rendez-vous | 37-39 ms | 33 ms | 1 sur 17 | 312 ms |
| vers Réglages | 36-42 ms | 33 ms | 2 sur 16 | 313-324 ms |
| vers l'accueil | 38-42 ms | 33 ms | 2-3 sur 15 | 311-332 ms |

**Saccadé**
1. Étapes en rafale : les étapes 1 et 2 apparaissent dans la même image ; la 1re n'est jamais vue en cours (elle arrive
   cochée), et le symbole traverse deux étapes en 240 ms (30 et 25 px par image, 3 passes sur 3).
2. « Claire lit votre question » remplacée par la 1re étape par démontage : la ligne tombe à l'opacité 0 puis revient en
   fondu (clignement ; opacité minimale 0 dans les 300 ms, 2 passes sur 2).
3. Passage accueil -> conversation : 8 à 9 images de 33 à 50 ms sur environ 460 ms (environ 30 i/s). Attribution
   (variantes, `mesures/rythme/variantes*`) : sans le flou 8-9, sans l'échelle 7-8, sans les deux 3-5, sans animer
   l'accueil sortant 2-3. Le coût est l'image entière de l'accueil animée avec un filtre ou une transformation, en tramage
   logiciel. **Non transposé** à l'ordinateur de Matteo (témoin réel inutilisable) : le flou de la charte n'est pas touché.
4. Entre pages : une image de 33 à 50 ms entre l'appui et la première image animée (capture des deux états), puis 1 à 4
   images de 33 ms pendant.

**Trop rapide**
5. Entre pages : sortant 180 ms en courbe douce (départ lent) et entrant 240 ms en courbe de sortie (départ vif), en même
   temps. Planche `captures-rythme/planche-pages-ordi-vers-mes-possibilites.png`, rangée du haut, 40 ms : les deux pages se
   superposent (titres « Échéances » et « Mes possibilités » l'un sur l'autre, « Rien de sauvegardé » sur le calendrier).
6. Arrivée : la dernière coche et le repli partent dans la même image (on ne voit jamais toutes les étapes cochées) ;
   650 ms entre le done et la réponse posée, après 4,5 s d'immobilité.

Observé une fois par lancement de serveur, cause non établie : la toute première navigation vers une conversation après
`next start` met la ligne de lecture à environ 1 s au lieu de 520 ms (main et branche). BACKLOG.

### 12.3 Corrections

- **Étapes une par une** (`src/lib/clairiere/rythme-etapes.ts`, branché dans `use-tour.ts`) : chaque étape du moteur reste
  au moins `RYTHME.pasEtape` (1 500 ms, le pas du prototype, `reflechir()`, l. 1395) seule en cours ; la suivante arrive
  et la précédente reçoit sa coche. La ligne de lecture compte comme la première étape montrée. Quand la réponse est là et
  qu'il reste des étapes, le pas passe à `RYTHME.pasEtapePresse` (240 ms, « 240 ms par étape » du tableau de la charte,
  l. 995), et la dernière est vue ce temps-là avant la réponse. Arrêt, panne, page quittée : tout est montré d'un coup.
- **Ligne de lecture qui devient la 1re étape sans démontage** : clé des lignes par position (`VueConversation.tsx`) ; seul
  le texte change, en fondu de 160 ms (`lot1.css`).
- **Respiration avant le repli** : phase `pause` (`RYTHME.respiration`, 240 ms) où toutes les étapes sont cochées et le
  symbole monte vers la place de Vérifié (`SymboleVoyageur.tsx`) ; puis le repli (240 ms) et la cascade, inchangés. Écart
  à la charte : le prototype repliait dans la même image que la dernière coche (l. 1406-1407).
- **Entre pages, fondu enchaîné** (`lot1.css`) : sortant 240 ms (320 x 0,75), courbe de sortie ; entrant 320 ms, courbe de
  sortie, 80 ms après (`--d-relais`, jeton neuf : l'écart du prototype entre repli et réponse, l. 1409), en montant de
  8 px (distance d'entrée de la charte). 400 ms d'animation, sous les 420 ms d'un changement d'écran.
- Jetons neufs dans la source unique : `--d-relais` (mouvement.css) et `RELAIS`, `RYTHME`, `lent()` (mouvement.ts) ; aucun
  jeton existant modifié. Les minuteries TypeScript du tour suivent `--lent` comme le CSS (ralenti filmable).
- En passant : la garde anti-durée en dur de `mouvement.test.ts` écartait tout fichier dont le nom finit par
  « mouvement.css » (signalé par Claudette 2) ; motif ancré au nom, témoin qui rougit sur l'ancien motif.

### 12.4 Avant / après (même session, passes alternées, charge 3,4 à 4,1)

Relevés : `mesures/rythme/ab/`. La charge élevée (une autre session tournait) fait que les chiffres comparent les deux
versions entre elles, pas à la section 12.2.

| | main | branche |
|---|---|---|
| Étape 1 vue en cours avant l'étape 2 | 0 ms (même image) | 1 500 ms |
| Écart entre deux étapes d'une même rafale | 0 ms (même image) | 1 500 à 1 528 ms |
| Ligne de lecture -> 1re étape, opacité minimale de la ligne | 0 | 1 (seul le texte se fond) |
| Symbole, images à 20 px ou plus pendant les étapes | 2 (31 et 25 px, 2e rafale : deux étapes d'un coup) | 0 |
| Toutes les étapes cochées à l'écran avant le repli | 0 ms | 240 ms (puis 320 ms de repli) |
| Done -> réponse montrée (cadence par défaut) | 326-330 ms | 568-579 ms |
| Pages : appui -> fin | 313-378 ms | 461-531 ms |
| Pages : images > 20 ms pendant | 1-6 sur 14-17 | 1-7 sur 22-28 |
| Passage accueil -> conversation : images > 20 ms | 9-10 | 8-9 |

Lecture : le rythme et la superposition sont corrigés ; le rendu ne l'est pas. Les pages perdent autant d'images qu'avant,
sur une animation plus longue, et le passage reste à environ 30 i/s sans GPU (point 3, non touché).

**Pire cas du rythme** (`mesures/rythme/pire-cas/`, `CADENCE="3000:1,2,3,4;3100:fin"` : quatre étapes puis la réponse
100 ms après) : réponse montrée 428 ms après la rafale sur main, 1 550 ms sur la branche avec le pas pressé de 240 ms
(2 500 ms avec un premier réglage à 480 ms, abandonné pour cette raison). En prod, la réponse suit les derniers outils d'au
moins un appel du modèle qui écrit la réponse ; sa durée n'est pas mesurée, le pire cas réel n'est donc pas établi.

### 12.5 Vérification (verify-kit v2, 17/10)

- Porte statique : tsc 0 erreur ; lint 0 erreur (5 avertissements antérieurs, hors des fichiers du lot) ; vitest
  39 fichiers, 322 tests ; build.
- `rythme-etapes.test.ts` (6 cas, horloge à la main) ; `mouvement.test.ts` 8 sur 8 (jetons du site CSS = TS, exclusion par
  nom exact, levier `CLAIRIERE_SABOTAGE=mouvement` inchangé).
- `conversation-mouvement.verif.mjs` : 21 sur 21, 3 passes. Contrôle neuf « pas » : rouge sur main (837 et 897 ms entre les
  deux premières étapes), vert sur la branche. Témoin `CLAIRIERE_TEMOIN=sans_mouvement` : 6 rouges, dont le trajet du
  symbole. Chemin : le harnais poussait la réponse 400 ms après les dernières étapes, donc en plein pas pressé ; ses
  contrôles du symbole avaient perdu leur témoin (trajet resté vert sous le levier). Il attend désormais que toutes les
  étapes soient montrées.
- `transitions.verif.mjs` : Chromium et Firefox 126 sur 126 chacun (contrôle D réécrit : 240 ms sortie, 320 ms sortie, 80 ms
  de retard, 8 px). Intermittent du harnais, antérieur au lot : sous Firefox, le contrôle F attend parfois les cartes de
  Conv-3 sans les voir (1 passe sur 2 sur la branche, 1 sur 1 sur main) ; BACKLOG.
- `attente.verif.mjs` 12 sur 12 ; `conversation-suite` 10 sur 10 ; `conversation-a11y` 20 sur 20 ; `coquille` 32 sur 32 ;
  `pannes.verif.mjs` 97 sur 97 après remplacement de ses attentes fixes de 1,5 s par l'attente de la réponse.
- Régression visuelle : survol des icônes 6 sur 6 ; conformité 60 sur 71. **Les 11 rouges sont déjà rouges sur main
  1edb1b4** (3.1 à 3.5 téléphone, 4.1 téléphone, 4.2 et 4.3 ordinateur et téléphone, 4.4 téléphone ; même résultat sur main
  construit à part, 11 sur 13 joués). Gardien du défilement : le bouton Envoyer bouge de 1 à 2,6 px entre deux relevés
  (survol animé sous la souris restée après le geste, cause probable non établie). Signalé à Jarvis, traité par
  Claudette 2 ; ni masqués ni acceptés ici. 2.1 téléphone, intermittent : (a) de mon lot, la dernière étape et le symbole
  encore en mouvement au moment de figer (étape à 1,4 px, symbole en vol) : le geste (`etats-lot1.mjs`) attend désormais la
  fin des animations finies ; (b) ensuite, un seul écart de 0,0075 px sur le soleil du symbole (pulsation infinie), 2 passes
  sur 3 sur la branche et **2 sur 3 sur main 1edb1b4** : antérieur, BACKLOG. Chemin : références absentes du worktree neuf (77 rouges « référence absente »),
  reprises du worktree wt-fluidite2 après contrôle des manifestes (identiques) ; 6 captures du survol écrites par erreur dans
  `verify/clairiere/__baselines__` au premier passage, supprimées.
- Après le merge de main 866acc4 (#112, souris écartée par le harnais, qui corrige les 11 rouges du gardien) dans la
  branche : conformité **70 sur 71**, seul rouge 2.1 téléphone, le même écart de 0,0075 px sur le soleil (intermittent,
  aussi sur main, BACKLOG).
- Oracle vision (planches `captures-rythme/`, ralenti x4, une vignette toutes les 40 à 130 ms réelles) :

```json
{
  "captures": ["captures-rythme/planche-pages-ordi-vers-mes-possibilites.png", "captures-rythme/planche-pages-ordi-vers-rendez-vous.png",
               "captures-rythme/planche-pages-ordi-vers-accueil.png", "captures-rythme/planche-claire-ordi-lecture-etapes.png",
               "captures-rythme/planche-claire-ordi-rafale-2.png", "captures-rythme/planche-claire-ordi-arrivee.png"],
  "reference": "charte du prototype, tableau l. 970-1006 ; retours de Matteo du 16/10",
  "score": 0.8,
  "verdict": "pass",
  "differences": [
    { "zone": "entre pages, vers 130 ms", "attendu": "une page qui laisse la place à l'autre", "constate": "les deux pages très pâles une image ou deux (fin du sortant, début de l'entrant)", "gravite": "mineur" },
    { "zone": "arrivée de la réponse", "attendu": "les étapes se replient, la réponse arrive", "constate": "une ou deux images avec le seul symbole entre le repli et la réponse, comme sur main", "gravite": "mineur" },
    { "zone": "texte de la ligne de lecture", "attendu": "fondu enchaîné", "constate": "le texte s'efface d'un coup puis le nouveau se fond (160 ms) ; la ligne et son symbole restent", "gravite": "mineur" }
  ]
}
```

- Vidéos avant / après, Chromium, vitesse réelle et ralenti x4 (pages et scène de Claire) :
  `~/projets/_orientai-ref/clairiere-rythme-2026-10-17/videos/`. Côté main, au ralenti, les minuteries du tour ne lisent
  pas `--lent` : son repli et sa cascade ne sont ralentis que pour leur part CSS.
- Non vérifié : téléphone et Safari (décision 12995) ; fluidité sur une vraie machine (l'ordinateur de Matteo fait foi) ;
  pire cas réel du rythme (durée du dernier appel du modèle).

### 12.6 Rejouer

```
next build && next start -p 4410          # main 1edb1b4 construit à part sur 4411 (git archive)
BASE=http://localhost:4410 SORTIE=<dossier> [ETIQUETTE=x] [SCENES=pages,claire] [PASSES=2] [VARIANTE=sans-flou]
  [CADENCE="3000:1,2;6500:3,4;11000:fin"] node verify/clairiere/rythme.mesure.mjs
python3 verify/clairiere/rythme.resume.py <dossier> <etiquette>...
BASE=http://localhost:4410 [CLAIRIERE_TEMOIN=sans_mouvement] node verify/clairiere/conversation-mouvement.verif.mjs
AVANT=http://localhost:4411 APRES=http://localhost:4410 SORTIE=<dossier> [LENT=4] SCENES=pages-ordi,claire-ordi \
  node scripts/refonte-clairiere/videos-fluidite.mjs
python3 docs/refonte-clairiere/fluidite/captures-rythme/planches.py <vidéos> docs/refonte-clairiere/fluidite/captures-rythme 4
```
