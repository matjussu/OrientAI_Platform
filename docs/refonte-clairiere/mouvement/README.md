# Sous-lot « mouvement » de la refonte Clairière : transitions de navigation

Ordre 2026-10-16-0850, complété par Matteo 12825 (transition entre pages). Branche `feat/clairiere-mouvement`, PR vers
`refonte/clairiere` ; le merge attend la validation de Matteo (c'est visible). Go de Matteo 12823 pour le drapeau
`experimental.viewTransition` de `next.config.ts` ; go de Jarvis (08h54) pour `Coquille.tsx`, dans le périmètre
annoncé.

## Ce que le sous-lot pose

- **Question posée à l'accueil** (charte du prototype, tableau « Question envoyée : home vers conversation », l. 993 ;
  code l. 1353-1372). L'accueil s'efface avec un léger flou (240 ms, sortie ; flou 4 px, échelle 0,985) pendant que la
  conversation apparaît (240 ms) ; le champ glisse de sa place sur l'accueil à la sienne en bas (420 ms, déplacement) ;
  la bulle de la question part du champ (24 et 14 px plus loin, échelle 0,96, opacité 0,2) et monte en tête (420 ms,
  déplacement). Mouvement réduit : fondu enchaîné, sans flou ni trajet.
- **Entre deux pages** (Matteo 12825) : le contenu sortant s'efface en 100 ms (ce qui sort repart plus vite qu'il n'est
  entré, principe de la charte), l'entrant apparaît en 150 ms en montant de 6 px ; la barre latérale ne bouge pas.
  Mouvement réduit : aucune animation.
- **Navigateur sans l'API** : aucune transition, la navigation est normale ; après une question, la conversation
  apparaît en fondu (240 ms).
- **Avis de Clairière** (#82, hôte fixe hors de la zone de contenu) : il reste visible et immobile pendant une
  transition.

## Comment

- `next.config.ts` : `experimental.viewTransition: true`. La doc de Next 16.2.6 a été lue dans le paquet installé
  (`node_modules/next/dist/docs/01-app/02-guides/view-transitions.md`) : context7 demande une authentification OAuth,
  non lancée.
- `Coquille.tsx` : la zone de contenu de chaque page est entourée d'un `<ViewTransition name="contenu-ordi|contenu-tel"
  share="vt-contenu" default="none">` (aucun élément DOM ajouté). D'une page à l'autre, la paire de même nom déclenche la
  transition. `default="none"` : une mise à jour à l'intérieur d'une page (Suspense, useDeferredValue, startTransition)
  n'anime jamais rien. L'ancienne coquille (CoquilleAncienneCorps) prend `contenu-tel` sous 768 px : une seule
  arborescence aux deux tailles, sinon elle ne s'apparie pas au téléphone (mesuré).
- Champ de l'accueil et de la conversation : paire `champ-ordi|champ-tel` (classe `vt-champ`). Première bulle :
  nommée à la main le temps du passage (`bulle-*`, classe `vt-bulle`), son trajet joué par l'API web sur le
  pseudo-élément (`src/lib/clairiere/scene.ts`), le nom retiré à la fin de la transition.
- Le passage d'une question se trie par l'attribut `data-passage="question"` posé sur `<html>` au geste d'envoi et
  retiré à la fin ; sans lui, toute navigation reçoit le fondu entre pages. `lot1.css` porte les deux régimes.
- `ViewTransition.tsx` : `<ViewTransition>` de React quand le React chargé l'exporte, sinon les enfants tels quels.

### Ce qui a été mesuré en chemin

- **Une `<ViewTransition>` en entrée ou en sortie enfouie DANS une page ne déclenche rien en navigation** : 0 transition,
  `onEnter` jamais appelé (sonde du 16/10, Chromium 149, avec des cartes de types comme avec de simples classes) ; seule
  une paire de même nom des deux côtés le fait. Interprétation **non vérifiée** dans la doc de React : la page entière
  est retirée puis insérée, une frontière intérieure n'a pas d'entrée ni de sortie propre. D'où la paire sur la zone de
  contenu, dans la Coquille.
- **`transitionTypes` de `router.push` n'arrive pas aux rappels des composants** (types reçus : aucun, même sonde), d'où
  l'attribut sur `<html>`.
- **React servi** : le build Next sert `19.3.0-canary-3f0b9e61-20260317` (chaîne relevée 7 fois dans
  `.next/static/chunks/*.js`, identique sur la base sans drapeau : le drapeau ne change pas de React ; aussi
  `node_modules/next/dist/compiled/react/cjs/react.production.js`). `package.json` déclare `react` 19.2.4, que charge
  vitest, et qui n'exporte pas `ViewTransition` (« Element type is invalid », use-dictee.test.tsx, 2 rouges avant le
  composant de repli, verts après). Le drapeau ne bascule pas Next sur React expérimental
  (`needsExperimentalReact` ne lit que taint, transitionIndicator, gestureTransition ; source 16.2.6).
- **Un nom resté posé au repos change les pixels** : bulle de 2.1 téléphone encore nommée à la capture, 8 rouges sur 8
  au compte strict (3 142 pixels, boîte et texte inchangés) ; nom retiré à la fin de la transition, 16 verts sur 16.
- **L'état au repos d'après une question** se définit par : animations de transition finies ET plus aucun nom posé dans
  la page (React retire les siens après la fin des animations). Les harnais l'attendent (`etats.mjs`, `finTransition`) ;
  sans cette attente, un cercle du symbole bougeait de 0,0003 px entre les deux relevés du gardien du défilement
  (4 rouges sur 8), et 3.5 ordinateur rougissait en AbortError (promesse `finished` d'une animation de transition annulée
  à sa fin ; `finAnimations` l'accepte maintenant).
- **L'avis** se peignait sous les groupes du contenu (capture au milieu d'Échéances vers Mes possibilités : effacé à
  l'ordinateur, fantôme au téléphone). Il est nommé pendant une transition seulement (`:active-view-transition`),
  au-dessus de tout et immobile ; `avis.tsx` n'est pas touché.

## Mesures (16/10, build de prod, branche à 8f0233b + avis, port 3141 ; base sans drapeau ccbfb48 sur 3144)

| Étape | Résultat |
|---|---|
| Porte statique (`verify-web.sh`) | typecheck, lint, tests, build : 4 sur 4 ; 306 tests (mêmes fichiers de test que refonte/clairiere) |
| Conformité au compte strict, tous les écrans intégrés (69 : 40 + 18 + 6 + 5 dans les quatre manifestes) | 69 sur 69, au repos |
| Témoins de dérivation | verts |
| Harnais existants | accueil, avis, coquille, conversation (a11y, mouvement, suite), défilement, échéances, pannes, possibilités, réglages, rendez-vous : verts |
| `transitions.verif.mjs` (nouveau), Chromium 149 et Firefox 151, ordi et tél | 244 sur 244 (question normale et réduite, levier sans l'API, pages normales et réduites, avis) |
| Témoin : le même harnais sur la base sans drapeau | 112 rouges (tous les contrôles de présence ou de forme des transitions ; les 128 verts sont des contrôles d'absence) |
| Levier `VK_TEMOIN=avis_sans_nom` | Chromium rouge (100 % de pixels changés) ; Firefox vert : il ne cache pas l'avis même sans nom (levier vérifié actif, nom « none ») |
| Static total | 1 627 256 octets contre 1 587 170 (+40 086 : JS +37 484, CSS +2 602, 1 fichier) ; le drapeau seul (base + drapeau) : 1 587 170, 0 octet |
| JS chargé par page (accueil, Échéances, Réglages, Mes possibilités, Rendez-vous) | +2 028 à +2 283 octets (+0,2 %) ; les +40 Ko du total sont une variante de chunk de la Coquille que les pages ne chargent pas ensemble |
| Erreurs console | 0 (harnais) |
| Dépense | 0 USD : aucun appel du moteur (flux doublé partout) |

### Délai du clic au nouveau contenu (médianes, n = 36 par configuration, avec et sans drapeau alternés)

Navigations Échéances, Réglages, Mes possibilités, Échéances, 12 tours. « Affichable » : l'image qui suit l'insertion
sans transition ; avec, l'image qui suit `ready` (le contenu entrant y commence son fondu).

| Navigateur, taille | Sans drapeau : document, affichable | Avec : document, affichable | Écart à l'affichage |
|---|---|---|---|
| Chromium, ordi | 6,3 ms, 7,4 ms | 18,0 ms, 67,9 ms | +60 ms |
| Chromium, tél | 14,9 ms, 15,0 ms | 20,1 ms, 45,8 ms | +31 ms |
| Firefox, ordi | 15,5 ms, 18,0 ms | 23,0 ms, 47,5 ms | +30 ms |
| Firefox, tél | 30,0 ms, 31,0 ms | 34,0 ms, 53,5 ms | +23 ms |

L'écart dépasse les +15 à 20 ms jugés acceptables (Jarvis) : +23 à +60 ms. La transition capture l'ancien écran avant
de poser le nouveau (une à trois images à 60 Hz). Ce sont des navigateurs sans écran sous WSL (rendu logiciel) ; le
chiffre d'un vrai téléphone n'est pas mesuré.

## Vidéos et planches

Vidéos dans `~/projets/_orientai-ref/clairiere-mouvement/` (`scripts/refonte-clairiere/videos-mouvement.mjs`) :
question (normal, réduit, sans l'API, Firefox, ralenti x4) et pages (normal, réduit, Firefox, ralenti x4), ordi et tél.
Planches image par image tirées des vidéos ralenties. Leur horodatage est en temps d'ANIMATION : CDP ralentit les
animations par 4, pas les minuteries ni le flux du moteur doublé ; un événement de minuterie ou de flux y paraît 4 fois
trop tôt (le différé des étapes, `etapes-differees/`, est donc montré sur la vidéo à vitesse normale, en temps réel) : `question-ordi-images.png`,
`question-tel-images.png`, `pages-ordi-images.png`, `pages-tel-images.png` ; `avis-pendant-la-transition.png` (avant et
au milieu de la transition, ordi puis tél).

Oracle vision :

```json
{
  "captures": ["docs/refonte-clairiere/mouvement/question-ordi-images.png", "docs/refonte-clairiere/mouvement/question-tel-images.png", "docs/refonte-clairiere/mouvement/pages-ordi-images.png", "docs/refonte-clairiere/mouvement/pages-tel-images.png", "docs/refonte-clairiere/mouvement/avis-pendant-la-transition.png"],
  "reference": "docs/refonte-clairiere/prototype/prototype-clairiere.html, charte du mouvement (l. 906-1000) et envoyer() (l. 1353-1372) ; Matteo 12825 pour les pages",
  "score": 0.88,
  "verdict": "revise",
  "differences": [
    { "zone": "question, étapes", "attendu": "les étapes viennent après la scène (prototype : reflechir() à 420 ms)", "constate": "Claire apparaît 162 à 372 ms après l'envoi (harnais, temps réel, Chromium) et la bulle croise la première étape en montant", "gravite": "majeur au regard ; différé préparé, voir À trancher" },
    { "zone": "pages, fondu", "attendu": "fondu propre", "constate": "ancien et nouveau texte superposés une à deux images (vers 20 ms)", "gravite": "mineur ; un fondu enchaîné l'évite pour environ 60 ms de délai en plus" },
    { "zone": "question, champ", "attendu": "le champ de la conversation glisse depuis la place de celui de l'accueil", "constate": "conforme ; le champ change aussi de largeur pendant le trajet (680 à 720 px)", "gravite": "mineur" },
    { "zone": "téléphone, en-tête", "attendu": "l'en-tête ne bouge pas", "constate": "immobile, son titre change en fondu avec le contenu (il fait partie de la page au téléphone)", "gravite": "mineur" }
  ]
}
```

## À trancher, décidé (Matteo 12865, 16/10)

Les trois recos sont retenues : étapes différées (posé, point 1), délai accepté, fondu croisé gardé.


1. **Étapes pendant la scène** : le prototype attend la fin des 420 ms avant de montrer la réflexion ; sans différé,
   Claire apparaît 162 à 372 ms après l'envoi (témoin du harnais, Chromium, flux doublé qui envoie l'étape tout de
   suite ; le délai réel du moteur avant la première étape n'est pas mesuré) et la bulle croise la première étape.
   Reco : différer l'affichage (pas la requête), comme le prototype. **Préparé dans cette branche** (Jarvis 09h04) :
   page-conversation.tsx n'affiche rien de Claire avant 420 ms quand on arrive de l'accueil ; contrôle dans
   transitions.verif.mjs (Claire à 519 à 700 ms après l'envoi, Chromium et Firefox ; témoin rouge sur le build d'avant,
   162 à 372 ms) ; conversation-mouvement.verif.mjs attend la fin de la scène avant de pousser ses étapes (20 sur 20,
   témoin sans_mouvement 6 rouges). Planches en temps réel : `etapes-differees/question-*-images.png`.
2. **Délai** : +23 à +60 ms mesurés hors téléphone réel (tableau ci-dessus).
3. **Fondu croisé ou enchaîné** entre pages (superposition d'une à deux images contre environ 60 ms de plus).

## Reste

- WebKit (Safari) : non mesuré ; bibliothèques système à installer par Matteo (`libgtk-4-1 libevent-2.1-7t64
  libgstreamer-plugins-bad1.0-0 libavif16`), puis `NAVIGATEURS=webkit` sur `transitions.verif.mjs`. Avant la bascule.
- Fiche 2.4 (Claudette 2, pas encore dans cette branche) : l'ouvrir n'est pas un changement de page et ne doit pas
  jouer le fondu. Supposé vrai si elle s'ouvre sans navigation ; à vérifier quand elle entre (si elle change l'adresse
  par le routeur, la zone de contenu ferait une paire et jouerait le fondu).
- Hors de cet ordre : la feuille Signaler fermée en glissant (BACKLOG).
