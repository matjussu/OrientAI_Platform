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
