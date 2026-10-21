# Téléphone, lot A : mise en page (ordre 2026-10-21-0826)

Retours de Matteo du 21/10 sur son iPhone 16e : 6 captures Safari, 2 Chrome iOS (591 x 1280, échelle 390 / 591 pour
passer en px CSS). Cinq défauts de mise en page. Chromium seulement sur cette machine (jamais WebKit) : ce que Safari et
Chrome iOS en font réellement se vérifie sur l'iPhone (section 7).

Garde du lot : `verify/clairiere/telephone-lot-a.verif.mjs` (43 contrôles). Témoin rouge : la même garde contre main
36c6319 servie en local.

## A1. Bandes de Safari en haut et en bas

**Mesure sur les captures de Matteo** (captures 1 et 3, colonne x = 10) : chaque bande a la couleur du canevas du
document, au relevé JPEG près.

| Page | Bande (capture) | Canevas (code, main) | Bord de la page (capture) |
|---|---|---|---|
| Accueil | #2A4630 haut et bas | #2A4631 | haut #3E6047, bas #1C3424 |
| Échéances | #F5F1E8 haut et bas | body #F4F1E8 | #FBFAF6 haut et bas |

Le crème du body (#F4F1E8, clairiere.css) faisait la bande de toutes les pages autres que l'accueil, alors que leur
surface est le papier de `.lecture` (#FBF9F3). Relevé Chromium à 390 x 701 (hauteur laissée à la page par Safari sur
les captures : la page va de y 72 à y 1134 sur 1280) : #FBF9F3 sur les deux bords d'Échéances, Vos questions, Mes
possibilités, Rendez-vous, Réglages ; haut de la conversation #FBF9F3.

**Correctif** (`coquille.css`) :
- canevas au papier #FBF9F3 au téléphone ; menu ouvert, voile rgba(15,31,22,.42) composé : #989D96 ;
- accueil : ses deux bords n'ont pas la même couleur (moyenne de rangée : haut #34563E, bas #1F3423) et un canevas n'en
  a qu'une. Canevas inchangé (#2A4631, entre les deux) ; deux bandes fixes de 2 px collées aux bords, chacune de la
  couleur de son bord (voilées sous le menu : #243F2D, #182B1E). D'après W. Hsieh (WebKit, bug 301756, 07/11/2025),
  Safari prolonge sous sa barre la couleur d'un élément fixe qui borde la zone qu'elle recouvre. **Seuils de cette règle
  non établis** (taille minimale, distance au bord) : si Safari ignore ces bandes, le canevas reprend la main, comme
  avant le lot ; il ne peut pas être pire ;
- liseré clair de 1 px en haut de l'accueil (ombre intérieure de l'atelier, #45654F sur la rangée 0), visible entre la
  bande et la page sur la capture 1 (#4E6E57 à y 72) : retiré au téléphone bord à bord, comme les coins et la bordure.

**Reste ouvert** : bas de la conversation. Le halo doré du champ descend jusqu'au bord (moyenne #EBE4CD, côtés
#F8F4E9, centre #D7D8BE) ; aucune couleur unie ne le prolonge. Bord du haut exact, bas relevé sans seuil (BACKLOG).

## A2. Échéances glisse de droite à gauche

**Mesure sur les captures 3 et 4** (rangée y 400 et 410) : la carte Prochaine étape passe de x 16,5 à x -79,5 (bord droit
372,8 -> 278,5 px), l'en-tête reste en place : le conteneur de défilement de la page (`.ech-defile`) a glissé de 95,5 px
en largeur ; la rangée de filtres a glissé de 38 px de plus (son propre glissé).

**Mécanisme reproduit sous Chromium** (contexte mobile, contenu plus large posé par la sonde) : un glissé horizontal sur
la rangée de filtres fait partir la page de 242 px et la rangée reste à 0. La rangée glisse par événements de pointeur
(use-glisser.ts) sans `touch-action` : le navigateur prend le geste pour le conteneur de la page, qui est en overflow-x
auto (overflowY: auto en style en ligne met les deux axes en auto). Ce que Safari compte en trop dans ce conteneur n'est
pas établi (sous Chromium, aucun débordement sans la sonde ; candidats en overflow hidden : rangée de filtres 430 px
pour 374, halo de la carte 478 pour 358).

**Correctif** : `overflow-x: hidden` sur les conteneurs de page du téléphone (`.cq-tel .ech-page` : Échéances, Vos
questions, Mes possibilités, Rendez-vous, Réglages ; le fil de la conversation l'était déjà), `touch-action: pan-y` sur
la rangée de filtres. Effet de chacun des deux pris seul : non mesuré.

`overscroll-behavior-x: none`, posé d'abord avec, a été retiré : mesuré sur Vos questions (Chromium, DPR 2, contre main
36c6319, instrument contrôlé à 0 pixel main contre main), il change le lissage de tout le texte de la page (9 486
pixels, rouge de conformité sur 1.7, 5.1, 5.3, 8.4 au téléphone) ; overflow-x hidden seul n'en change aucun.

## A3. Clavier de Chrome iOS qui couvre le champ de l'accueil

Capture 8 : clavier à partir de y 665 sur 1280, champ dessous. Safari n'a pas le défaut (confirmé par Matteo). La page
fait la hauteur de l'écran (100dvh) et ne défile pas : rien à faire défiler pour montrer le champ.

**Correctif** (`use-clavier.ts`, branché sur l'accueil du téléphone) : à chaque mouvement de la zone visible
(visualViewport, resize et scroll) et au focus, le bas du champ est comparé au bas de la zone visible ; s'il est
dessous, la page monte de l'écart plus 12 px (`--clavier`, `data-clavier`), sinon rien. Un navigateur qui montre déjà le
champ (Safari décale la zone visible) laisse la page en place. Jetons de mouvement (`--d-moyen`, `--c-tiroir`).

**Vérifié sur une doublure de visualViewport seulement** (Chromium sans écran n'a pas de clavier) : clavier de 336 px
(capture 8), Chrome iOS simulé (zone réduite, sans décalage) : la page monte de 320 px, bas du champ 496 pour une zone
visible de 508 ; Safari simulé (zone décalée sur le champ) : rien ne bouge ; clavier fermé : retour, transform none.

## A4. « ? » seul à la ligne dans la bulle de l'élève

**Correctif** : `espacesFines()` (corps.ts) à l'affichage de la bulle : toute espace (simple, double, insécable) avant
? ! : ; devient une espace fine insécable U+202F (dans la plage de la police, police.css U+2000-206F). Texte enregistré
et envoyé au moteur inchangé ; ponctuation collée laissée telle quelle (« quoi? », « 10:30 », adresses). 3 tests.

**Mesure** : bulle « Licence ou BUT en informatique, je ne sais pas quoi choisir, c'est quoi la différence ? » rendue à
221 largeurs de 120 à 340 px : 0 « ? » orphelin ; sur main 36c6319, orphelin à 10 largeurs (dont 155 à 160 px).

Écart à l'atelier déclaré (`espace-fine-bulle`, ecarts-communs.json) : la référence dérivée fait le même remplacement
dans la bulle de l'atelier. Les réponses de Claire gardent U+00A0 (typographie(), règle de l'atelier) : deux règles sur
le site, une à choisir (BACKLOG).

## A5. Vos questions vide sur un appareil neuf

**Correctif** : sans question enregistrée et sans recherche, la page affiche la phrase du menu et de la barre latérale,
« Elles s'afficheront ici. », dans un cadre en pointillés aux couleurs de la page, une fois l'historique lu (`hydrated`)
pour ne pas l'afficher un instant à qui a des questions. Aucun artboard pour cet état dans l'atelier.

**Mesure** : appareil neuf, la phrase est affichée ; une question enregistrée, une carte et pas de phrase ; rouge sur main.

## 6. Vérification (verify-kit v2, 21/10, Chromium seulement)

- Gate statique : tsc 0 erreur, eslint 0 erreur (5 avertissements, tous dans des fichiers hors du lot), vitest 328 sur 328,
  next build vert.
- `telephone-lot-a.verif.mjs` : 43 sur 43 sur la branche ; 26 échecs sur main 36c6319 servie en local (les verts restants
  sur main sont des contrôles vrais des deux côtés : glissé vertical, clavier refermé, cas Safari, cas avec question).
- Conformité à l'atelier (conformite.spec.mjs, 71 écrans) : 71 sur 71 sur main avant le lot ; sur la branche, 70 puis
  71 sur 71 (premier passage : 2.1 ordinateur, gardien du défilement, symbole décalé de 0,18 px entre page figée et page
  qui défile ; 3 sur 3 vert rejoué seul ; famille déjà au BACKLOG).
- derivation.verif.mjs sur les 29 écrans de l'écart de la bulle : 196 sur 196 (copie jetable, voir BACKLOG).
- Gardes voisines rejouées sous Chromium, toutes vertes : fond-document (mise à jour : papier, bandes de l'accueil ;
  32 sur 32, 15 échecs sur main), ecran-fixe, accueil, menu-dessus, menu-tel, menu-glisse, coquille, vos-questions,
  echeances, fil-suivi, conversation-suite, conversation-a11y, attente.
- Captures avant (main 36c6319) et après, format téléphone : `verify/captures/telephone-lot-a/`.
  Les planches `planche-a1-bandes-simulees.png` et `planche-a3-clavier-simule.png` peignent les bandes de Safari et le
  clavier d'après les couleurs et hauteurs mesurées sur les captures de Matteo : ce sont des simulations, pas des
  captures de Safari.

Oracle vision (lecture des 4 planches, 21/10) :

```json
{
  "captures": ["verify/captures/telephone-lot-a/planche-a1-bandes-simulees.png", "planche-a2-glisse.png", "planche-a3-clavier-simule.png", "planche-a4-a5.png"],
  "reference": "captures iPhone de Matteo du 21/10 (1, 3, 4, 8) et intention de l'ordre 2026-10-21-0826",
  "score": 0.85,
  "verdict": "pass",
  "differences": [
    { "zone": "A1 accueil", "attendu": "bandes raccordées aux deux bords", "constate": "raccordées sur la planche ; dépend de la prise en compte des bandes fixes par Safari, non établie", "gravite": "majeur si Safari les ignore" },
    { "zone": "A1 conversation, bas", "attendu": "bande de la couleur du bas", "constate": "halo doré du champ jusqu'au bord, bande au papier (écart 38), au BACKLOG", "gravite": "mineur" },
    { "zone": "A3 après", "attendu": "champ visible au-dessus du clavier", "constate": "champ à 12 px au-dessus, le titre sort par le haut comme sous Safari", "gravite": "mineur" }
  ]
}
```

## 7. Recette sur l'iPhone (Matteo)

Ce qui suit est **supposé, à confirmer par Matteo sur l'iPhone** : aucun instrument de cette machine ne voit l'habillage de
Safari ni le clavier de Chrome iOS.

- **R1, bandes de Safari (A1)** : Safari, ouvrir l'aperçu sur Échéances, puis Vos questions, puis Réglages ; regarder la
  bande de l'heure et la bande autour de la barre d'adresse : même papier que la page, sans trait entre les deux. Puis
  l'accueil : bande de l'heure du vert du haut de la page, bande du bas du vert sombre du bas. Si les deux bandes de
  l'accueil sont du même vert moyen, Safari ignore les bandes fixes de 2 px (supposé possible) : le dire, c'est une mesure.
  Ouvrir le menu sur l'accueil et sur Échéances : les bandes s'assombrissent avec la page.
- **R2, Échéances (A2)** : Safari puis Chrome iOS, Échéances, glisser du doigt de droite à gauche sur la rangée de filtres,
  puis sur la carte Prochaine étape, puis sur une étape plus bas : seule la rangée de filtres glisse ; la page ne bouge
  jamais de côté ; elle défile toujours de haut en bas.
- **R3, clavier (A3)** : Chrome iOS, accueil, toucher le champ : la page monte, le champ reste au-dessus du clavier avec
  un peu d'air ; fermer le clavier : la page revient. Même geste dans Safari : rien ne doit changer par rapport à avant.
- **R4, « ? » (A4)** : écrire une question qui finit par « quoi ? » avec une espace avant le « ? », l'envoyer : le « ? »
  reste collé au mot dans la bulle, à toutes les longueurs.
- **R5, Vos questions (A5)** : dans un onglet de navigation privée (appareil neuf), ouvrir l'adresse de l'aperçu suivie de
  /questions : sous le champ de recherche, la page dit « Elles s'afficheront ici. ». Poser une question, revenir sur
  /questions : la question est listée et la phrase a disparu.

## 8. Itération 2 (recette iPhone de Matteo du 21/10, 14h42 ; ordre 2026-10-21-1845)

R1, R2 et R3 refusés ; R4 et R5 non signalés. Pièces lues : photo Safari de l'accueil, photo Safari d'Échéances, vidéo
Chrome iOS de 25 s (planches à une image par seconde). Précision de Matteo relayée par Jarvis : l'écran crème vide est
l'état juste après le toucher du champ ; la page qui saute ensuite, c'est lui qui fait défiler.

### R1. Bords de l'accueil sous les barres de Safari

- Mesure (photo 1, colonnes x 10, 295 et 580) : de 0 à 70 px de la photo, aplat #2A4630 sur toute la largeur, la
  couleur du canevas (#2A4631) ; la page commence net dessous (#3E6047 à gauche, #35573F au centre, #284934 à droite) ;
  en bas, la page finit sur #1C3424 et la zone de la barre est de nouveau #2A4630. Les bandes de 2 px de la première
  version n'ont rien fait : la barre du haut n'a pas leur couleur (#34563E).
- Règle (code de WebKit, `LocalFrameView::fixedContainerEdges`, relu par J. Bell, skills apple-web-app,
  theme-color-and-status-bar.md, simulateur iOS 26.5 et 27.0 ; **non vérifié par nous**) : Safari teste un point à 4 px
  du bord ; seul un élément fixed ou sticky large d'au moins 90 % y donne sa couleur, son background-color s'il fait
  plus de 10 px de haut, sinon une bande 4 à 6 px sous le bord, d'où l'échec des 2 px ; sinon le fond du body. Une barre
  est donc toujours d'une seule couleur : un dégradé n'est jamais prolongé dessous, et la jonction se règle côté page.
  viewport-fit=cover : sources en désaccord (J. Bell et T. Horton, bug WebKit 306465 : sans effet en portrait ;
  P. Larionov : nécessaire), d'où la variante 3.
- Bandes de 2 px retirées. Trois variantes servies sur l'aperçu, même page que l'accueil, pour une seule visite :
  1. `/essai-bord/1` : la page se fond dans la couleur des barres, sur 64 px en haut et 24 px en bas (au-dessus de
     l'ombre du champ, qui finit à 28 px du bord) ;
  2. `/essai-bord/2` : deux bandes fixes de 12 px aux couleurs des bords de la page (#34563E, #1F3423 : relevé Chromium
     à 390 x 701), voilées sous le menu, et la page se fond dans ces couleurs ;
  3. `/essai-bord/3` : viewport-fit=cover et marges env(safe-area-inset-*) ; si Safari laisse le fond passer sous ses
     barres, le dégradé continue, sinon c'est l'accueil d'aujourd'hui (non simulable ici).
  La variante choisie passe sur l'accueil, la route `/essai-bord` est retirée avant la fusion.
- **Choix de Matteo sur l'iPhone** (Telegram 13316 du 21/10, relayé par Jarvis) : « essai-bord/1 est parfait ». La
  variante 1 est sur l'accueil ; la route `/essai-bord`, les bandes fixes et viewport-fit=cover sont retirés. Garde :
  bords de l'accueil à la couleur du canevas (#2A4631 en haut et en bas), aucun élément fixe au bord, viewport sans
  viewport-fit ; menu ouvert, bord du haut voilé à 1 près, bord du bas assombri de 4 par l'ombre de la feuille du menu
  (#1B3222 avec, #1E3525 sans). Conformité 71 sur 71, gardes voisines et telephone-gestes vertes sous Chromium, sauf
  ecran-fixe (rangée du menu du lot B, BACKLOG). Capture : `a1-accueil-final.png`.
- Planche simulée : `verify/captures/telephone-lot-a/planche-r1-variantes-iter2.png` (barres peintes d'après la règle
  ci-dessus, ce n'est pas Safari).

### R2. Filtres d'Échéances rognés à la gouttière

- Mesure (photo 2) : la carte Prochaine étape va de 16,5 à 372,8 px (CSS), la rangée de filtres est coupée net au même
  bord gauche, « Parcoursup » rogné.
- Correctif (coquille.css, « Rangée de filtres bord à bord ») : la rangée déborde la gouttière des deux côtés, le
  premier filtre reste à 16 px au repos, le dernier finit à 16 px du bord en fin de course (élément après lui, comme la
  rangée du menu du lot B, `.cq-rangee`). Hors du cadre de l'atelier, comme les autres règles bord à bord : sous le
  cadre, le coin arrondi du premier filtre changeait d'un pixel (écrans 7.1 et 7.2 téléphone).
- Relevé Chromium à 390 px : rangée de 0 à 390 px, premier filtre x 16, dernier bord droit 374 en fin de course,
  scrollWidth du document 390.

### R3. Clavier de Chrome iOS : écran crème vide au toucher du champ

- Lecture de la vidéo : au toucher, plusieurs secondes d'une zone crème vide au-dessus du clavier, sans le champ ; le
  champ revient au premier défilement de Matteo ; à la fermeture, une bande vide sous la page pendant le retour.
- Cause, établie sous Chromium (doublure de visualViewport, 390 x 701, clavier de 336 px) : use-clavier.ts retirait du
  bas du champ le décalage visé, pas celui que la page porte pendant sa transition de 240 ms. Chaque événement reçu
  pendant la montée ajoutait l'écart encore à parcourir, et la page restait trop haute jusqu'à l'événement suivant (ici,
  le défilement). Un événement : 320 px, juste ; 8 événements en 240 ms : 362 px ; 16 événements : 398 px. Le crème est
  le fond du conteneur de la page (#F4F1E8, styleTel par défaut de Coquille), découvert sous la page montée.
- Correctif : décalage en cours lu sur la transformation calculée ; retour sans transition ; vert du bas de l'accueil
  (#182F21) derrière la page au lieu du crème. Après : 320, 320, 321 ; avec un défilement natif de 120 px, 200, juste.
- Ce que la sonde ne reproduit pas : le nombre et le rythme réels des événements de Chrome iOS, ni son propre
  défilement à l'ouverture du clavier. La recette sur l'iPhone reste le seul témoin.

### Vérification de l'itération 2 (Chromium seulement)

- Gate statique : tsc 0 erreur, eslint 0 sur les fichiers touchés, vitest 328 sur 328, next build vert (routes
  `/essai-bord/1` à `3` prérendues).
- `telephone-lot-a.verif.mjs` : tout vert sur la branche ; contre 5b27d8c (avant l'itération), 9 échecs, un par
  propriété : bandes fixes sur l'accueil, routes d'essai absentes (3), erreur console de ces routes, rangée de 16 à 390
  px, retour du clavier encore transformé trois images après, 352 px pour 320 en 16 pas, crème derrière la page.
- Conformité à l'atelier : 71 sur 71.
- Gardes voisines, toutes vertes sous Chromium : fond-document (accueil sans élément fixe au bord), ecran-fixe,
  accueil, menu-dessus, menu-tel, menu-glisse, coquille, vos-questions, echeances, fil-suivi, conversation-suite,
  conversation-a11y, attente. fil-suivi a rougi une fois sur un contrôle de l'ordinateur (reprise du suivi, 10 sur 16),
  puis 3 sur 3 vert rejoué seul : ordinateur, hors des règles du lot (toutes sous max-width 767,98 px).
- Captures : `verify/captures/telephone-lot-a/*-iter2.png`.
- Après fusion de main 530c06c (lot B) dans la branche, sous Chromium explicite (NAVIGATEUR et NAVIGATEURS) : garde du
  lot A et telephone-gestes (lot B) vertes ; conformité 71 sur 71 (premier passage 70 : la référence masquée locale de
  1.5 menu ouvert datait d'avant le lot B ; régénérée seule, empreinte du manifeste inchangée) ; gardes voisines vertes
  sauf ecran-fixe, rouge sur la rangée du menu, même rouge sur main 530c06c (BACKLOG).

Oracle vision (planche R1, Échéances en fin de course, accueil avec clavier simulé) :

```json
{
  "captures": ["verify/captures/telephone-lot-a/planche-r1-variantes-iter2.png", "a2-echeances-fin-de-course-iter2.png", "a3-clavier-chrome-ios-iter2.png"],
  "reference": "photos 1 et 2 et vidéo Chrome iOS de la recette du 21/10, ordre 2026-10-21-1845",
  "score": 0.8,
  "verdict": "pass",
  "differences": [
    { "zone": "R1", "attendu": "aucune jonction visible sous les barres", "constate": "variantes 1 et 2 raccordées sur la planche simulée ; variante 3 non simulable ; tout dépend de Safari", "gravite": "majeur si aucune variante ne tient sur l'iPhone" },
    { "zone": "R2", "attendu": "rangée bord à bord, premier filtre à la gouttière au repos", "constate": "conforme ; le dernier filtre finit à 16 px du bord", "gravite": "aucune" },
    { "zone": "R3", "attendu": "champ au-dessus du clavier dès le toucher", "constate": "champ à 12 px au-dessus de la zone visible, vert dessous ; prouvé sur la doublure seulement", "gravite": "majeur si Chrome iOS se comporte autrement que la doublure" }
  ]
}
```

### Recette de l'itération 2 (supposé, à confirmer par Matteo sur l'iPhone)

- **R1** : dans Safari, ouvrir tour à tour l'aperçu suivi de `/essai-bord/1`, `/essai-bord/2` et `/essai-bord/3`. Pour
  chacune, regarder la jonction sous l'heure et autour de la barre d'adresse : choisir celle où on ne voit plus de
  coupure. Si aucune ne va, le dire avec une photo de la meilleure.
- **R2** : Échéances, faire glisser la rangée de filtres jusqu'au bout : elle doit aller jusqu'au bord de l'écran à
  gauche, sans coupure à la marge ; au repos, le premier filtre est aligné sur la carte du dessous.
- **R3** : Chrome iOS, accueil, toucher le champ et ne rien faire d'autre : le champ doit apparaître tout de suite
  au-dessus du clavier, sans écran crème ; fermer le clavier : la page revient sans bande vide. Même geste dans Safari :
  le champ au-dessus du clavier, comme avant.
