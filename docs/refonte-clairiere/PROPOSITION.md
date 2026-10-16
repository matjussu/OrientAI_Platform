# Refonte Clairière : proposition de la phase A

Ordre 2026-10-15-1634 (Jarvis), phase A, 15/10/2026. Rien n'est codé dans `src/` à ce stade.

Pièces :
- `CARTE.md` : les 80 écrans retenus, produits par `scripts/refonte-clairiere/carte.mjs` depuis `atelier/canvas.json`
  et `annotations.mjs`. Le script refuse d'écrire si un écran manque, si une annotation ne correspond à aucun écran ou
  si une source ou un manque cité n'est pas défini : quatre témoins joués le 15/10 sur une copie jetable (écran retiré,
  manque mal nommé, écran ajouté à canvas.json, carte périmée sous `--verifier`), les quatre sortent en code 1.
- `CSS-INVENTAIRE.md` : ce que clairiere.css définit et ce que les écrans portent en ligne, produit par
  `scripts/refonte-clairiere/inventaire-css.mjs`.
- `atelier/` : copie des 96 écrans, de clairiere.css, de canvas.json et des logos de la sauvegarde
  `~/projets/_orientai-ref/maquettes-plateforme-2026-10-14/` (copie par `cp`, 15/10).
- `verify/clairiere/` : rendu des références, spec de conformité, planche côte à côte.
- `temoin/` : les planches du témoin d'écart (section 2).
- `BACKLOG.md` : backlog du dépôt (il n'en existait aucun : `git ls-tree -r --name-only origin/main | grep -i backlog`
  est vide).

Références : S = site au commit de prod fb1ca08, M = moteur origin/main 104ef0a1 (supposé égal à l'image Railway, à
vérifier avant le lot 1).

## 1. Ce qui disparaît, et ce qui n'a pas d'écran dans l'atelier

| Élément de fb1ca08 | Où | Proposition |
|---|---|---|
| Onboarding (prénom + profil) et sa garde | S src/app/onboarding/page.tsx:12, OnboardingGate.tsx:47 | Retirer : la home est en « vous », sans choix de profil, prénom optionnel dans Réglages (README de l'atelier l.53-54). |
| Choix Lycéen / Étudiant / Salarié | S AudiencePills.tsx:14-18, TopBar.tsx:58 | Retirer. Sans perte côté moteur : la requête v2 ne déclare pas `audience` et ignore les champs en trop (M src/api/schemas.py:103-110, `extra="ignore"`). |
| /calendrier et ses trois variantes | S calendar-client.tsx:42-46 (LyceenCalendar, EtudiantCalendar, SalarieStub) | Remplacé par /echeances avec filtres par démarche ; redirection de /calendrier. |
| Panneau Accessibilité | S src/components/a11y/A11ySettings.tsx (dyslexie, lecture facilitée, synthèse vocale, effet machine à écrire) | Remplacé par /reglages. Retirés : lecture facilitée, synthèse vocale (devient « écouter » sous chaque réponse), réponse d'un bloc (README l.178-179). |
| Bouchon « lecture facilitée » | S route.ts:113 `POST /api/v1/falc-rewrite` (503) | Retirer avec le réglage. |
| /accessibilite | S src/app/accessibilite/page.tsx | Pas d'écran, mais Réglages > À propos y renvoie (écran 9.1). Garder la page hors refonte, habillée par la nouvelle coquille seulement. Question Q5. |
| /ai-grand-challenge-2026 et le lien « Concours » | S Sidebar.tsx:233-253, page.tsx:672 | Pas d'écran, pas de lien dans la barre de l'atelier. Proposition : retirer le lien, garder la page joignable par son adresse (dossier du jury). Question Q6. |
| Encadré « Prototype » de la home | S src/components/chat/PrototypeNotice.tsx:37 (« OrientAI est un prototype présenté au concours… ») | Absent de l'atelier : retirer. Question Q6 (c'est une mention, pas une décoration). |
| Sous-titre « Demo for the AI Grand Challenge 2026 », badge `7` du calendrier | S Sidebar.tsx:112, :43 (codé en dur) | Retirer. |
| /recit (aperçu interne, noindex) | S src/app/(preview)/recit/page.tsx | Retirer : il rend `StructuredAnswer`, qui lit une trame `structured` que le v2 n'émet pas (trames émises : M v2.py:466-556). |
| Avertissement de fidélité | S FaithfulnessWarning.tsx:16, Message.tsx:185-197 | Retirer : le v2 n'émet pas de trame `faithfulness` (même mesure). |
| Liste de conversations avec renommer / supprimer | S ConversationList.tsx, ConversationItem.tsx:82-163 | Déjà orpheline (importée par aucun fichier) : retirer. |
| Conseillers nommés, étoiles, séances | S src/lib/booking/seeds.ts:23-98 | Retirer (README l.163). |
| Adresse `aide@orientai.gouv.fr` | S BookingRecap.tsx:173-177 | Retirer avec le récapitulatif ; une adresse en .gouv.fr qui n'existe pas ne doit pas survivre à la refonte. |
| Polices Inter, Instrument Serif, Geist Mono ; fichiers Marianne | S layout.tsx:14-39 ; src/app/fonts/Marianne-*.woff2 (référencés nulle part) | Remplacées par Atkinson Hyperlegible Next (lot 0). |
| Palette « Officiel chaleureux » | S src/app/globals.css:127-220 | Remplacée par celle de clairiere.css (lot 0). |

Repris tels quels (logique, pas présentation) : relais Hono du flux (S route.ts:154-354), /api/v2/fiches, /api/v1/summarize,
stockages locaux et contextes, `buckets.ts` (calcul des dates, sans les phrases de décompte l.224-288), `suites.ts` et
`durees.ts`, génération .ics (BookingConfirmation.tsx:67, 122), TTSButton.

## 2. Méthode de comparaison maquette / site

### Références
`verify/clairiere/references.mjs` rend chaque artboard de l'atelier à sa taille exacte (canvas.json), facteur 2, police
vérifiée chargée, et l'écrit dans `verify/clairiere/__baselines__/` (non commité, environ 1,5 Mo par écran) ; seul le
manifeste d'empreintes `references.json` est commité, et un rendu qui ne retrouve pas son empreinte échoue (témoin du
15/10 sur une copie : empreinte falsifiée, code 1 ; rendus supprimés puis refaits : mêmes empreintes). Mesure du
15/10 : le rendu de l'écran 1.1 ordinateur est identique à l'octet près à celui de `rendu.py` de la sauvegarde (`cmp`),
alors que les deux passent par deux Playwright différents (Python, chromium headless shell 1228 ; verify-kit 1.61.1).
Le script refuse une image `/_blob/` qu'il ne sait pas remplacer : c'est le cas de l'écran 1.2 (question Q3).

Ces fichiers sont les références de l'atelier, jamais des captures du site. La spec refuse de comparer à une référence
dont l'empreinte a changé : un `--update-snapshots` lancé par erreur écraserait l'atelier par le site sans rien dire.

### Mise en état
Chaque écran du site est mis dans l'état exact de son artboard, par un état nommé par écran
(`verify/clairiere/etats/<écran>.mjs`, à partir du lot 0) :
- stockage local posé avant le chargement (`addInitScript`) : prénom, historique et ses messages, formations
  sauvegardées, étapes faites, rendez-vous ;
- jour fictif par `page.clock.setFixedTime` : 10/02/2027 pour Échéances, Rendez-vous et 1.6 (README l.148 et 171) ; le
  jour des autres écrans de la home est une question (Q2) ;
- flux du moteur rendu par `page.route` sur `/api/v1/ask/stream`, au format réel des trames v2 (forme relevée dans
  M v2.py:400-520 et les fixtures existantes `src/lib/api/__fixtures__/trames_v2f_72.jsonl`), remplies avec le texte de
  l'artboard extrait par script de son fichier .dc.html, jamais retapé ;
- états ouverts (menu, Vérifié, Signaler, Tout effacer) atteints par le geste réel ; seule la fiche a une adresse
  (`?fiche=<id>`) pour être reproductible.

### Capture et comparaison
`verify/clairiere/conformite.spec.mjs` : viewport = taille de l'artboard, facteur 2, capture découpée à l'artboard,
`toHaveScreenshot` au seuil par pixel 0 et 0 pixel toléré. Un échec écrit référence, rendu et carte des écarts ;
`verify/clairiere/planche.mjs` en fait la planche côte à côte. La planche passe aussi à l'oracle vision du verify-kit.

Écart accepté : jamais un seuil relâché. Une zone acceptée (par exemple une animation figée différemment) est déclarée
dans `verify/clairiere/ecarts-acceptes.json` par écran, avec son rectangle, sa raison et l'accord daté de Jarvis ou de
Matteo ; elle est masquée (option `mask`) et tout le reste de l'écran reste à 0 pixel.

### Le témoin sait échouer (mesuré le 15/10, CIBLE=atelier, 3 écrans de la coquille)
Levier `VK_ECART`, appliqué à la cible ; chaque levier porte une sonde qui vérifie qu'il a changé une valeur calculée,
sinon le test échoue (un levier sans effet ne prouve rien).

| Levier | 1.1 ordi | 1.1 tél | 1.4 tél | Passages |
|---|---|---|---|---|
| aucun (contrôle d'identité) | vert | vert | vert | 4 sur 4 |
| luminosité +0,4 % (environ 1 niveau sur 255) | rouge, 1 491 356 px | rouge, 835 476 px | rouge, 627 963 px | 2 sur 2 identiques |
| `--creme` décalé d'un niveau | rouge, 36 787 px | vert | vert | 4 sur 5 identiques (le 5e : voir le risque ci-dessous) |
| `--ocre` #E8B04B vers #E2AA45 | rouge, 18 228 px | rouge, 5 686 px | vert | 1 |
| décalage vertical de 2 px, de 1 px | rouge | rouge | rouge | 1 chacun |

Lecture : les verts sous `--creme` et `--ocre` ne sont pas des aveuglements de la comparaison. Ces écrans ne peignent
aucun pixel avec ce jeton : leurs couleurs sont écrites en ligne (`grep -c 'var(--creme)'` = 0 dans les trois fichiers,
1.1 ordi compris ; le pixel de 1.1 ordi vient de la classe `.btn-nouvelle` de clairiere.css). C'est pour cela que le
levier de luminosité existe : il atteint tous les pixels. Planches : `temoin/1.1-ordi-ecart-ocre.png` (écart invisible
à l'oeil, localisé sur le bouton Envoyer et le premier jalon), `temoin/1.1-ordi-ecart-1px.png`,
`temoin/1.4-tel-ecart-luminosite.png`. La colonne « Site » de ces planches est la cible sabotée.

Pourquoi le seuil 0 (prototype du 15/10, écran 1.1) : au seuil par pixel du kit (0,05), le fond du bouton passé de
#F4F1E8 à #EDE6D3 n'est pas vu ; à 0,02 et 0,01 il l'est, mais pas #F2EFE6 ; seul 0 voit les deux.

Risque mesuré, non expliqué : sur les 5 passages sous le levier `--creme`, un seul a rougi les deux écrans téléphone, avec
des écarts sur les glyphes seulement. Cause non établie ; supposé : la police chargée depuis Google Fonts au moment du
rendu. Le lot 0 sert la police depuis des fichiers locaux aux deux bouts (références et site) et rejoue le contrôle
d'identité 10 fois avant toute comparaison du site.

### Jeu réel contre le moteur
Chaque écran du lot est aussi joué une fois en vrai sur l'aperçu Vercel de la branche (vraie question, vrai moteur),
capturé et lu, sans comparaison au pixel puisque le texte de Claire varie. Coût : un tour réel du moteur par écran
concerné (question Q8).

## 3. Traduction de clairiere.css

Principe : aucune valeur n'est retapée ni réinterprétée en classes Tailwind.

1. `clairiere.css` est copié à l'octet dans `src/styles/clairiere.css`. Un test compare son empreinte à celle de
   `docs/refonte-clairiere/atelier/clairiere.css`, avec son témoin de falsification (lot 0).
2. Il est importé hors couche, après Tailwind : une règle hors couche l'emporte sur les couches `base`, `components` et
   `utilities` de Tailwind 4 (cascade des couches ; piège déjà rencontré, mémoire
   `reference_tailwind_v4_layer_components_perd_contre_utility`). L'ancienne palette de `globals.css` est retirée pour
   qu'aucune propriété que clairiere.css ne pose pas (interlignage, lissage) ne fuie : le contrôle d'identité du lot 0 le
   mesure.
3. Police : l'atelier la charge par son nom littéral `'Atkinson Hyperlegible Next'` (clairiere.css `--police`, et 94
   déclarations `font-family` en ligne). `next/font` renomme la famille (nom haché) et obligerait à réécrire ces valeurs.
   Proposition : servir les mêmes fichiers woff2 depuis `public/fonts/` avec une `@font-face` au nom littéral (licence à
   vérifier sur le fichier, supposée SIL OFL). Les valeurs restent identiques. `next/font` connaît la famille (graisses
   200 à 800, `node_modules/next/dist/compiled/@next/font/dist/google/font-data.json`) : solution de repli si la
   comparaison montre un écart.
4. Jetons : les 15 jetons de `:root` restent tels quels et sont exposés à Tailwind par `@theme inline`
   (`--color-foret: var(--foret)`, mêmes noms) pour les rares utilitaires de mise en page.
5. Classes : les composants React portent les noms de classes de l'atelier (`side`, `nav`, `carte-compte`, `aide`,
   `appel`…). Table de correspondance section par section dans `CSS-INVENTAIRE.md` (ligne de la section, classes, nombre
   d'écrans qui les portent) ; une section correspond à un composant et à un lot de CARTE.md. Les 11 classes des seules
   explorations et les 11 classes d'aucun écran restent dans la copie (copie à l'octet) et ne sont portées par aucun
   composant.
6. Styles en ligne : 2 162 attributs sur les 80 écrans, 276 combinaisons distinctes (`CSS-INVENTAIRE.md`). Ils sont
   extraits par script de l'écran (sélecteur -> classe + attribut style), jamais recopiés à la main. Une combinaison
   portée par 3 écrans ou plus devient une classe de `src/styles/clairiere-ecrans.css` avec ses déclarations copiées par
   le script ; les autres restent en `style` sur le composant. Les 5 couleurs en ligne absentes de clairiere.css
   (`#182F21` sur 43 écrans, bas des dégradés verts) restent littérales : aucun jeton n'est inventé.
7. Grain : le SVG `feTurbulence` des surfaces vertes devient un composant `Grain` aux mêmes attributs ; logos : les
   fichiers de `atelier/logos/` servis tels quels (`public/clairiere/`), aux tailles de l'atelier (117 x 27 pour la composition horizontale de la barre latérale, par exemple).

## 4. Plan des lots 1 à 3

| Lot | Écrans (CARTE.md) | Dépend de | Contrats moteur |
|---|---|---|---|
| 0 Fondations | coquille : 1.1 ordi et tél, 1.2, 1.4, menu de 1.5 (5 écrans) | rien | aucun |
| 1 Cœur | 40 : home 1.1 à 1.7 (contenu), Conversation 2.1 à 2.3, Cas sensibles, Pannes et Signaler, Vérifié | lot 0 | C1 à C4 |
| 2 Possibilités et fiche | 8 : 2.4 fiche, page 5 | lot 1 (cartes et signet de la conversation) | C5 |
| 3 Échéances, Rendez-vous (version équipe), Réglages | 18 : page 7, 8.4 et 8.5, page 9 ; 9.3 attend le lot 1 (il agit sur la conversation) | lot 0 | aucun (outil d'agenda à choisir) |
| Hors refonte | 9 : version CIO de Rendez-vous (8.1 à 8.3, 8.1 bis), construite quand il y aura des conseillers (Matteo 12674) | | |

Parallèle : lots 1 et 3 après le lot 0, deux worktrees (proposition de Jarvis, d'accord). Ce qui les rendrait
dépendants est posé au lot 0 pour qu'ils ne se croisent pas :
- `src/lib/clairiere/dates.ts` : types et dates de démo, lus par la frise de la home (lot 1) et par Échéances (lot 3) ;
- type et clé du rendez-vous enregistré, lus par 1.6 (lot 1) et écrits par Rendez-vous (lot 3) ;
- liste des clés de stockage local, pour que « Tout effacer » (lot 3) n'attende pas le lot 1.
Le lot 2 peut tourner en parallèle du lot 3 une fois le lot 1 intégré.

Contrats front / moteur à écrire au début du lot 1 (`docs/refonte-clairiere/contrats/`), puis ordre côté moteur
(OrientIA, depuis origin/main, hors du worktree v2m en pause) :
- C1 Crise structurée : un champ (par exemple `done.crise`) avec l'introduction, les numéros en liste
  {numéro, libellé, détail, horaires} et la phrase de fin, textes ceux de URGENT_RESPONSE (M scope_classifier.py:216-232) ;
  il distingue aussi la crise du hors sujet, que `court_circuit` confond (M routeur.py:291-332). L'ordre d'affichage
  (le 15 en premier) est celui de l'atelier, pas celui du texte du moteur (3114 en premier).
- C2 Numéros de l'encart d'aide : même structure dans `done.aide`, le texte sans les numéros (M routeur.py:166-169).
- C3 Signalements : `POST` d'enregistrement {conversation, tour, motif parmi 3, détail facultatif, question, réponse,
  version}, et un identifiant de tour dans `done` (aujourd'hui absent, M v2.py:515-520). Le lieu de stockage est une
  décision d'architecture (Q9).
- C4 Vérifié : `verification()` rend les fiches lues {id, nom, établissement, commune, type, session}, les pages
  officielles {titre, provenance, lien} et les recherches sans résultat avec leurs filtres (aujourd'hui des comptes
  seulement et pas les `arguments`, M forme.py:161-172, :166).
- C5 (lot 2) Fiche : série de 3 sessions du taux d'accès, coordonnées du lieu, boursiers et part de l'académie si la base
  les a, insertion (exclue de /v2/fiches par conception, M fiches.py:8-9 : décision, Q7).

## 5. Questions

Réponses de Jarvis et de Matteo du 15/10 (16h45 à 17h01) : Q1 `refonte/clairiere` (Matteo 12672) ; Q2 jour fictif
calculé sur dates.ts, proposé 15/01/2027 s'il ne tombe aucune date de démo entre le 15 et le 20 (Jarvis) ; Q3 symbole
sombre, pièce de l'atelier en ligne déposée dans `atelier/_blob/` ; Q4 oui ; Q5 et Q6 avant la bascule, d'ici là l'atelier
tel quel ; Q7 à Q9 au début du lot concerné. Nouvelle : Q10 écran 1.6 (rendez-vous au CIO) face à la version équipe.


- Q1 Cible des PR : branche d'intégration `refonte/clairiere` (proposée) ou `main` (Matteo).
- Q2 Jour fictif de la home : 1.1, 1.3, 1.5 et 1.7 montrent le 20 janvier comme prochaine date, donc un jour antérieur au
  20/01/2027 ; 1.6, Échéances et Rendez-vous sont au 10/02/2027. Quel jour pour les écrans 1.1 à 1.5 et 1.7 ? Je ne le
  choisis pas.
- Q3 Écran 1.2 : le symbole `/_blob/6e925716a704b787457986259ead549e` (26 x 26, sur fond vert) n'est pas dans la sauvegarde.
  Quel fichier de `logos/` est-ce (symbole-sombre.svg, supposé) ? Sa référence ne peut pas être rendue avant.
- Q4 Le prototype (charte du mouvement) n'est pas dans le dépôt : je le copie dans `docs/refonte-clairiere/` au lot 1
  pour l'éclosion, sauf avis contraire.
- Q5 Réglages > À propos renvoie vers « Comment Claire répond ? » et « Confidentialité » (pages reportées) et
  « Accessibilité » (page existante sans écran) : que font ces liens au lancement ?
- Q6 /ai-grand-challenge-2026 et l'encadré « Prototype » : page joignable par son adresse seulement, encadré retiré ?
- Q7 Insertion dans la fiche (lot 2) : l'atelier l'affiche, /v2/fiches l'exclut par conception.
- Q8 Jeu réel : un tour payant du moteur par écran joué ; combien et sur quel accord ?
- Q9 Signalements : où les enregistrer côté moteur (Railway) ?
