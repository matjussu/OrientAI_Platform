# Backlog de la refonte Clairière

Créé le 15/10/2026 (phase A de l'ordre 2026-10-15-1634) : le dépôt n'en avait aucun
(`git ls-tree -r --name-only origin/main | grep -i backlog` vide). Chaque item cite la mesure qui l'ouvre. Un item se
ferme avec la mesure qui le ferme.

## Ouverts

| Item | Lot | Mesure qui l'ouvre |
|---|---|---|
| Renommage : restes visibles (erreurs techniques du flux, prompt de résumé, faux contacts de la réservation) | 1c et 3 | /recit retirée au 1b avec l'ancienne conversation. Erreurs du flux (« OrientIA est temporairement indisponible », route.ts) : non affichées par la conversation Clairière tant que les pannes n'y sont pas (1c, écrans 4.x), à reprendre avec elles. Après le 1a : 36 occurrences ; après le lot 0 : 45 dans src hors tests, dont 15 visibles listées dans la PR du lot 0 (avant : 87 sur fb1ca08, `grep -rno "OrientAI" src --include=*.ts --include=*.tsx \| grep -v '\.test\.' \| wc -l`) |
| Ancienne suite visuelle verify/visual.spec.mjs : 3 baselines rouges par construction | 2 et 3 | 11 rouges sur le lot 0 (police et palette) ; 8 retirées au 1b avec l'ancienne conversation (encart crise, avertissement de fidélité, formes du lot B) ; restent consentement-resume (Rendez-vous, lot 3) et domaines-frise ordi et tél (Mes possibilités, lot 2) |
| Largeurs entre 768 et 1280 px non comparées | 1 à 3 | aucun artboard ; seuil repris de fb1ca08 (AppShell.tsx:34) |
| Sous-titre de la tuile Mes possibilités au retour sans formation sauvegardée | 1 | aucun écran ; tuile sans sous-titre (MenuTelephone.tsx) plutôt qu'un texte inventé |
| Déclaration d'accessibilité : liste des anciens composants audités (TopBar, EmptyState) | avant bascule | src/app/accessibilite/page.tsx:135, :145 ; question Q5 |
| Crise : numéros en champ structuré | 1 | texte seul, M src/rag/scope_classifier.py:216-232 |
| Encart d'aide : numéros en champ structuré | 1 | texte Markdown, M src/v2/routeur.py:166-169 |
| Crise et hors sujet indiscernables côté site | 1 | les deux passent par `court_circuit`, M routeur.py:291-332 |
| Signalements : enregistrement et identifiant de tour | 1 | aucun endpoint (inventaire moteur §7) ; `done` sans identifiant de tour, M v2.py:515-520 |
| Vérifié : listes et filtres des recherches ratées | 1 | comptes seulement, M src/api/forme.py:161-172 ; `arguments` non copiés, :166 |
| done.secours lu nulle part | 1 (1c, pannes) | done.aide et done.court_circuit lus au 1b (src/lib/clairiere/reponse.ts) ; secours seulement dans le schéma (grep, 15/10) |
| Fiche : tendance, coordonnées, boursiers, académie, insertion | 2 | M src/api/fiches.py:8-9, 32-45 ; lat/lon seulement dans M src/v2/outils.py:651, 665 |
| Pages pré-rendues au build qui calculent avec le jour (frise de l'accueil corrigée au 1a ; Échéances au lot 3) | 3 | erreur React 418 dès que le jour du navigateur diffère du jour du build (sonde du 15/10, jour au 10/02/2027) ; correctif de l'accueil : use-apres-hydratation.ts |
| PDF du dossier du jury gardé dans public/ après la suppression de la page | avant bascule | public/dossier-orientai-ai-grand-challenge-2026.pdf, cité par aucune page après le 1a (grep) |
| Recherche : compte « AUCUNE QUESTION » et liste sans terme de la page « Vos questions » | avant bascule | aucun artboard pour ces deux états ; choix du 1a, à valider |
| Liens « Échéances » de l'accueil vers /echeances | 1a | /echeances arrive au lot 3a ; à basculer dès qu'il est dans refonte/clairiere (Raccourcis.tsx, Accueil.tsx), redirection de /calendrier entre-temps |
| Vecteurs SSE existants divergés entre site et moteur (V12 à V17 : `v2f` côté site, `v2l` et `aide: null` côté moteur) | 1 (1b) | sha256 44778a05… (site src/lib/api/__fixtures__/vecteurs_sse_v2.json) contre 7ffef08d… (moteur docs/prod/vecteurs_sse_v2.json, 104ef0a1), 15/10 ; aucun test ne compare les deux copies |
| Cartes de formation : coût annuel, « Non sélective », « Prépa intégrée » absents de la trame `formations` (écran 2.3) | 2 (avec C5), Q16 | 419 formations des trames réelles (trames_v2f_72.jsonl) : 0 coût, 0 sélectivité, 0 prépa intégrée. Q16 B, décision Matteo 12739 : absents au lot 1 (référence dérivée de 2.3, témoins verts), avec C5 au lot 2 |
| Question en attente perdue si la navigation vers la page de la conversation retombe sur un rechargement complet : la question reste sans réponse et sans moyen de relancer | 1 (1c, écran 4.2) | sonde du 15/10 : un `fetch` en échec pendant la navigation interne (« Failed to fetch RSC payload… Falling back to browser navigation ») vide la mémoire du module, aucun tour ne part. À traiter avec la ligne de panne et Réessayer |
| Calendrier 2027 officiel non publié | 3 | TIMELINE_2026 : 24 événements, rien sur Parcoursup 2027 (S src/lib/calendar/timeline.ts:81, mesure vitest du 15/10 citée au README de l'atelier l.36) |
| Réservation inerte, aucun rendez-vous enregistré | 3 | S booking-client.tsx:146-151, 377 |
| Identité de l'atelier : 1 rouge sur 11 passages (faux rouge) | tous | sous-lot 3a, 15/10 : écran 1.2, premier passage de la session, artefact non conservé ; harnais d'origine 3 sur 3 dans la même session ; 10 passages suivants verts. Si ça se reproduit, garder l'artefact (consigne Jarvis) |
| Taille du texte non appliquée à la conversation | 3 (3d) | sous-lot 3b : le réglage est gardé et posé sur html (data-taille-texte, use-a11y-prefs.ts) ; les classes tg-o/tg-t de l'atelier (écran 9.3) s'appliquent à la conversation du lot 1 |
| CSS morte de la lecture facilitée | avant bascule | src/app/globals.css, règles html.a11y-falc (l.284-320 environ) : plus aucune classe a11y-falc posée depuis le sous-lot 3b |
| /accessibilite cite encore A11ySettings et /api/v1/falc-rewrite | avant bascule | src/app/accessibilite/page.tsx:86, :154 ; question Q5 |
| « À propos » : deux lignes sans lien | avant bascule | « Comment Claire répond ? » et « Confidentialité » : pages reportées, lignes rendues sans lien (aria-disabled) ; forme définitive avec Q5 |
| « Effacer l'historique » sans confirmation | 3 ou avant bascule | l'atelier ne dessine de confirmation que pour « Tout effacer » (9.2) ; effacement immédiat |
| Deux contextes réécrivent leur clé vide au montage | 1 ou 3 | après « Tout effacer », orientai_history_v2 et orientai_calendar_completions_v1 reviennent vides au rechargement (reglages.verif.mjs : aucune donnée ne revient, mesure du départ de page) ; aucune donnée, mais la clé existe |
| Liens de l'accueil vers /calendrier | 1 | Accueil.tsx et Raccourcis.tsx (lot 1) ; servis par la redirection 308 vers /echeances (curl, 15/10) |
| Contraste : placeholder sur le récapitulatif vert de Rendez-vous | 3 (3c) | audit axe des références (15/10) : rgba(244,241,232,.6) sur rgba(244,241,232,.08), de 3,64 à 4,75:1 selon le vert ; règle de Matteo (12731) : mesurer sur le fond réel, foncer au point le plus clair du dégradé |
| Contraste : carrousel animé de Mes possibilités vide | 2 | audit axe des références (15/10) : cartes en fondu, 1,55 et 1,72:1 à l'instant mesuré ; règle de Matteo (12731) : carrousel décoratif, cartes conformes à pleine opacité |
| C6 : `done.rendu` et `sources_citees` (appels de source numérotés tirés de la trace, `reponse_citee` avec marqueurs [[id]]) | après le lot 1, Q15 | banc v2l du 13/10 : `reponse_citee` présente sur 73 réponses sur 79 ; estimation côté site : une heure (rendu des pastilles numérotées et des exposants depuis le champ, référence d'origine de 2.2 et 2.3 au lieu de la dérivée) |
| Passage de l'accueil à la conversation : le champ glisse à sa place, la bulle part du champ (420 ms, prototype l. 1353-1372) | sous-lot « mouvement », après le lot 1 et AVANT la bascule (Jarvis 15/10 22h14) | accueil et conversation sont deux routes (le prototype : deux vues d'une page) ; View Transitions, repli en fondu sans l'API, mesuré sur Chrome, Safari et Firefox |
| Pannes non affichées par la conversation Clairière : un tour en échec (réseau, moteur, réponse vide, arrêt) ne montre rien sous la question | 1 (1c, écrans 4.x) | use-tour.ts calcule `panne`, aucun composant ne la lit au 1b (grep, 15/10) |
| Scripts verify/*-prod.verif.mjs (finitions, panneau, v2) pilotent l'ancien site sur l'adresse de prod | bascule | ils visent la prod, qui sert encore fb1ca08 ; à retirer ou réécrire quand la refonte y passe |
| Code mort hors du 1b : CrisisSupport et lib/crisis (1c, cas sensibles) ; ConversationList, primitives ui (card, input, separator, textarea, scroll-area), lib/clairiere/stockage.ts (morts depuis le lot 0) | 1c ; avant bascule (stockage : lot 3) | balayage des imports depuis src/app (15/10, témoin : decouper.ts vu atteint par le panneau) |
| Rouge intermittent sur 2.1 ordinateur, `.hist a.actif` à 34 px au lieu de 32 | 1 | 1 rouge sur 3 passages complets (15/10, artefact écrasé). Course du geste de 2.1 corrigée ensuite (attente de toutes les étapes) : 0 rouge sur 6 passages. Lien plausible, non démontré : fermer après une série plus longue sans rouge |
| Lien du nom des cartes en `#fiche-<id>` ; l'écran 2.4 propose `?fiche=<id>` pour un état reproductible | 2 | Cartes.tsx (lot 1b) ouvre le panneau par le PossibilitesProvider ; l'adresse de la fiche arrive avec le panneau de l'atelier au lot 2 |

## Fermés

| Item | Mesure qui le ferme |
|---|---|
| Conversation : prefs.streamingDisabled et prefs.voiceOutput encore lus (home-chat.tsx) | sous-lot 1b : home-chat.tsx n'est plus que l'accueil Clairière (27 lignes) ; plus aucun lecteur hors de use-a11y-prefs.ts (grep sur src hors tests, 15/10) |
| Bouton micro (dictée) sans effet sur l'accueil | use-dictee.ts (lot 1b) sur l'accueil et la conversation : reconnaissance vocale de MessageInput (fb1ca08) ; use-dictee.test.tsx rejoué sur VueConversation.tsx d'avant : 2 sur 2 rouges (15/10) |
| Mouvement de la conversation (éclosion du symbole pendant l'attente, cascade des étapes) | lot 1b : apparition des étapes, repli, cascade de la réponse, symbole unique qui se pose sur Vérifié, mesurés image par image (conversation-mouvement.verif.mjs, 20 contrôles, témoin sans_mouvement : 6 rouges) ; vidéos normale et réduite ; arbitrage Jarvis 15/10 22h14 |
| Titre reformulé des conversations (Q17) | lot 1b : titre par le relais /api/v1/titre, neutre jusqu'au done, neutre pour toujours après une crise (Q17, décision Matteo 12739) ; 4 titres sur 5 identiques à l'atelier, le 5e corrigé hors ligne (lot1/1A.md) ; 2.1 dans sa zone déclarée |
| Appels de source numérotés (exposants et pastilles numérotées, écrans 2.2, 2.3, 3.x, 6.x) : le moteur écrit « (Organisme) » en clair | Q15 C, décision Matteo 12769 (15/10 22h54) : texte tel que Claire l'écrit, pastilles tirées de « Sources : », pas d'exposants ; référence dérivée de 2.2 ordi et tél, 2.3 ordi (retrait de sup.src), témoins de derivation.verif.mjs verts. Suite : C6, ligne ouverte |
| Écran 1.3, raccourci Rendez-vous : texte de conseiller alors que la prod n'a que l'équipe | décision Matteo 12697 (Q14) ; texte changé, écart déclaré et borné (ecarts-acceptes-lot1.json), 0 pixel hors zone (lot1a/README.md) |
| Défaut du lot 0 : la spec comparait les écrans masqués à « X-masque.png » en vérifiant « X.masque.png » (Playwright réécrit le nom), donc le site à lui-même après le premier passage | trouvé et corrigé par la seconde Claudette (PR #66, nom « -masque » à la source, garde et témoin) ; X-masque.png identique à l'octet à la référence masquée dans les deux worktrees (cmp), donc les conclusions du lot 0 tiennent ; références masquées refaites au 1a |
| Écrans 1.6 variante équipe recopiés depuis la sauvegarde | `cmp` identiques (3 fichiers), seuls fichiers différents (`diff -rq`) ; 1.6 ordi et tél à 0 pixel (lot1a/README.md) |
| « Tout voir » du menu | ouvre /questions (écran 1.7 tél, 0 pixel ; accueil.verif.mjs) |
| Mouvement du menu du téléphone | charte du prototype, mesuré image par image (lot1a/README.md) ; vidéo normal et réduit |
| /ai-grand-challenge-2026 et son lien | page et test retirés (Matteo 12687) ; le lien était déjà retiré au lot 0 |
| Symbole de l'écran 1.2 absent de la sauvegarde | pièce déposée par Jarvis le 15/10 (`atelier/_blob/6e925716a704b787457986259ead549e.svg`, sha256 5ec017b0…68899) ; écran 1.2 du site, qui sert symbole-sombre.svg, à 0 pixel de cette référence (lot 0) |
| Police chargée par le réseau dans les références | servie en local aux deux bouts (verify/clairiere/police.mjs) : mêmes empreintes qu'avec le réseau ; 10 passages d'identité + 10 du site à 5 sur 5 (lot 0, 15/10) |
| Contrôle d'identité site / atelier à 0 pixel sur la coquille | 1.1 ordi, 1.1 tél, 1.2 à 0 pixel ; 1.4 et 1.5 à 0 pixel hors zone acceptée (docs/refonte-clairiere/lot0/README.md) |
| Copie à l'octet de clairiere.css avec témoin | src/lib/clairiere/clairiere.test.ts, rouge sous CLAIRIERE_SABOTAGE=copie (15/10) |
| Jour fictif des écrans de la home | 15/01/2027, calculé (Jarvis 15/10) : seule date de janvier des générateurs = le 20 ; src/lib/clairiere/dates.ts, rouge sous CLAIRIERE_SABOTAGE=jour |
| Mois passés de la frise d'Échéances : contraste 2,97:1 (axe, 15/10) | #6B756D (4,54:1) validé par Matteo (12703), dans l'atelier et le site ; axe 0 violation sur /echeances (sous-lot 3a) |
| Carte de compte et roue ouvraient l'ancien panneau ; fonction d'effacement absente | sous-lot 3b : liens réels vers /reglages, roue active sur la page (écran 9.1) ; effacerTout sur CLES_STOCKAGE (effacement.test.ts, levier CLAIRIERE_SABOTAGE=effacement : 2 rouges) ; « Tout effacer » vérifié de bout en bout (reglages.verif.mjs) |
| Échéances : filtre Master, bouton de tête de la Rentrée, étape passée non cochée, durée du toast | Matteo 12731 (15/10, 20h07) : filtre Master retiré (atelier retouché, 4 fichiers Ech recopiés de la sauvegarde) ; « Ouvrir etudiant.gouv.fr » ; l'étape passée non cochée disparaît ; toast de 8 s |
| Commentaire faux « 27 événements » | S timeline.ts retiré au sous-lot 3a avec buckets.ts et l'ancien calendrier (aucun autre usage : grep sur src, 15/10) ; liens repris et cités dans src/lib/clairiere/echeances.ts |
| Écran 1.6 : rendez-vous au CIO alors que seule la version équipe va en prod | variante équipe posée dans la sauvegarde et validée par Matteo (12678, 15/10) |
| Contraste du texte discret et des placeholders (audit axe des 80 références, 15/10) | Matteo 12731 : règle unique, tout texte à 4,5:1 au moins, foncé au plus proche. clairiere.css e44fae5f : #6B776E -> #67736A (jeton entier : placeholder du champ de question, notes de chiffres, « Pas de chiffres ici »), .signal-champ::placeholder #7B857D -> #6B756D, .champ-r.clair input::placeholder #8A948C -> #6F7971. Références refaites : les 10 écrans qui portent ces règles, et eux seuls (liste attendue calculée à part, identique). axe sur les références : plus aucun de ces trois cas |
