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
