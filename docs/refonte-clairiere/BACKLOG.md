# Backlog de la refonte Clairière

Créé le 15/10/2026 (phase A de l'ordre 2026-10-15-1634) : le dépôt n'en avait aucun
(`git ls-tree -r --name-only origin/main | grep -i backlog` vide). Chaque item cite la mesure qui l'ouvre. Un item se
ferme avec la mesure qui le ferme.

## Ouverts

| Item | Lot | Mesure qui l'ouvre |
|---|---|---|
| Renommage : restes visibles (/recit, erreurs techniques du flux, prompt de résumé, faux contacts de la réservation) | 1b et 3 | après le 3c : 32 occurrences (faux contacts de la réservation retirés avec components/booking) ; après le 1a : 36 occurrences, aucune dans l'accueil (dossier du jury retiré avec /ai-grand-challenge-2026) ; après le lot 0 : 45 occurrences dans src hors tests, dont 15 visibles listées dans la PR du lot 0 (avant : 87 (`grep -rno "OrientAI" src --include=*.ts --include=*.tsx \| grep -v '\.test\.' \| wc -l` sur fb1ca08) + 3 marques coupées par un span) |
| Ancienne suite visuelle verify/visual.spec.mjs : 11 baselines rouges par construction | 1 | 11 rouges sur le lot 0 (police et palette), lecture des planches : mise en page intacte ; à retirer avec les composants qu'elles décrivent |
| Bouton micro (dictée) sans effet sur l'accueil | 1 | Accueil.tsx, à brancher avec le champ de la conversation |
| Mouvement de la conversation (éclosion du symbole pendant l'attente, cascade des étapes) | 1b | charte du prototype (docs/refonte-clairiere/prototype/) ; le menu du téléphone est fait au 1a |
| Largeurs entre 768 et 1280 px non comparées | 1 à 3 | aucun artboard ; seuil repris de fb1ca08 (AppShell.tsx:34) |
| Sous-titre de la tuile Mes possibilités au retour sans formation sauvegardée | 1 | aucun écran ; tuile sans sous-titre (MenuTelephone.tsx) plutôt qu'un texte inventé |
| Déclaration d'accessibilité : liste des anciens composants audités (TopBar, EmptyState) | avant bascule | src/app/accessibilite/page.tsx:135, :145 ; question Q5 |
| Crise : numéros en champ structuré | 1 | texte seul, M src/rag/scope_classifier.py:216-232 |
| Encart d'aide : numéros en champ structuré | 1 | texte Markdown, M src/v2/routeur.py:166-169 |
| Crise et hors sujet indiscernables côté site | 1 | les deux passent par `court_circuit`, M routeur.py:291-332 |
| Signalements : enregistrement et identifiant de tour | 1 | aucun endpoint (inventaire moteur §7) ; `done` sans identifiant de tour, M v2.py:515-520 |
| Vérifié : listes et filtres des recherches ratées | 1 | comptes seulement, M src/api/forme.py:161-172 ; `arguments` non copiés, :166 |
| done.aide, done.court_circuit, done.secours lus nulle part | 1 | grep vide dans S src (inventaire site §3) |
| Fiche : tendance, coordonnées, boursiers, académie, insertion | 2 | M src/api/fiches.py:8-9, 32-45 ; lat/lon seulement dans M src/v2/outils.py:651, 665 |
| Pages pré-rendues au build qui calculent avec le jour (frise de l'accueil corrigée au 1a ; Échéances au lot 3) | 3 | erreur React 418 dès que le jour du navigateur diffère du jour du build (sonde du 15/10, jour au 10/02/2027) ; correctif de l'accueil : use-apres-hydratation.ts |
| PDF du dossier du jury gardé dans public/ après la suppression de la page | avant bascule | public/dossier-orientai-ai-grand-challenge-2026.pdf, cité par aucune page après le 1a (grep) |
| Recherche : compte « AUCUNE QUESTION » et liste sans terme de la page « Vos questions » | avant bascule | aucun artboard pour ces deux états ; choix du 1a, à valider |
| Liens « Échéances » de l'accueil vers /echeances | 1a | /echeances arrive au lot 3a ; à basculer dès qu'il est dans refonte/clairiere (Raccourcis.tsx, Accueil.tsx), redirection de /calendrier entre-temps |
| Vecteurs SSE existants divergés entre site et moteur (V12 à V17 : `v2f` côté site, `v2l` et `aide: null` côté moteur) | 1 (1b) | sha256 44778a05… (site src/lib/api/__fixtures__/vecteurs_sse_v2.json) contre 7ffef08d… (moteur docs/prod/vecteurs_sse_v2.json, 104ef0a1), 15/10 ; aucun test ne compare les deux copies |
| Calendrier 2027 officiel non publié | 3 | TIMELINE_2026 : 24 événements, rien sur Parcoursup 2027 (S src/lib/calendar/timeline.ts:81, mesure vitest du 15/10 citée au README de l'atelier l.36) |
| Identité de l'atelier : 1 rouge sur 11 passages (faux rouge) | tous | sous-lot 3a, 15/10 : écran 1.2, premier passage de la session, artefact non conservé ; harnais d'origine 3 sur 3 dans la même session ; 10 passages suivants verts. Si ça se reproduit, garder l'artefact (consigne Jarvis) |
| Taille du texte non appliquée à la conversation | 3 (3d) | sous-lot 3b : le réglage est gardé et posé sur html (data-taille-texte, use-a11y-prefs.ts) ; les classes tg-o/tg-t de l'atelier (écran 9.3) s'appliquent à la conversation du lot 1 |
| Conversation : prefs.streamingDisabled et prefs.voiceOutput encore lus | 1 | home-chat.tsx l.339-340 ; le hook les rend toujours false depuis le sous-lot 3b (réglages retirés) ; à retirer avec la conversation refaite |
| CSS morte de la lecture facilitée | avant bascule | src/app/globals.css, règles html.a11y-falc (l.284-320 environ) : plus aucune classe a11y-falc posée depuis le sous-lot 3b |
| /accessibilite cite encore A11ySettings et /api/v1/falc-rewrite | avant bascule | src/app/accessibilite/page.tsx:86, :154 ; question Q5 |
| « À propos » : deux lignes sans lien | avant bascule | « Comment Claire répond ? » et « Confidentialité » : pages reportées, lignes rendues sans lien (aria-disabled) ; forme définitive avec Q5 |
| Deux contextes réécrivent leur clé vide au montage | 1 ou 3 | après « Tout effacer », orientai_history_v2 et orientai_calendar_completions_v1 reviennent vides au rechargement (reglages.verif.mjs : aucune donnée ne revient, mesure du départ de page) ; aucune donnée, mais la clé existe |
| Liens de l'accueil vers /calendrier | 1 | Accueil.tsx et Raccourcis.tsx (lot 1) ; servis par la redirection 308 vers /echeances (curl, 15/10) |
| Contraste : placeholder sur le récapitulatif vert de Rendez-vous | 3 (3c) | audit axe des références (15/10) : rgba(244,241,232,.6) sur rgba(244,241,232,.08), de 3,64 à 4,75:1 selon le vert ; règle de Matteo (12731) : mesurer sur le fond réel, foncer au point le plus clair du dégradé |
| Contraste : carrousel animé de Mes possibilités vide | 2 | audit axe des références (15/10) : cartes en fondu, 1,55 et 1,72:1 à l'instant mesuré ; règle de Matteo (12731) : carrousel décoratif, cartes conformes à pleine opacité |
| Rendez-vous : outil d'agenda réel | 3 (après le 3c) | adaptateur fictif en service (src/lib/clairiere/creneaux.ts) ; Google Agenda avec un compte dédié choisi (Matteo 12752) ; liste à créer côté Matteo : _orientai-ref/clairiere-lot3-3c/google-agenda-compte-dedie-a-creer.md ; la page annonce « Le lien de la visio est parti par e-mail », faux tant que l'adaptateur est fictif |
| Rendez-vous : où Ella et Matteo lisent le résumé transmis | 3 | le résumé reste à Clairière (rendez-vous enregistré sur l'appareil de l'élève) ; aucun chemin ne l'amène encore à Ella ou Matteo |
| Rendez-vous : états sans écran à montrer à Matteo | avant bascule | « Résumé en cours… », « Le résumé n'a pas pu être préparé. », « Transmettre un résumé », « Aucun résumé transmis », « Annuler le rendez-vous », message d'e-mail invalide, sélecteur natif de conversation (décisions Jarvis 15/10 21h30) |
| Résumé : prompt écrit pour un conseiller d'orientation | 3 ou avant bascule | src/lib/booking/prompts.ts parle d'OrientAI et d'un conseiller ; l'échange est avec Ella ou Matteo |

## Fermés

| Item | Mesure qui le ferme |
|---|---|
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
| Réservation inerte, conseillers fictifs, adresse aide@orientai.gouv.fr | sous-lot 3c : la page enregistre le rendez-vous (clé clairiere_rendez_vous_v1, lue par l'accueil 1.6 : rendez-vous.verif.mjs) ; booking-client.tsx, components/booking et seeds.ts retirés (grep : aucune occurrence de « aide@orientai » ni de « Claire Lefèvre » dans src) |
| « Effacer l'historique » sans confirmation | toast « Historique effacé. » avec Annuler pendant 8 s (Matteo 12752) ; reglages.verif.mjs : Annuler remet les 3 questions, sans Annuler l'historique reste effacé à 8 s |
