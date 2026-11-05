# Tranche site_1 (110 entrées), dépôt OrientAI_Platform, fichier backlog sur origin/main

## ligne 11 | section : Ouverts
- **Item** : Renommage : restes visibles (erreurs techniques du flux, prompt de résumé, faux contacts de la réservation)
- **Lot** : 3
- **Mesure qui l'ouvre** : après le 3c : 32 occurrences (faux contacts de la réservation retirés avec components/booking). /recit retirée au 1b avec l'ancienne conversation. Erreurs du flux (route.ts) : jamais affichées depuis le 1c (une phrase calme par panne, le message du relais reste dans l'état) ; après le 1c : 20 occurrences dans src hors tests (même grep). Après le 1a : 36 occurrences ; après le lot 0 : 45 dans src hors tests, dont 15 visibles listées dans la PR du lot 0 (avant : 87 sur fb1ca08, `grep -rno "OrientAI" src --include=*.ts --include=*.tsx \| grep -v '\.test\.' \| wc -l`)

## ligne 12 | section : Ouverts
- **Item** : Ancienne suite visuelle verify/visual.spec.mjs : 3 baselines rouges par construction
- **Lot** : 2 et 3
- **Mesure qui l'ouvre** : 11 rouges sur le lot 0 (police et palette) ; 8 retirées au 1b avec l'ancienne conversation (encart crise, avertissement de fidélité, formes du lot B) ; domaines-frise ordi et tél retirées au lot 2 avec l'ancienne Mes possibilités ; reste consentement-resume (Rendez-vous, lot 3). Mesuré le 30/10 (F1, lot Dauphine) : ce n'est plus un écart de pixels, le test EXPIRE, le bouton « J'accepte, générer le résumé » n'existe plus dans `src` de main (38b65aa) ; à retirer ou à réécrire contre la page Rendez-vous de la refonte

## ligne 13 | section : Ouverts
- **Item** : Largeurs entre 768 et 1280 px non comparées
- **Lot** : 1 à 3
- **Mesure qui l'ouvre** : aucun artboard ; seuil repris de fb1ca08 (AppShell.tsx:34)

## ligne 14 | section : Ouverts
- **Item** : Sous-titre de la tuile Mes possibilités au retour sans formation sauvegardée
- **Lot** : 1
- **Mesure qui l'ouvre** : aucun écran ; tuile sans sous-titre (MenuTelephone.tsx) plutôt qu'un texte inventé

## ligne 15 | section : Ouverts
- **Item** : Déclaration d'accessibilité : liste des anciens composants audités (TopBar, EmptyState)
- **Lot** : avant bascule
- **Mesure qui l'ouvre** : src/app/accessibilite/page.tsx:135, :145 ; question Q5

## ligne 16 | section : Ouverts
- **Item** : Signalements : M2 déployé, écriture sur le volume NON mesurée
- **Lot** : 1 (avant la bascule)
- **Mesure qui l'ouvre** : M2 (OrientIA #276) fusionné (fb5bf25) et déployé le 16/10 sur go de Matteo 12803 : Railway 01630809 SUCCESS ; POST /v2/signalements sans clé rend 401, une route inexistante 404 dans le même run ; canary /health de Jarvis vert. Témoin d'écriture (POST témoin, lecture par railway ssh, retrait de la ligne) refusé par le classifieur, non contourné. Reco à Matteo 12812 : un test d'écriture du dossier des signalements dans /health, livré avec la PR moteur C5

## ligne 17 | section : Ouverts
- **Item** : Vérifié : listes et filtres des recherches ratées
- **Lot** : 1
- **Mesure qui l'ouvre** : comptes seulement, M src/api/forme.py:161-172 ; `arguments` non copiés, :166

## ligne 18 | section : Ouverts
- **Item** : Fiche : tendance, coordonnées, boursiers, académie, insertion
- **Lot** : 2
- **Mesure qui l'ouvre** : M src/api/fiches.py:8-9, 32-45 ; lat/lon seulement dans M src/v2/outils.py:651, 665 ; contrat C5 proposé (contrats/C5-fiche.md), couverture mesurée (lot2/README.md, section 2) ; insertion : Q7 B (Matteo 12803)

## ligne 19 | section : Ouverts
- **Item** : Pages pré-rendues au build qui calculent avec le jour (frise de l'accueil corrigée au 1a ; Échéances au lot 3)
- **Lot** : 3
- **Mesure qui l'ouvre** : erreur React 418 dès que le jour du navigateur diffère du jour du build (sonde du 15/10, jour au 10/02/2027) ; correctif de l'accueil : use-apres-hydratation.ts

## ligne 20 | section : Ouverts
- **Item** : PDF du dossier du jury gardé dans public/ après la suppression de la page
- **Lot** : avant bascule
- **Mesure qui l'ouvre** : public/dossier-orientai-ai-grand-challenge-2026.pdf, cité par aucune page après le 1a (grep)

## ligne 21 | section : Ouverts
- **Item** : Recherche : compte « AUCUNE QUESTION » et liste sans terme de la page « Vos questions »
- **Lot** : avant bascule
- **Mesure qui l'ouvre** : aucun artboard pour ces deux états ; choix du 1a, à valider ; liste sans terme et sans question : phrase du menu « Elles s'afficheront ici. » depuis le lot A (21/10, A5)

## ligne 22 | section : Ouverts
- **Item** : Liens « Échéances » de l'accueil vers /echeances
- **Lot** : 1a
- **Mesure qui l'ouvre** : /echeances arrive au lot 3a ; à basculer dès qu'il est dans refonte/clairiere (Raccourcis.tsx, Accueil.tsx), redirection de /calendrier entre-temps

## ligne 23 | section : Ouverts
- **Item** : Vecteurs SSE existants divergés entre site et moteur (V12 à V17 : `v2f` côté site, `v2l` et `aide: null` côté moteur)
- **Lot** : 1 (1b)
- **Mesure qui l'ouvre** : sha256 44778a05… (site src/lib/api/__fixtures__/vecteurs_sse_v2.json) contre 7ffef08d… (moteur docs/prod/vecteurs_sse_v2.json, 104ef0a1), 15/10 ; aucun test ne compare les deux copies

## ligne 24 | section : Ouverts
- **Item** : Cartes de formation : coût annuel, « Non sélective », « Prépa intégrée » absents de la trame `formations` (écran 2.3)
- **Lot** : 2 (avec C5), Q16
- **Mesure qui l'ouvre** : 419 formations des trames réelles (trames_v2f_72.jsonl) : 0 coût, 0 sélectivité, 0 prépa intégrée. Q16 B, décision Matteo 12739 : absents au lot 1 (référence dérivée de 2.3, témoins verts), avec C5 au lot 2 ; dans C5 (trame `formations`)

## ligne 25 | section : Ouverts
- **Item** : Identité de l'atelier : 1 rouge sur 11 passages (faux rouge)
- **Lot** : tous
- **Mesure qui l'ouvre** : sous-lot 3a, 15/10 : écran 1.2, premier passage de la session, artefact non conservé ; harnais d'origine 3 sur 3 dans la même session ; 10 passages suivants verts. Si ça se reproduit, garder l'artefact (consigne Jarvis)

## ligne 26 | section : Ouverts
- **Item** : CSS morte de la lecture facilitée
- **Lot** : avant bascule
- **Mesure qui l'ouvre** : src/app/globals.css, règles html.a11y-falc (l.284-320 environ) : plus aucune classe a11y-falc posée depuis le sous-lot 3b

## ligne 27 | section : Ouverts
- **Item** : /accessibilite cite encore A11ySettings et /api/v1/falc-rewrite
- **Lot** : avant bascule
- **Mesure qui l'ouvre** : src/app/accessibilite/page.tsx:86, :154 ; question Q5

## ligne 28 | section : Ouverts
- **Item** : « À propos » : deux lignes sans lien
- **Lot** : avant bascule
- **Mesure qui l'ouvre** : « Comment Claire répond ? » et « Confidentialité » : pages reportées, lignes rendues sans lien (aria-disabled) ; forme définitive avec Q5

## ligne 29 | section : Ouverts
- **Item** : Deux contextes réécrivent leur clé vide au montage
- **Lot** : 1 ou 3
- **Mesure qui l'ouvre** : après « Tout effacer », orientai_history_v2 et orientai_calendar_completions_v1 reviennent vides au rechargement (reglages.verif.mjs : aucune donnée ne revient, mesure du départ de page) ; aucune donnée, mais la clé existe

## ligne 30 | section : Ouverts
- **Item** : Liens de l'accueil vers /calendrier
- **Lot** : 1
- **Mesure qui l'ouvre** : Accueil.tsx et Raccourcis.tsx (lot 1) ; servis par la redirection 308 vers /echeances (curl, 15/10)

## ligne 31 | section : Ouverts
- **Item** : Contraste : placeholder sur le récapitulatif vert de Rendez-vous
- **Lot** : 3 (3c)
- **Mesure qui l'ouvre** : audit axe des références (15/10) : rgba(244,241,232,.6) sur rgba(244,241,232,.08), de 3,64 à 4,75:1 selon le vert ; règle de Matteo (12731) : mesurer sur le fond réel, foncer au point le plus clair du dégradé ; corrigé au 3c (clairiere.css 1a4cff9d, placeholder à .64) : mesurer au point le plus clair du dégradé avant de fermer

## ligne 32 | section : Ouverts
- **Item** : C6 : `done.rendu` et `sources_citees` (appels de source numérotés tirés de la trace, `reponse_citee` avec marqueurs [[id]])
- **Lot** : après le lot 1, Q15
- **Mesure qui l'ouvre** : banc v2l du 13/10 : `reponse_citee` présente sur 73 réponses sur 79 ; estimation côté site : une heure (rendu des pastilles numérotées et des exposants depuis le champ, référence d'origine de 2.2 et 2.3 au lieu de la dérivée)

## ligne 33 | section : Ouverts
- **Item** : Mouvement sous WebKit (Safari) : l'avis disparaît au milieu d'une transition de page
- **Lot** : étape 2 du mouvement
- **Mesure qui l'ouvre** : WebKit 26.5 lance sur cette machine depuis le 16/10 ; transitions.verif.mjs NAVIGATEURS=webkit : 124 sur 126, les 2 rouges sur le contrôle F (avis visible et immobile au milieu de la transition : 100 % et 98,4 % de pixels changés, ordinateur et téléphone), identiques sur main 2c18ffe et sur la branche du lot 2115 (16/10). Relevé envoi -> Claire sous WebKit : 669 à 1 811 ms, charge 2,6 à 3 sur 4 cœurs

## ligne 34 | section : Ouverts
- **Item** : Scripts verify/*-prod.verif.mjs (finitions, panneau, v2) pilotent l'ancien site sur l'adresse de prod
- **Lot** : bascule
- **Mesure qui l'ouvre** : ils visent la prod, qui sert encore fb1ca08 ; à retirer ou réécrire quand la refonte y passe

## ligne 35 | section : Ouverts
- **Item** : Code mort hors du 1b : ConversationList, primitives ui (card, input, separator, textarea, scroll-area), lib/clairiere/stockage.ts (morts depuis le lot 0)
- **Lot** : avant bascule (stockage : lot 3)
- **Mesure qui l'ouvre** : balayage des imports depuis src/app (15/10, témoin : decouper.ts vu atteint par le panneau)

## ligne 36 | section : Ouverts
- **Item** : Rouge intermittent sur 2.1 ordinateur, `.hist a.actif` à 34 px au lieu de 32
- **Lot** : 1
- **Mesure qui l'ouvre** : 1 rouge sur 3 passages complets (15/10, artefact écrasé). Course du geste de 2.1 corrigée ensuite (attente de toutes les étapes) : 0 rouge sur 6 passages. Lien plausible, non démontré : fermer après une série plus longue sans rouge

## ligne 37 | section : Ouverts
- **Item** : Lien du nom des cartes en `#fiche-<id>` ; l'écran 2.4 propose `?fiche=<id>` pour un état reproductible
- **Lot** : 2
- **Mesure qui l'ouvre** : Cartes.tsx (lot 1b) ouvre le panneau par le PossibilitesProvider ; l'adresse de la fiche arrive avec le panneau de l'atelier au lot 2

## ligne 38 | section : Ouverts
- **Item** : Rendez-vous : outil d'agenda réel
- **Lot** : 3 (après le 3c)
- **Mesure qui l'ouvre** : adaptateur fictif en service (src/lib/clairiere/creneaux.ts) ; Google Agenda avec un compte dédié choisi (Matteo 12752) ; liste à créer côté Matteo : _orientai-ref/clairiere-lot3-3c/google-agenda-compte-dedie-a-creer.md ; la page annonce « Le lien de la visio est parti par e-mail », faux tant que l'adaptateur est fictif ; grille décidée (Matteo 12755) et codée dans GRILLE ; texte de l'invitation décidé ; vue mois sur 14 jours, écart voulu avec 8.1 bis

## ligne 39 | section : Ouverts
- **Item** : Rendez-vous : où Ella et Matteo lisent le résumé transmis
- **Lot** : 3
- **Mesure qui l'ouvre** : le résumé reste à Clairière (rendez-vous enregistré sur l'appareil de l'élève) ; aucun chemin ne l'amène encore à Ella ou Matteo

## ligne 40 | section : Ouverts
- **Item** : Rendez-vous : états sans écran à montrer à Matteo
- **Lot** : avant bascule
- **Mesure qui l'ouvre** : « Résumé en cours… », « Le résumé n'a pas pu être préparé. », « Transmettre un résumé », « Aucun résumé transmis », « Annuler le rendez-vous », message d'e-mail invalide, sélecteur natif de conversation (décisions Jarvis 15/10 21h30)

## ligne 41 | section : Ouverts
- **Item** : Résumé : prompt écrit pour un conseiller d'orientation
- **Lot** : 3 ou avant bascule
- **Mesure qui l'ouvre** : src/lib/booking/prompts.ts parle d'OrientAI et d'un conseiller ; l'échange est avec Ella ou Matteo

## ligne 42 | section : Ouverts
- **Item** : Secours du moteur sans « Sources : »
- **Lot** : moteur, quand utile
- **Mesure qui l'ouvre** : 29 secours réels des bancs sur 29 sans ligne « Sources : » (pipeline._secours, 094f628) ; le site tire les pastilles de 4.1 des sources des chiffres des cartes (accord Jarvis 15/10 23h30) ; si le moteur écrit un jour ses sources, elles prennent le pas

## ligne 43 | section : Ouverts
- **Item** : Les 3 chiffres d'une carte choisis selon la question (README de l'atelier : admission, débouchés, lieu)
- **Lot** : 2 (avec C5)
- **Mesure qui l'ouvre** : règle non implémentée : places, candidats si présents, proposition (accord Jarvis 15/10 23h30, point 4)

## ligne 44 | section : Ouverts
- **Item** : Place des cartes dans le texte (3.4 : sous l'intertitre « À TOULOUSE »)
- **Lot** : après le lot 1, si Matteo y tient
- **Mesure qui l'ouvre** : le moteur ne transmet aucune position : OrientIA src/api/forme.py n'envoie pas de place, designation.retirer enlève les marqueurs [[id]] ; le site pose les cartes sous l'essentiel, 3.4 comparé à une référence dérivée par déplacement (décision Jarvis 15/10 23h33, à confirmer par Matteo). Option : garder un repère de position dans le texte côté moteur (designation) et le lire côté site ; estimation : une demi-journée moteur (repère, vecteurs, test) et une heure site

## ligne 45 | section : Ouverts
- **Item** : Limite de débit des signalements partagée entre tous les élèves
- **Lot** : M2
- **Mesure qui l'ouvre** : le relais du site n'envoie pas l'adresse de l'élève (route.ts, comme pour le flux) ; le moteur compte par `x-forwarded-for`, donc par adresse de la fonction Vercel : 10 signalements par minute pour tous (OrientIA src/api/server.py, M2). Sans effet tant que les volumes sont faibles ; à trancher avant la bascule

## ligne 46 | section : Ouverts
- **Item** : Signaler du téléphone : fermer en glissant vers le bas
- **Lot** : étape 2 du mouvement
- **Mesure qui l'ouvre** : ligne « Feuille glissée vers le bas » de la charte ; posée pour le menu le 16/10 (ordre 2115) et pour la fiche le 21/10 (ordre 2026-10-21-0827, item fermé) ; reste Signaler, même mécanisme (useMouvementFeuille, useGlisserFeuille)

## ligne 47 | section : Ouverts
- **Item** : Confirmation « Merci, c'est transmis. » : 5 s, durée choisie
- **Lot** : 1
- **Mesure qui l'ouvre** : aucune durée dans l'atelier ; Échéances garde son toast 8 s parce qu'il porte Annuler

## ligne 48 | section : Ouverts
- **Item** : Taille « Grand » sans effet sur la conversation
- **Lot** : 3, à valider
- **Mesure qui l'ouvre** : seul « Très grand » a un écran (9.3, classes tg-o et tg-t) ; « Grand » ne change donc que Réglages ; proposition : valeurs intermédiaires entre normal et très grand, à dessiner dans l'atelier

## ligne 49 | section : Ouverts
- **Item** : Lieux à plus de 20 km de leur commune, dont psup:42672 (orthoptie, Paris Cité) placé à Mayotte
- **Lot** : moteur, données
- **Mesure qui l'ouvre** : phase A du lot 2 : 5 lieux sur 2 939 Parcoursup (couverture_fiche.json, base 8f1827b322de)

## ligne 50 | section : Ouverts
- **Item** : Noms de département des masters absents, deux graphies pour 6 codes
- **Lot** : moteur
- **Mesure qui l'ouvre** : phase A du lot 2 (couverture_fiche.json) ; réglé par la règle de C5 (nom le plus fréquent)

## ligne 51 | section : Ouverts
- **Item** : « Prépa intégrée » sans champ dans la base
- **Lot** : 2 (C5), Q16
- **Mesure qui l'ouvre** : règle sur formation.filiere « Formation d'ingénieur Bac + 5 » : 11 formations, 0 dans les trames réelles (phase A du lot 2)

## ligne 52 | section : Ouverts
- **Item** : Couleurs des types : licence et école presque confondues en deutéranopie
- **Lot** : atelier, si Matteo le demande
- **Mesure qui l'ouvre** : 16/10, simulation Machado 2009 : écart CIEDE2000 1,6 sur les barres, 0,3 sur les pistes du téléphone ; le nom dit le type ; non corrigé (Matteo 12807) ; piste école en #C4C1B6 suffirait (écart 5,3)

## ligne 53 | section : Ouverts
- **Item** : verify-kit : `reducedMotion: 'reduce'` de visual.config.mjs jamais appliqué, tous projets
- **Lot** : outillage, hors lot
- **Mesure qui l'ouvre** : 16/10 : option de `use` inconnue de Playwright Test (matchMedia false dans le runner) ; corrigé pour Clairière par écran (nature « mouvement réduit ») ; dans le kit, passer par `contextOptions` change le rendu des autres projets : à décider avec Jarvis

## ligne 54 | section : Ouverts
- **Item** : e2e de l'ancienne conversation : 9 rouges depuis le 1b
- **Lot** : avant bascule
- **Mesure qui l'ouvre** : 16/10 : mêmes 9 tests rouges sur 46557a0 (tête de 1b, copie jetable) et sur le lot 2 (orientia-stream, orientia-v2, orientia-error-propagation, screen-reader-cues) ; à réécrire sur la conversation Clairière ou à retirer

## ligne 55 | section : Ouverts
- **Item** : Anciens harnais de Mes possibilités (verify/possibilites.verif.mjs, verify/domaines.verif.mjs)
- **Lot** : avant bascule
- **Mesure qui l'ouvre** : ils visent l'ancienne page (filtres par domaine, « Voir les N autres »), retirée au lot 2

## ligne 56 | section : Ouverts
- **Item** : Hook des fondus copié dans Échéances, Réglages, Rendez-vous, Mes possibilités
- **Lot** : avant bascule
- **Mesure qui l'ouvre** : quatre copies de useFondus (grep) ; à mettre en commun

## ligne 57 | section : Ouverts
- **Item** : sonner encore chargé hors du parcours : Toaster du layout (src/app/layout.tsx, components/ui/sonner.tsx) et ConversationItem.tsx (code mort)
- **Lot** : avant bascule, avec le retrait des anciens écrans
- **Mesure qui l'ouvre** : 16/10, après #82 : plus aucun import de sonner dans le parcours Clairière (grep) ; ces deux-là ne servent qu'aux pages anciennes (Jarvis, 12848)

## ligne 58 | section : Ouverts
- **Item** : Fiche 2.4 au téléphone : feuille du bas (le recul de la page est retiré, décision du 16/10, ordre 2115 : page en place sous le voile, fiche-tel.verif.mjs)
- **Lot** : 2, après le sous-lot mouvement
- **Mesure qui l'ouvre** : pont provisoire : sous 768 px l'ancien panneau (PanneauFiche.tsx) reste en service ; pageEnRecul et 2 conditions de Coquille.tsx à poser sur la Coquille à jour (Jarvis 16/10) ; panneau.test.tsx part avec le pont

## ligne 59 | section : Ouverts
- **Item** : Vue agrandie de la carte : une seule épingle (le prototype pose les lieux de la réponse)
- **Lot** : à arbitrer (Matteo)
- **Mesure qui l'ouvre** : F3 du 16/10 : il faudrait les fiches de toutes les cartes de la réponse (f3/README.md)

## ligne 60 | section : Ouverts
- **Item** : Vue agrandie : « Ouvrir dans Plans » et épingle cliquable non posés
- **Lot** : décision (Jarvis 16/10 18h07 : rien n'envoie la position à un tiers sans décision)
- **Mesure qui l'ouvre** : prototype : `cg-plans` et « Écran à dessiner » sur l'épingle (f3/README.md)

## ligne 61 | section : Ouverts
- **Item** : Vue agrandie : lisière de l'extrait visible au niveau France (ligne droite à 41,3° N sous l'Espagne)
- **Lot** : cosmétique
- **Mesure qui l'ouvre** : planche-tel.png, 2e vue (f3/README.md)

## ligne 62 | section : Ouverts
- **Item** : Chrome sous Windows : pmtiles demande `cache: no-store`, chaque ouverture repasse par le CDN
- **Lot** : à mesurer sur un vrai Windows
- **Mesure qui l'ouvre** : code de FetchSource, pmtiles 4.5.0 ; transfert Blob compté à chaque fois (Hobby : 10 Go par mois, environ 768 Ko par ouverture)

## ligne 63 | section : Ouverts
- **Item** : Cartes de la conversation : coût, « Non sélective », « Prépa intégrée » de C5 pas encore affichés
- **Lot** : 2 (avec C5 déployé)
- **Mesure qui l'ouvre** : la trame les portera (C5, section 3) ; 2.3 et la conversation de 2.4 gardent les dérivations de Q16 d'ici là

## ligne 64 | section : Ouverts
- **Item** : Texte du moteur : intitulés bruts et sigles à points, alors que les cartes sont nettoyées (#85)
- **Lot** : avant bascule, moteur
- **Mesure qui l'ouvre** : intitulé brut dans 11 tours sur 72 (8 conversations), sigle à points dans 2 (planches-reelles/DEFAUTS.md, n° 6)

## ligne 65 | section : Ouverts
- **Item** : Texte du moteur qui redit les cartes en liste
- **Lot** : à arbitrer, moteur
- **Mesure qui l'ouvre** : 209 cartes sur 419 (50 %) ont leur établissement redit dans le texte ; au moins la moitié des cartes redite dans 32 tours sur 55 (planches-reelles/DEFAUTS.md, n° 7)

## ligne 66 | section : Ouverts
- **Item** : Mal-être fort classé « léger » par le moteur (encart à la fin au lieu d'en tête)
- **Lot** : à arbitrer, moteur
- **Mesure qui l'ouvre** : 1 cas sur 1 posé au moteur de prod le 16/10 (« je pleure tous les soirs, je suis épuisée… ») (planches-reelles/DEFAUTS.md, n° 9)

## ligne 67 | section : Ouverts
- **Item** : Noms de cartes avec une redite restante après #86
- **Lot** : cosmétique
- **Mesure qui l'ouvre** : 9 cartes sur 419 affichées, 8 noms distincts, 7 conversations (planches-reelles/DEFAUTS.md, n° 11)

## ligne 68 | section : Ouverts
- **Item** : Lieu de la carte sur deux lignes, souvent coupé au trait d'union
- **Lot** : cosmétique
- **Mesure qui l'ouvre** : 127 lieux sur 419 au téléphone, 30 à l'ordinateur (lignes peintes comptées, témoin Saint-Martin-d'Hères) (planches-reelles/DEFAUTS.md, n° 12)

## ligne 69 | section : Ouverts
- **Item** : Recherches toutes vides sans fiche : aucun badge, aucune trace des recherches
- **Lot** : à arbitrer
- **Mesure qui l'ouvre** : 1 tour sur 72 (G5-01, tour 3), badgeVerifie sans fiche ni page (planches-reelles/DEFAUTS.md, n° 13)

## ligne 70 | section : Ouverts
- **Item** : C4-02 réaligné le 16/10 (fait)
- **Lot** : site et moteur
- **Mesure qui l'ouvre** : décision Matteo 12886 portée par le vecteur (affichage seul : section INFORMATIONS DE CLAIRIÈRE) ; trame et moteur inchangés ; dérivation de reponse.test.ts retirée ; copie et empreinte côté moteur dans la PR liée

## ligne 71 | section : Ouverts
- **Item** : Titre de notre page « Repères et renvois » (citée sous « Clairière ») à aligner éventuellement sur « informations » côté moteur
- **Lot** : moteur
- **Mesure qui l'ouvre** : Matteo 12897 (16/10) : le site dit « D'après les informations de Clairière » et « INFORMATIONS DE CLAIRIÈRE » ; le titre de la page vient du moteur, data/procedures/sources.json l.1258-1260 (clairiere-reperes), non modifié

## ligne 72 | section : Ouverts
- **Item** : Minuterie de la scène (setTimeout de 420 ms au montage, page-conversation.tsx:55) qui part en retard quand le fil principal est occupé : Claire arrive tard
- **Lot** : produit, à arbitrer (pas traité, décision Jarvis du 16/10)
- **Mesure qui l'ouvre** : étude du 16/10 (140 passages, _orientai-ref/clairiere-reel/outils/etude-transitions.mjs) : porte (Claire moins arrivée de la bulle) de 428 à 490 ms le plus souvent, de 870 à 1 087 ms dans 6 passages sur 140 (et 868 ms dans un passage de transitions.verif), un seul montage mesuré ; envoi -> Claire au-delà de 1 000 ms sous Firefox dans 28 passages sur 70 à charge 3,8-5 (14 sur 40 dans le journal sauvegardé etude-transitions/etude-repos.log, 14 sur 30 relevés au terminal seulement), sous Chromium 1 sur 30, et 0 sur 40 à charge 1,1-1,3 ; la navigation accueil -> conversation glisse aussi (bulle jusqu'à 1 016 ms sous Firefox). Relevé désormais à chaque passage de transitions.verif (RELEVE, avec la charge)

## ligne 73 | section : Ouverts
- **Item** : Limite de débit par élève : le moteur compte par adresse de sortie de la fonction Vercel, pas par élève (quota partagé par tous les élèves d'une instance)
- **Lot** : avant diffusion publique (Matteo 12902 : pas pour la prod de test)
- **Mesure qui l'ouvre** : 16/10, 3 appels /api/v2/fiches depuis un navigateur : `srcIp` 54.165.165.137 dans `railway logs --http` du moteur, jamais l'IP publique du poste (relevée par api.ipify.org, non recopiée) ; options et reco (A règle WAF + B empreinte HMAC vers le moteur) : limite-de-debit-phase1.md ; A REFUSÉE sur Hobby (« Rate limiting is not available for this plan (401) », Jarvis 16/10 16h25), disponible au passage en Pro prévu avant diffusion publique ; phase 2 en attente de go

## ligne 74 | section : Ouverts
- **Item** : /api/v1/titre et /api/v1/summarize appellent Mistral en direct avec la clé du site, sans aucune limite
- **Lot** : avant diffusion publique
- **Mesure qui l'ouvre** : route.ts l.572-589 et /v1/summarize : aucun limiteur (`git grep -iE "ratelimit\|rate.?limit\|upstash"` sur src hors tests, 16/10) ; seul le point de contrôle anti-bot de Vercel les protège, et un navigateur automatisé le passe (mesure du 16/10) ; couvert par l'option A de limite-de-debit-phase1.md, qui attend le passage en Pro ; filet en attendant : plafond de dépense sur la clé Mistral, à poser par Matteo

## ligne 75 | section : Ouverts
- **Item** : Signalement de test de la bascule, À IGNORER dans les signalements
- **Lot** : à l'ouverture des signalements
- **Mesure qui l'ouvre** : contrôle après bascule (décision Jarvis 16/10) : un signalement réel, motif « autre », detail « TEST de contrôle après bascule, à ignorer (Claudette 2) », conversation_id « controle-bascule », tour_id FIXE « controle-bascule-2026-10-16 » (le moteur rend le même id à chaque relance : une ligne au plus dans signalements.jsonl du volume, gardée 12 mois) ; script ~/projets/_orientai-ref/clairiere-bascule/controle-bascule.mjs --signalement

## ligne 76 | section : Ouverts
- **Item** : Variable ORIENTIA_BACKEND_VERSION de l'env Production Vercel : orpheline
- **Lot** : après la bascule
- **Mesure qui l'ouvre** : 16/10 : définie en Production (`vercel env ls production`, noms seuls), lue par aucun code ni de fb1ca08 ni de la refonte (`git grep process.env` sur src et next.config.ts) ; aucun effet ; on n'y touche pas avant la bascule (décision Jarvis 16/10)

## ligne 77 | section : Ouverts
- **Item** : Gate a11y de la CI vert sur rien : l'étape `pnpm test:a11y` (job « vitest-axe + eslint jsx-a11y ») exécute 0 test
- **Lot** : avant diffusion publique (décision Jarvis du 16/10, option b)
- **Mesure qui l'ouvre** : run 38913750632 (PR #102, 16/10) : « Test Files 36 skipped (36) », « Tests 302 skipped (302) », étape verte ; même compte en local sur 2e9dc75. Le filtre `--testNamePattern "a11y"` visait 19 fichiers de fb1ca08, tous retirés avec l'ancienne interface. axe tourne bien, mais hors CI, dans 9 scripts verify-kit de la refonte : verify/clairiere/{accueil,conversation-a11y,coquille,echeances,fiche-tel,pannes,possibilites,reglages,rendez-vous}.verif.mjs (`git grep -lE "axe\.run\|axe-core" -- verify`, 13 fichiers dont 4 visent l'ancien site). À faire : brancher ces 9 en CI, et rendre l'étape rouge quand elle exécute 0 test

## ligne 78 | section : Ouverts
- **Item** : Région live du fil : annonce réelle au lecteur d'écran non mesurée
- **Lot** : avant diffusion publique
- **Mesure qui l'ouvre** : ordre 2026-10-16-1720 : `.fil` en role=log, aria-live polite, aria-relevant additions ; question en article atomique ; réponse en article « Réponse de Claire » sans aria-atomic (ouvrir « Vérifié » ferait relire toute la réponse) ; vérifié par les attributs et par le contenu de la région (tests/e2e/screen-reader-cues.spec.ts), jamais par NVDA ni VoiceOver. Deux annonces possibles à écouter : région des étapes imbriquée (page-conversation.tsx, `.claire` aria-live), et symbole « Claire réfléchit » ajouté au fil à chaque tour

## ligne 79 | section : Ouverts
- **Item** : Regex d'identité du moteur aveugle au vouvoiement et aux formes familières : « qui êtes-vous ? », « êtes-vous humain ? », « vous êtes une IA ? », « t'es une vraie personne ? », « je parle à un robot ? », « c'est un humain qui répond ? » ne reçoivent pas le texte figé « Je suis Claire, l'intelligence artificielle de Clairière »
- **Lot** : moteur, avant diffusion publique
- **Mesure qui l'ouvre** : sonde hors ligne du 20/10 sur une copie git archive d'OrientIA origin/main 377bb84a (ordre 2026-10-20-1505, _orientai-ref/mention-ia-2026-10-20/PHASE1.md) : `detect_identity_signals_regex` (src/rag/scope_classifier.py:114) ne voit que les formes au tutoiement (« tu es un humain ? » : identity, témoin positif) ; ces questions partent au filtre puis au cerveau, et la fiche « Comment je fonctionne » (« Je suis une intelligence artificielle, pas une personne ») n'est proposée que si `demande_sur_claire` les reconnaît (non pour « qui êtes-vous ? », « êtes-vous humain ? », « c'est un humain qui répond ? ») ; leur réponse réelle n'est pas mesurée

## ligne 80 | section : Ouverts
- **Item** : Bloc d'étapes peut-être vide plus d'une minute pendant un tour long (réserve de Q1)
- **Lot** : produit, à mesurer (STOP Matteo 12917 avant la 3e question)
- **Mesure qui l'ouvre** : prod du 16/10 15:01-15:04Z, « BUT informatique à Toulouse ? », deux questions (_orientai-ref/clairiere-bascule/question-horodatee.mjs, prod-horodatee.json) : Q1 premières en-têtes du flux à 16,3 s, aucun texte dans `.cq-ordi .claire` relevé pendant les 90 s d'attente du script, réponse finie à 111,6 s (moteur 109,7 s, 5 outils, 4 appels GLM) ; Q2 en-têtes à 4,0 s, premier texte à 4,07 s, réponse à 85,6 s. Serveur Vercel : 53 et 19 ms avant le relais. Non établi : si le bloc était vraiment vide à l'écran (le script ne relevait que le texte, sans capture ni journal des trames) ; mesure prévue, non jouée : question-trames.mjs (trames côté navigateur + capture toutes les 5 s). Atténué le 16/10 (ordre 2115) : tant que le moteur n'a envoyé aucune étape, la page montre « Claire lit votre question » avec le symbole (attente.verif.mjs) ; un silence du moteur ENTRE deux étapes reste sans signe nouveau

## ligne 82 | section : Ouverts
- **Item** : Fluidité : à-coup au départ d'une navigation entre pages
- **Lot** : étape 2, à mesurer
- **Mesure qui l'ouvre** : Chromium ordinateur, une image de 50 ms à chaque navigation, dans toutes les variantes (rendu de la page suivante) ; WebKit p95 103 ms, max 152 ms (16/10)

## ligne 83 | section : Ouverts
- **Item** : Fluidité : défilement de la conversation et de Mes possibilités sous WebKit
- **Lot** : recette iPhone, étape 2
- **Mesure qui l'ouvre** : WebKit sans écran : conversation 36-39 ips (60-71 % d'images au-delà de 20 ms), Mes possibilités 35-53 ips, témoin nu 60 ips ; conversation : 45 ips sans ombres ou sans le champ flottant ; Mes possibilités : aucune variante n'explique (16/10). Chromium ralenti x4 : 60 ips partout ; après 2a : conversation au téléphone 53 à 55 ips (11 à 26 % au-delà de 20 ms, contre 43 et 72 % sur main, même session), ordinateur 38-39 ips, Mes possibilités inchangé (fluidite/README.md, 9.2, 17/10)

## ligne 84 | section : Ouverts
- **Item** : « Les cartes bougent au défilement » : non reproduit
- **Lot** : recette iPhone (R2)
- **Mesure qui l'ouvre** : dérive 0 px sur Mes possibilités, Échéances, Rendez-vous, Chromium et WebKit, doigt et molette, CLS 0 (16/10) ; cause supposée : le glissement de côté (zoom de Safari, débordement de Rendez-vous), corrigé par ce lot

## ligne 85 | section : Ouverts
- **Item** : Recette sur l'iPhone de Matteo (R1 à R6)
- **Lot** : avant ou après la fusion du lot 2115
- **Mesure qui l'ouvre** : protocole : fluidite/README.md, section 6 ; theme-color sur la barre de Safari 26 : non mesuré

## ligne 86 | section : Ouverts
- **Item** : Charte du mouvement non posée : aimantation de l'historique en cartes, prénom ajouté, calendrier vide ; et, de la ligne « Formation gardée », le compteur de la barre latérale qui passe au chiffre suivant (zone Coquille)
- **Lot** : étape 2
- **Mesure qui l'ouvre** : relevé du 16/10 contre le tableau du prototype (fluidite/README.md, section 5.2) ; appui, marque-page, fiche et graphiques posés le 17/10 (fiche-micro-retours/README.md)

## ligne 87 | section : Ouverts
- **Item** : Appui à 0,97 et rebond du marque-page au téléphone : à décider
- **Lot** : à la reprise du téléphone
- **Mesure qui l'ouvre** : posés pour les pointeurs fins seulement (`pointer: fine`, appui.css, use-rebond.ts), accord Jarvis du 17/10 sur la décision 12995 : ce qui n'est pas vérifié ne part pas au téléphone

## ligne 88 | section : Ouverts
- **Item** : Mouvement réduit : les fondus de la charte n'existent pas sur le site
- **Lot** : à arbitrer (Matteo)
- **Mesure qui l'ouvre** : globals.css, « Reduced motion » : `transition-duration: 0.001ms !important` sur tout élément ; mesure du 17/10, fiche sous `prefers-reduced-motion: reduce` : opacité 1 dès la 1re image, malgré le fondu écrit dans fiche-ouverture.css. Même effet attendu sur les fondus « gardés » de la barre (coquille.css) et des survols (survol-icones.css), non mesurés

## ligne 89 | section : Ouverts
- **Item** : Harnais rouges sur main, hors de ce lot (A/B du 17/10, main 1edb1b4 servi à part, mêmes rouges sur la branche fiche) : carte-agrandie.verif.mjs, axe « region » (1) vue ouverte ; possibilites.verif.mjs, « la barre latérale se cache » attend le retrait du DOM, alors que la barre est animée en largeur depuis 2b-a
- **Lot** : harnais périmés, à reprendre
- **Mesure qui l'ouvre** : sorties des trois harnais sur main et sur la branche, 17/10

## ligne 90 | section : Ouverts
- **Item** : Garde anti-durée en dur : le motif d'exclusion de mouvement.test.ts n'est pas ancré au nom du fichier
- **Lot** : outillage (Claudette 1, signalé à Jarvis le 17/10)
- **Mesure qui l'ouvre** : `!/(clairiere
- (cellules en plus) : mouvement)\.css$/` écarte tout fichier dont le nom finit par « mouvement.css » ; copie jetable du 17/10 : une durée en dur dans un `fiche-mouvement.css` laissait le test vert (renommé fiche-ouverture.css, lu et rougissant sur la même ligne)

## ligne 91 | section : Ouverts
- **Item** : Feuille du menu du téléphone 3 px plus haute que l'atelier
- **Lot** : cosmétique
- **Mesure qui l'ouvre** : 365 px sur le site, 362 dans l'atelier, déjà sur main 2c18ffe (16/10) ; sous la zone acceptée au-dessus de la feuille (1.4, 1.5), trouvé en y posant une assertion de géométrie

## ligne 92 | section : Ouverts
- **Item** : Fluidité : gel restant à l'ouverture du menu du téléphone sous WebKit (150 à 196 ms après 2a) : les ombres
- **Lot** : étape 2, décision Matteo (pré-calculer les ombres change des pixels de l'atelier, hors décision 12954)
- **Mesure qui l'ouvre** : fluidite/README.md, 9.2 : 71 à 78 ms sans aucune ombre, 105 à 114 sans la seule ombre de la feuille (0 -16px 50px), 173 à 186 sans celles de l'accueil ; ni grain, ni mélange, ni will-change n'y changent rien de net (WebKit, deux passes, 17/10)

## ligne 93 | section : Ouverts
- **Item** : decor.verif.mjs au DPR 3 : un écran rouge par passe complète, jamais le même
- **Lot** : instrument, à attribuer
- **Mesure qui l'ouvre** : 17/10 : passe 1 Pan-2-connexion-perdue-tel (4 pixels à 6 niveaux), passe 2 Cas-2-aide-fort-ordi (24 pixels à 50 niveaux) ; 0 au-delà du seuil en 7 rendus ciblés ; au DPR 2, 133 sur 133 (fluidite/README.md, 9.3)

## ligne 94 | section : Ouverts
- **Item** : Recette iPhone de l'étape 2a (R7 menu, R8 accueil, R9 conversation)
- **Lot** : avant la fusion de 2a
- **Mesure qui l'ouvre** : protocole : fluidite/README.md, 9.4 ; les mesures sans écran sont un test de fumée

## ligne 95 | section : Ouverts
- **Item** : theme-color devenu inopérant sur iPhone (Safari 26)
- **Lot** : à garder pour Android et Safari macOS
- **Mesure qui l'ouvre** : caniuse : « Not supported » sur Safari iOS 26.0 à 26.6 ; aucun texte d'Apple (fluidite/README.md, 10.2) ; retrait non proposé

## ligne 96 | section : Ouverts
- **Item** : Non vérifié sur téléphone (décision Matteo 12995, 17/10) : lot 2b-a et suivants tant que la décision tient
- **Lot** : à rejouer à la reprise du téléphone
- **Mesure qui l'ouvre** : plus aucune passe WebKit (sonde, harnais, vidéo) et plus de vérification du téléphone exigée. Joués sous Chromium seulement dans 2b-a : coquille.verif.mjs (dont ses contrôles au téléphone) et la conformité 71 écrans, téléphone compris. À rejouer sous WebKit puis sur l'iPhone : menu-dessus.verif.mjs, fond-document.verif.mjs, menu-glisse.verif.mjs, fiche-tel.verif.mjs, ecran-fixe.verif.mjs, decor.verif.mjs, fluidite.mesure.mjs (APPAREILS=tel), barre.verif.mjs (NAVIGATEURS=webkit : sans lecture d'animation, une passe à la fois)

## ligne 97 | section : Ouverts
- **Item** : Instrument : document.getAnimations() pendant une transition de vue fait planter WebKit sans écran
- **Lot** : instrument, avant toute reprise de WebKit
- **Mesure qui l'ouvre** : 17/10, Playwright webkit-2311, repli de la barre : 5 plantages de WPEWebProcess sur 5 avec la lecture (plus un blocage), 0 sur 6 sans ; journalctl (Jarvis) : un segfault de WPEWebProcess quelques secondes avant chacun des trois arrêts de WSL du 17/10 (01:54, 11:41, 13:33), corrélation 3 sur 3, causalité non prouvée. Le site n'appelle getAnimations que sur les éléments du menu du téléphone (use-mouvement-menu.ts), jamais sur le document. Aussi appelé hors scène par fluidite.mesure.mjs (finAnimations, avant le geste) et une quinzaine de harnais

## ligne 98 | section : Ouverts
- **Item** : Barre en largeur animée sous Safari (WebKit) : non revérifiée
- **Lot** : à la reprise de WebKit ou sur un Mac
- **Mesure qui l'ouvre** : 17/10, avant la décision 12995 : la colonne animée en largeur mesurée à 22-33 i/s sous WebKit sans écran (fluidite.mesure.mjs, scène barre) ; Chromium 0 image au-delà de 20 ms au calme (fluidite/README.md, 11.6) ; non vérifié sur téléphone ni sous Safari (12995)

## ligne 99 | section : Ouverts
- **Item** : Tassement d'environ 1 px en fin de repli de la barre, sous charge
- **Lot** : cosmétique, à mesurer sur l'ordinateur de Matteo
- **Mesure qui l'ouvre** : 17/10, vidéo ralentie x4, passe 2 (charge 3,9) : 1 geste sur 8 finit par un déplacement d'environ 1 px (écart entre les deux dernières images 3,0, 1,46 décalé d'un pixel) ; fin de la courbe tiroir rattrapée d'un coup ; 0 sur 4 en passe 1 (fluidite/README.md, 11.6)

## ligne 100 | section : Ouverts
- **Item** : Images longues de la barre sous charge
- **Lot** : instrument
- **Mesure qui l'ouvre** : barre.verif.mjs B : 0 image au-delà de 20 ms au calme, une image à 33 ms sur 1 à 2 gestes sur 4 quand une autre session charge la machine (3,2 à 3,9) ; la charge est écrite avec la mesure (17/10)

## ligne 101 | section : Ouverts
- **Item** : Harnais : sous l'émulation tactile de Chromium (hasTouch, isMobile), un appui ne pose pas :hover
- **Lot** : outillage
- **Mesure qui l'ouvre** : 17/10, démo #110 : « l'appui ne lance rien » restait vert avec une règle de survol non gardée injectée ; mesurer la garde (règles :hover sous (hover: hover), balayage CSSOM avec témoin), comme survol-icones.verif.mjs

## ligne 102 | section : Ouverts
- **Item** : Passage accueil -> conversation à environ 30 i/s sans GPU (image entière de l'accueil animée avec flou et échelle)
- **Lot** : fluidité, morceau 2
- **Mesure qui l'ouvre** : fluidite/README.md 12.2 point 3 : 8 à 9 images de 33-50 ms sur 460 ms ; sans flou ni échelle 3-5. Rendu logiciel, non transposé : à juger sur l'ordinateur de Matteo. Si ça accroche chez lui : accueil sortant en opacité seule (écart à la charte, décision de Matteo)

## ligne 103 | section : Ouverts
- **Item** : Transitions entre pages : une image de 33-50 ms avant la première image animée, 1 à 7 pendant
- **Lot** : fluidité, morceau 2
- **Mesure qui l'ouvre** : fluidite/README.md 12.2 et 12.4 ; capture des deux états par la transition de vue ; non réduit par le fondu enchaîné (le gain est la fin de la superposition, pas le rendu)

## ligne 104 | section : Ouverts
- **Item** : Première navigation vers une conversation après le démarrage du serveur : ligne de lecture à environ 1 s au lieu de 520 ms
- **Lot** : fluidité
- **Mesure qui l'ouvre** : fluidite/README.md 12.2 ; vu sur main et sur la branche, une fois par lancement de `next start` ; cause non établie (effets du montage retardés jusqu'à la fin de la transition de vue ?) ; en prod, équivalent possible au démarrage à froid d'une fonction

## ligne 105 | section : Ouverts
- **Item** : Pire cas réel du rythme des étapes non établi
- **Lot** : fluidité, morceau 2
- **Mesure qui l'ouvre** : rythme.mesure.mjs, quatre étapes puis la réponse 100 ms après : réponse 1,1 s plus tard que main (fluidite/README.md 12.4) ; la durée du dernier appel du modèle (après les derniers outils) n'est pas dans le journal du moteur (`latences_pipeline` : filtre, cerveau_et_verification, total)

## ligne 106 | section : Ouverts
- **Item** : transitions.verif.mjs, contrôle F sous Firefox : attente des cartes de Conv-3 parfois expirée avant tout contrôle
- **Lot** : tous
- **Mesure qui l'ouvre** : 17/10 : 1 passe sur 2 sur feat/clairiere-rythme-claire, 1 sur 1 sur main 1edb1b4 ; « VERDICT INCOMPLET », 0 assertion

## ligne 107 | section : Ouverts
- **Item** : Conformité 2.1 téléphone intermittente : le soleil du symbole diffère de 0,0075 px entre la page figée et la page qui défile
- **Lot** : 1
- **Mesure qui l'ouvre** : 17/10 : 2 passes sur 3 sur main 1edb1b4, 2 sur 3 sur feat/clairiere-rythme-claire ; animations pourtant figées par le geste (etats-lot1.mjs) ; cause non établie

## ligne 108 | section : Ouverts
- **Item** : Conversation rouverte (historique, rechargement) : le fil s'ouvre en haut, pas sur la dernière question
- **Lot** : après l'oral du 23/10, à arbitrer
- **Mesure qui l'ouvre** : 20/10 : comportement de l'ancienne conversation (c708a00, plan 11210 : « réouverture : sur la dernière question ») perdu au retrait 9e49d48, comme le suivi ; l'ordre 2026-10-20-1912 ne couvre que le tour joué en direct (use-suivi-fil.ts). Le bouton « Aller à la fin » de c708a00 n'existe plus non plus

## ligne 109 | section : Ouverts
- **Item** : transitions.verif.mjs sous Firefox : arrêt sans verdict à la section F (cartes de Conv-3 jamais visibles, 30 s)
- **Lot** : outillage, à attribuer
- **Mesure qui l'ouvre** : 20/10, sur fix/defilement-fil : toutes les sections Chromium vertes (126 sur 126, NAVIGATEURS=chromium), arrêt à la première section Firefox ; non rejoué sur main, donc non attribué au lot. L'ordre du lot demandait Chromium seulement

## ligne 110 | section : Ouverts
- **Item** : Bande du bas de la conversation au téléphone : le halo doré du champ (decor.json, conversation-tel) descend jusqu'au bord, aucune couleur unie ne le prolonge
- **Lot** : décision Matteo, après la recette du lot A
- **Mesure qui l'ouvre** : 21/10, Chromium 390 x 701 : bord du bas de moyenne #EBE4CD (côtés #F8F4E9, centre #D7D8BE), canevas au papier #FBF9F3 (bord du haut exact) ; écart 38. Pistes : arrêter le halo avant le bord au téléphone bord à bord, ou bande fixe en bas (ferait un trait sur le halo)

## ligne 111 | section : Ouverts
- **Item** : Débordement d'Échéances que Safari compte en trop sous .ech-defile : cause non établie
- **Lot** : si le glissé revient sur l'iPhone
- **Mesure qui l'ouvre** : 21/10, captures 3 et 4 de Matteo : 95,5 px de défilement horizontal du conteneur ; Chromium : aucun débordement sans la sonde. Corrigé quelle que soit la cause (overflow-x hidden, touch-action pan-y de la rangée, A2) ; candidats : rangée de filtres 430 px pour 374, halo de la carte 478 pour 358

## ligne 112 | section : Ouverts
- **Item** : Clavier de Chrome iOS sur le champ de la conversation : même structure que l'accueil (page à 100dvh), non signalé, non mesuré
- **Lot** : recette du lot A sur l'iPhone
- **Mesure qui l'ouvre** : use-clavier.ts posé sur l'accueil seulement (ordre : accueil) ; à brancher sur ChampConversation si Matteo le voit

## ligne 113 | section : Ouverts
- **Item** : Espace avant ? ! : ; : U+202F dans la bulle de l'élève (lot A, demande de l'ordre), U+00A0 dans les réponses de Claire (typographie(), corps.ts, règle de l'atelier)
- **Lot** : décision, cosmétique
- **Mesure qui l'ouvre** : 21/10 ; une seule règle à choisir pour tout le site

## ligne 114 | section : Ouverts
- **Item** : derivation.verif.mjs s'arrête sans verdict sur main 36c6319 à l'écran 1.2 ordinateur (« rien à retirer pour .essentiel »)
- **Lot** : outillage, avant la prochaine dérivation
- **Mesure qui l'ouvre** : 21/10 : 9 assertions rendues puis arrêt, mêmes fichiers de main et mêmes captures ; le témoin par défaut .essentiel n'existe pas sur l'accueil. Les dérivations déclarées après l'arrêt ne sont plus vérifiées. Lot A : joué sur ses seuls écrans dans une copie jetable, 196 sur 196

## ligne 115 | section : Ouverts
- **Item** : ecran-fixe.verif.mjs rouge depuis le lot B : « aucun conteneur ne défile en largeur », menu ouvert à 360 et 390 px (div.cq-rangee 690 pour 344 et 374)
- **Lot** : outillage, à attribuer : la rangée « Vos questions » défile maintenant au doigt (lot B, voulu), la garde date d'avant
- **Mesure qui l'ouvre** : 21/10, Chromium : même rouge sur main 530c06c servie avec ses propres fichiers (copie jetable) et sur la branche du lot A fusionnée ; à exclure de la garde la rangée qui défile par conception, ou à la déclarer

## ligne 116 | section : Ouverts
- **Item** : Harnais : launchPage du kit ne pose pas isMobile ; sans lui, Chromium ne fait pas défiler en largeur au doigt
- **Lot** : outillage
- **Mesure qui l'ouvre** : 21/10, main 36c6319, même glissé CDP : scrollLeft 0 sans isMobile, 242 avec. telephone-lot-a.verif.mjs ouvre son propre contexte mobile ; un contrôle de geste horizontal écrit avec launchPage serait vert des deux côtés

## ligne 117 | section : Ouverts
- **Item** : carte-agrandie.verif.mjs : axe, 1 violation « region » vue ouverte
- **Lot** : outillage ou F3, à attribuer
- **Mesure qui l'ouvre** : 21/10, même rouge sur main 36c6319 et sur la branche du lot B (A/B, Chromium) ; non traité dans le lot B

## ligne 118 | section : Ouverts
- **Item** : possibilites.verif.mjs : « la barre latérale se cache pendant que la fiche est ouverte » (ordinateur)
- **Lot** : à attribuer
- **Mesure qui l'ouvre** : 21/10, rouge sur main 36c6319 (avec « colonne de 440 px », 2 échecs) et sur la branche du lot B (1 échec) ; chemin d'ordinateur, non touché par le lot B

## ligne 119 | section : Ouverts
- **Item** : Apprentissage : « Jusqu'au 10 juillet » n'est pas dans le calendrier officiel
- **Lot** : décision produit
- **Mesure qui l'ouvre** : PDF `calendrier-parcoursup-2027-805_1.pdf`, parcoursup.gouv.fr, lu le 04/11/2026 : vœux possibles pendant la phase du 18 janvier au 11 mars et « toujours » après le 1er avril, aucune date de fin. Gardé (ordre 2026-11-04-1605) : `fin` porte la date et le mois de la liste, la date du téléphone et la sortie de l'étape après son terme (`echeances.ts`, `parMois`, `prochaineEtape`, `Echeances.tsx:95`). Le retirer demande une ligne sans date, à dessiner

## ligne 120 | section : Ouverts
- **Item** : Dates de démo sans source officielle vérifiée : bourse (1er mars, 31 mai), Crous, CVEC, inscription, aide à la mobilité ; barre Découverte (3 décembre) et barre Dossier (12 mars)
- **Lot** : données
- **Mesure qui l'ouvre** : hors de ce PDF (PDF `calendrier-parcoursup-2027-805_1.pdf`, parcoursup.gouv.fr, lu le 04/11/2026) ; Découverte gardée par décision de Jarvis du 04/11 : le PDF dit octobre à janvier, carte des formations le 17 décembre. La note de la page dit « relevées sur les sites officiels » : à relire avec ces dates

## ligne 121 | section : Ouverts
- **Item** : « Premières réponses » (frise de l'accueil) : mots différents du PDF
- **Lot** : gardé, à relire si Matteo le souhaite
- **Mesure qui l'ouvre** : PDF `calendrier-parcoursup-2027-805_1.pdf`, parcoursup.gouv.fr, lu le 04/11/2026 : « Début de la phase d'admission principale », « Je reçois les réponses des formations et je décide ». Même sens, gardé par décision de Jarvis du 04/11

