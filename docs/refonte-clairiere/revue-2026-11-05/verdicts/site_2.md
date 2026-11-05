# Tranche site_2 (109 entrées), dépôt OrientAI_Platform, fichier backlog sur origin/main

## ligne 122 | section : Ouverts
- **Item** : Anciennes dates dans les copies non comparées de l'atelier et le prototype
- **Lot** : historique
- **Mesure qui l'ouvre** : Dir-2, Dir-3, Frise-A, Frise-B, Frise-C, `prototype/prototype-clairiere.html` : absents des manifestes `verify/clairiere/references*.json` (relevé du 04/11/2026), donc laissés tels quels ; ne pas y reprendre une date

## ligne 123 | section : Ouverts
- **Item** : Mon Master : aucune date officielle 2027
- **Lot** : données
- **Mesure qui l'ouvre** : aucun calendrier trouvé le 04/11/2026 (étude v2, section 8.1) ; rien affiché, rien changé

## ligne 125 | section : Ouverts
- **Item** : Paiement : police d'Atkinson absente du cadre de Stripe, à remesurer en HTTPS
- **Lot** : L5
- **Mesure qui l'ouvre** : docs/comptes/MESURES-STRIPE.md, 05/11, serveur local en HTTP

## ligne 126 | section : Ouverts
- **Item** : Paiement : Apple Pay et Google Pay, case du parent, entrée dans le cadre, reçus jamais joués
- **Lot** : L5, sur vrai téléphone pour les portefeuilles
- **Mesure qui l'ouvre** : docs/comptes/MESURES-STRIPE.md, 05/11

## ligne 127 | section : Ouverts
- **Item** : Paiement : `managed_payments` désactivé pour nos sessions, à confirmer par Matteo
- **Lot** : avant le paiement réel
- **Mesure qui l'ouvre** : `req_6xyMzm5t6jI8Ot`, 05/11 ; QUESTIONS-MATTEO.md du chantier

## ligne 128 | section : Ouverts
- **Item** : Machine du parcours et de Mon compte sans types (`@ts-nocheck`, reprises de l'atelier)
- **Lot** : après LC et LD
- **Mesure qui l'ouvre** : src/components/parcours/Machine.tsx, MachineCompte.tsx

## ligne 129 | section : Ouverts
- **Item** : Parcours : la table des écrans reste servie sur /essai-scene, à retirer avant la bascule
- **Lot** : avant bascule
- **Mesure qui l'ouvre** : page refusée en production par `VERCEL_ENV`, jamais servie sur l'adresse de prod

## ligne 131 | section : Ouverts
- **Item** : Paiement : carte et reçus par le portail de Stripe, à passer par l'API pour rester dans Mon compte
- **Lot** : L5
- **Mesure qui l'ouvre** : repli du plan, 05/11

## ligne 132 | section : Ouverts
- **Item** : Paiement : `invoice.payment_failed` sans e-mail ni trace, le bandeau 19.18 lit l'état de l'abonnement chez Stripe à chaque ouverture de Mon compte
- **Lot** : L5, avec les e-mails
- **Mesure qui l'ouvre** : routes-paiement.ts, /v1/paiement/etat

## ligne 133 | section : Ouverts
- **Item** : verify/clairiere/rendez-vous.verif.mjs vise la page complète, masquée depuis le 05/11 (19.23)
- **Lot** : à l'ouverture de Rendez-vous
- **Mesure qui l'ouvre** : décision du 03/11

## ligne 134 | section : Ouverts
- **Item** : Conformité au pixel des écrans du chantier hors CI : `parcours.verif.mjs` se joue à la main
- **Lot** : selon Matteo
- **Mesure qui l'ouvre** : consigne 14300, 05/11

## ligne 135 | section : Ouverts
- **Item** : Contrôle du vrai parcours hors CI : `parcours-fenetre.verif.mjs` se joue à la main
- **Lot** : il lui faut les clés Stripe
- **Mesure qui l'ouvre** : `sans-defilement.verif.mjs`, lui, joue en CI depuis ce lot (accord de Jarvis, 05/11)

## ligne 136 | section : Ouverts
- **Item** : Écarts voulus avec l'atelier depuis le 05/11 : `parcours.verif.mjs` rougit sur le retour, le paiement et Mon compte à la taille de l'atelier, et sur tout ce qui resserre sous 860 px
- **Lot** : à la prochaine passe au pixel
- **Mesure qui l'ouvre** : décision de Matteo 14319, 14320 ; détail dans ECARTS.md du chantier. Non rejoué après ce lot

## ligne 137 | section : Ouverts
- **Item** : Échéances défile toujours à l'ordinateur (liste de 1 451 px à 1536 x 695)
- **Lot** : à trancher par Matteo
- **Mesure qui l'ouvre** : sortie du contrôle exprès, avec sa mesure : une liste longue, hors du lot ; la décision 14319 parle du parcours

## ligne 138 | section : Ouverts
- **Item** : Paiement au mois à 650 px de haut, avec portefeuilles et les trois erreurs de saisie : 18 px de trop selon le calcul, le défilement reste possible
- **Lot** : quand Apple Pay et Google Pay se rendent
- **Mesure qui l'ouvre** : calcul du 05/11 sur les hauteurs mesurées, non joué : les portefeuilles ne se rendent pas dans Chromium ici

## ligne 139 | section : Ouverts
- **Item** : Autofocus sur iPhone : Safari n'ouvrirait pas le clavier sans geste
- **Lot** : recette iPhone
- **Mesure qui l'ouvre** : supposé, non vu ; le focus est demandé sur tous les appareils (`focusPremierChamp`)

## ligne 141 | section : Ouverts
- **Item** : Conversation : ce qui faisait défiler la page au-dessus du fil (décalage de 73 px au téléphone, barre remontée de 124 px à l'ordinateur)
- **Lot** : à trouver si cela revient
- **Mesure qui l'ouvre** : vu sur les planches du 05/11, après plusieurs questions ; reproduit une fois sur deux parcours, pas sur un parcours plus court ; supposé venir de la prise de focus ou du contrôle de clic de Playwright. `overflow: clip` l'empêche (parcours-chaine.verif, scénarios 6 et 15), la cause n'est pas établie

## ligne 142 | section : Ouverts
- **Item** : Paiement : `ChunkLoadError: Loading chunk 7774 failed` vu une fois sur la page de paiement
- **Lot** : à surveiller
- **Mesure qui l'ouvre** : 05/11, tête 38940e8, 1 passe sur 3 complètes de parcours-chaine.verif (48 sur 49, puis 49 et 49) ; le texte « Loading chunk » est absent de notre build (`grep` sur .next/static), donc supposé venir de Stripe.js ou d'un chargement interrompu par le contrôle, non établi ; l'adresse et la pile sont désormais écrites dans le message

## ligne 147 | section : Fermés
- **Item** : Calendrier 2027 officiel non publié
- **Mesure qui le ferme** : publié ; PDF `calendrier-parcoursup-2027-805_1.pdf`, parcoursup.gouv.fr, lu le 04/11/2026. Corrigés le 04/11/2026 (ordre 2026-11-04-1605) : 18 janvier, 1er juin, 4 au 7 juin, 9 septembre ; `echeances.test.ts` confronte ces dates au PDF, rouge sur `origin/main` dafafff

## ligne 148 | section : Fermés
- **Item** : Échéances : la confirmation garde « Ouvre le 11 mars », l'apprentissage « Ouvre le 2 avril »
- **Mesure qui le ferme** : textes retirés et tête corrigée le 04/11/2026 (ordre 2026-11-04-1605) : aucune de ces ouvertures dans le PDF (PDF `calendrier-parcoursup-2027-805_1.pdf`, parcoursup.gouv.fr, lu le 04/11/2026). Les valeurs restent pour le rang de la tête seulement (`ouvertureRangSeul`), rouge sous CLAIRIERE_SABOTAGE=ouverture

## ligne 149 | section : Fermés
- **Item** : Bandes en haut et en bas de l'écran dans Safari 26 (iPhone) : teinte unie qui ne raccorde pas au fond de la page
- **Mesure qui le ferme** : lot A du téléphone (ordre 2026-10-21-0826), recette sur l'iPhone : Matteo, 21/10, « horribles » (captures Safari 1 et 3). Mesuré sur ses captures : chaque bande a la couleur du canevas au relevé près (accueil #2A4630 pour #2A4631, Échéances #F5F1E8 pour le body #F4F1E8), la page est #FBF9F3 sur ses deux bords hors de l'accueil. Corrigé (telephone-lot-a/README.md, A1) : canevas au papier #FBF9F3 hors accueil, voile composé menu ouvert ; accueil : canevas inchangé, deux bandes fixes de 2 px aux couleurs de ses bords (#34563E, #1F3423), liseré du haut retiré. telephone-lot-a.verif.mjs : 6 pages et l'accueil verts, rouges sur main 36c6319. Recette iPhone du 21/10 14h42 (R1 refusé, photo 1) : les bandes de 2 px n'ont rien fait, la barre du haut est #2A4630 sur toute la largeur (canevas) et la page la jouxte net (#3E6047 à gauche, #284934 à droite). Seuil d'après le code de WebKit relu par J. Bell (non vérifié ici) : plus de 10 px de haut, 90 % de large, touché à 4 px du bord. Itération 2 (telephone-lot-a/README.md, § 8) : bandes retirées, trois variantes sur /essai-bord/1 à 3 pour la recette ; choix de Matteo sur l'iPhone : « essai-bord/1 est parfait » (Telegram 13316 du 21/10) ; variante 1 gardée sur l'accueil (fondu de la page vers la couleur des barres), route et variantes 2 et 3 retirées ; telephone-lot-a.verif.mjs : bords de l'accueil à la couleur du canevas, aucun élément fixe au bord ; fermé à la fusion de la PR #118 (go prod de Matteo, Telegram 13328)

## ligne 150 | section : Fermés
- **Item** : Échéances glisse de droite à gauche (Matteo, 21/10, capture Safari 4)
- **Mesure qui le ferme** : lot A (A2), recette sur l'iPhone : corrigé : conteneurs de page du téléphone en overflow-x hidden, rangée de filtres en touch-action pan-y ; telephone-lot-a.verif.mjs, contenu de 600 px posé par la sonde : glissé sur la carte et sur les filtres, page à 0 px, filtres 56 px ; sur main 36c6319 la page part de 242 px et les filtres restent à 0, comme sur la capture 4. Recette du 21/10 14h42 (R2, photo 2) : « c'est mieux », mais rangée rognée net à la gouttière ; itération 2 : rangée bord à bord (de 0 à 390 px, premier filtre à 16 px au repos, dernier à 16 px du bord en fin de course, scrollWidth 390) ; validé par Matteo sur l'iPhone (Telegram 13328 du 21/10, relayé par Jarvis) ; fermé à la fusion de la PR #118 (go prod de Matteo, Telegram 13328)

## ligne 151 | section : Fermés
- **Item** : Clavier qui couvre le champ de l'accueil sous Chrome iOS (Matteo, 21/10, capture 8)
- **Mesure qui le ferme** : lot A (A3), recette sur l'iPhone : corrigé par mesure (use-clavier.ts : la page monte de l'écart entre le bas du champ et le bas de visualViewport) ; vérifié sur une doublure de visualViewport seulement : Chrome iOS simulé, page montée de 320 px ; Safari simulé (zone déjà décalée), rien ne bouge ; rouge sur main 36c6319. Recette du 21/10 14h42 (R3 refusé, vidéo Chrome iOS) : au toucher, écran crème vide sans le champ jusqu'au premier défilement. Cause (sonde Chromium) : le décalage retiré était la cible, pas la position en cours de transition ; 16 événements pendant la montée, 398 px pour 320 justes. Itération 2 : position lue sur la transformation calculée (320 px), retour sans transition, vert derrière la page. Nombre réel d'événements de Chrome iOS non mesuré ; validé par Matteo sur l'iPhone (Telegram 13328 du 21/10, relayé par Jarvis) ; fermé à la fusion de la PR #118 (go prod de Matteo, Telegram 13328)

## ligne 152 | section : Fermés
- **Item** : Page « Vos questions » vide sur un appareil neuf, juste le champ de recherche (Matteo, 21/10)
- **Mesure qui le ferme** : lot A (A5) : phrase du menu « Elles s'afficheront ici. » une fois l'historique lu, absente dès qu'une question est enregistrée ; telephone-lot-a.verif.mjs, rouge sur main 36c6319

## ligne 153 | section : Fermés
- **Item** : « ? » seul à la ligne dans la bulle de l'élève (Matteo, 21/10, « quoi ? » saisi avec une espace simple)
- **Mesure qui le ferme** : lot A (A4) : espace fine insécable avant ? ! : ; à l'affichage (espacesFines, corps.ts, 3 tests) ; bulle rendue à 221 largeurs de 120 à 340 px : 0 « ? » orphelin, contre 10 largeurs sur main 36c6319 (dont 155 à 160 px)

## ligne 154 | section : Fermés
- **Item** : Fiche formation du téléphone : ne se ferme pas en glissant, entre et sort sans mouvement (Matteo, 21/10, iPhone 16e : « elles doivent avoir le même comportement que le menu »)
- **Mesure qui le ferme** : ordre 2026-10-21-0827 : le mécanisme du menu devient partagé (use-mouvement-menu.ts : useMouvementFeuille, useGlisserFeuille), la fiche le prend sans en écrire un second (HoteFiche, FeuilleTel) : montée à l'ouverture, glissé aux seuils du menu (30 %, 0,11 px/ms), sortie depuis la position lâchée pour toute fermeture (glissé, voile, bouton, Échap) ; le corps défile tant qu'il n'est pas tout en haut. telephone-gestes.verif.mjs 28 sur 28 sous Chromium, témoin main 36c6319 rouge (15 échecs) ; leviers SABOTAGE=corps (5 et 7 rouges) et SABOTAGE=carte (9 rouge) ; menu-glisse 14 sur 14, fiche-tel, fiche-defile, menu-tel, menu-dessus, accueil verts ; conformité 71 sur 71 ; captures avant et après dans verify/captures/telephone-gestes

## ligne 155 | section : Fermés
- **Item** : Rangée « Vos questions » du menu : peu fluide, cartes coupées net à 16 px du bord (Matteo, 21/10)
- **Mesure qui le ferme** : ordre 2026-10-21-0827 : défilement natif au doigt (élan : 150 px au lâcher, 544 à 776 px 400 ms après sur 3 passages ; main : aucun élan, 220 puis 220), la souris garde le glissé ; rangée d'un bord du menu à l'autre (main : coupée à 16 px), première carte à 16 px au repos, dernière à 16 px en fin de course. Conformité 1.5 : rangée figée en hidden pour la comparaison (gardien étendu à l'horizontal, leviers decalage et taille rouges) et zone de la flèche de la première carte (8 pixels, 5 niveaux sur 255 ; même écart sur main avec la seule géométrie, sonde du 21/10) ; accord de Jarvis demandé

## ligne 156 | section : Fermés
- **Item** : Lot B téléphone (fiche au glissé, rangée « Vos questions ») : Safari non vérifié
- **Mesure qui le ferme** : recette iPhone de Matteo validée, message Telegram 13287 du 21/10 (relayé par Jarvis ; lot B fusionné, main 530c06c)

## ligne 157 | section : Fermés
- **Item** : Le fil ne suit ni la réflexion ni la réponse de Claire (Matteo, 20/10, navigateur réel ; signalé en phase 1 de la mention IA, sans écran)
- **Mesure qui le ferme** : ordre 2026-10-20-1912 : sur main 0835ad2, scrollTop resté à 0 sur toute la conversation, dès le 2e tour l'étape en cours hors de l'écran 45 fois sur 45 (course de 3 707 px à l'ordinateur, 6 069 au téléphone) et début de la réponse jamais visible. Après (use-suivi-fil.ts) : le fil suit la réflexion, la question du tour monte en haut à l'arrivée de la réponse (plan 11210 du 02/10), plus rien ne bouge si l'élève remonte, reprise quand il revient en bas, sans animation en mouvement réduit ; fil-suivi.verif.mjs 32 sur 32 (ordinateur, téléphone, mouvement réduit, élève qui remonte), 0 échantillon hors de l'écran au repos ; levier SABOTAGE=geste rouge (7 sur 11 puis 30 sur 31 échantillons ramenés) ; conformité 79 sur 79, conversation-suite, conversation-mouvement, pannes, conversation-a11y, attente et transitions (Chromium) verts ; captures avant et après dans verify/captures/fil-suivi

## ligne 158 | section : Fermés
- **Item** : Mention « Claire est une IA » (AI Act, article 50) et encadré « Prototype »
- **Mesure qui le ferme** : ordre 2026-10-20-1505 : mention en tête de chaque conversation, premier élément du fil, au vouvoiement (option C, Matteo 13166 ; MentionIA.tsx) ; encadré « Prototype » non posé (Matteo 13159 : une seule mention, pas d'encadré ; il n'était au BACKLOG qu'en question Q6 de PROPOSITION.md). Compromis de C, mesuré en phase 1 et accepté : la mention n'est pas sur l'accueil, la première question est écrite avant de la voir. Conformité : mesurée puis retirée par la spec (ecarts-communs.json, « mention-ia », 5 leviers rouges)

## ligne 159 | section : Fermés
- **Item** : barre.verif.mjs C rouge sur main : pastille .ico-jour de 0 x 0 avec mouvement contre 3,07 x 3,07 en mouvement réduit (survol-icones.css, #111 ; invisible, opacité 0)
- **Mesure qui le ferme** : 17/10, PR #114 : en mouvement réduit la pastille garde scale(0) au repos et passe à 1 d'un coup au survol, seule l'opacité en fondu ; barre.verif.mjs tout vert, survol-icones.verif.mjs « échelle 0 puis 1, transition sur opacity »

## ligne 160 | section : Fermés
- **Item** : Charte, morceau 4 (ordinateur) : fiche qui entre depuis la droite, appui à 0,97, marque-page qui rebondit, graphiques de la fiche qui se remplissent
- **Mesure qui le ferme** : 17/10 (ordre 2026-10-17-1615, fiche-micro-retours/README.md) : avant, fiche entière à la 1re image et page qui sautait de 264 px puis revenait ; après, colonne en 320 ms tiroir, page monotone (vitesse max 2,2 à 3,1 px/ms selon la passe, contre environ 28 avant), fiche de x 1284 à 828 en fondu ; fiche-mouvement.verif.mjs vert, leviers saut, fige, appui et rebond rouges ; Chromium seul (décision 12995)

## ligne 161 | section : Fermés
- **Item** : Conformité : 11 écrans rouges sur main 1edb1b4 (gardien du défilement, bouton Envoyer décalé sous la souris restée après le geste)
- **Mesure qui le ferme** : #112 (866acc4, souris écartée par le harnais) ; conformité 70 sur 71 sur feat/clairiere-rythme-claire après merge de main, le 17/10 ; reste 2.1 téléphone (item ouvert du soleil)

## ligne 162 | section : Fermés
- **Item** : Survol des icônes (retour n°3 du 16/10) : les 6 choix de Matteo 13011 sur ordinateur (Envoyer C, Micro B, Mes possibilités A, Échéances B, Rendez-vous A, Loupe B)
- **Mesure qui le ferme** : 17/10 : posés (PR #111, icones-survol/README.md), recette de Matteo sur l'aperçu « c'est tout bon pour moi » (13021) ; harnais survol-icones 77 verts, repos identique au pixel à 002c828 sur 5 écrans ; WebKit et téléphone non vérifiés (décision du 17/10)

## ligne 163 | section : Fermés
- **Item** : Logo barre repliée : sans symbole sur Échéances, Mes possibilités, Rendez-vous, Réglages, et à trois places différentes ailleurs (retour de Matteo 13002)
- **Mesure qui le ferme** : 17/10 (fluidite/README.md, 11.6) : symbole unique posé par la coquille au pixel du lockup de la barre ouverte (32 ; 36,5 ; 27 px), bouton en (71 ; 30) ; logo-alignement.verif.mjs 35 sur 35 sur les 6 pages, levier decale rouge sur les 6 ; conformité 71 sur 71 (1.2 et 2.4 en références dérivées, zone d'anticrénelage du symbole)

## ligne 164 | section : Fermés
- **Item** : Réajustement de la page en fin d'ouverture de la barre (retour de Matteo 13002) et coût du redimensionnement des groupes de la transition de vue
- **Mesure qui le ferme** : 17/10 (fluidite/README.md, 11.6) : transition de vue remplacée par la colonne animée en largeur ; rebond (fin-de-mouvement.py) de 2,1 à 39 avant, 1,15 à 1,79 après sur 7 gestes sur 8 ; images au calme 0 au-delà de 20 ms contre 7 à 10 sur 40

## ligne 165 | section : Fermés
- **Item** : Fluidité : barre latérale sans mouvement (saut sec ; CLS 0,40 au repli, sous WebKit pire image de 267 à 640 ms avant 2a)
- **Mesure qui le ferme** : 17/10, étape 2b-a (fluidite/README.md, section 11) : repli et dépli par une transition de vue selon la charte (barre qui glisse de 24 px et s'efface en 320 ms tiroir, contenu qui s'élargit, mini-barre à mi-course, logo qui se replie dans le symbole) ; barre.verif.mjs 48 sur 48 sous Chromium (durées et courbes relevées, état final identique au pixel près à la page posée sans animation), levier sans-noms rouge (22 échecs) ; CLS des navigateurs 0 (CLS brut 0,40 inchangé : le DOM bascule d'un coup derrière la transition) ; 0 tâche longue

## ligne 166 | section : Fermés
- **Item** : Menu et fiche du téléphone recouverts par la page (recette de Matteo du 17/10, iphone-2a-1 et 2a-2 ; présent en prod depuis main 586f68b)
- **Mesure qui le ferme** : 17/10, fluidite/README.md, 10.1 : la page devient son propre contexte d'empilement (isolation) ; menu-dessus.verif.mjs, 10 pages et la fiche, vert sous WebKit, Chromium et Firefox ; rouge sur la prod 586f68b (9 échecs, Chromium) et sur 2a avant correctif (9, WebKit)

## ligne 167 | section : Fermés
- **Item** : Fluidité : flous et grain, premiers postes de coût mesurés (décision Matteo 12954)
- **Mesure qui le ferme** : étape 2a, 17/10 (fluidite/README.md, section 9) : six halos et le grain en images pré-calculées ; WebKit, menu du téléphone 553 à 1 342 ms de pire image sur main contre 186 à 247 ms, barre latérale 243-272 contre 87-96 ms ; conformité 71 sur 71 contre l'atelier dérivé, halos à 2 niveaux au plus de l'atelier (DPR 2, 44 écrans), grain de même énergie (rapport 0,998-0,999)

## ligne 168 | section : Fermés
- **Item** : Écran qui glisse de droite à gauche au téléphone (Matteo 16/10, mobile n° 4)
- **Mesure qui le ferme** : ordre 2115 : champs à 16 px au téléphone (e-mail 15, prénom 15,5, sélecteur 13,3 px sur main) et sélecteur de Rendez-vous rogné (WebKit : 835 px pour 342 à 360 px de large, titre long) ; ecran-fixe.verif.mjs 116 sur 116, Chromium et WebKit, 360 et 390 px ; rouge sous ses deux leviers (20 et 16) et sur main (10)

## ligne 169 | section : Fermés
- **Item** : Cadre crème autour de la page au téléphone (Matteo 16/10, mobile n° 2)
- **Mesure qui le ferme** : ordre 2115 : page bord à bord (coquille.css), theme-color ; conformite.spec.mjs mesure le bord à bord sur la page servie des 37 écrans du téléphone (rouge sur main : 37 sur 37), puis compare le reste à l'atelier, 71 sur 71

## ligne 170 | section : Fermés
- **Item** : Menu du téléphone : page qui recule avec un liseré gris, pas de rangement au glissé (Matteo 16/10, mobile n° 2 et 3)
- **Mesure qui le ferme** : ordre 2115 : page en place sous le voile (accueil.verif.mjs) ; glissé vers le bas aux seuils de la charte (30 %, 0,11 px/ms), menu-glisse.verif.mjs 14 sur 14, rouge sur main (6)

## ligne 171 | section : Fermés
- **Item** : Écran vide après l'envoi d'une question (Matteo 16/10)
- **Mesure qui le ferme** : ordre 2115 : « Claire lit votre question » et le symbole dès la fin de la scène, 531 à 1 565 ms après le clic selon le navigateur (trois passages), contre la première étape du moteur sur main (4,1 à 5 s avec un moteur muet 4 s) ; attente.verif.mjs

## ligne 172 | section : Fermés
- **Item** : « Bonjour matteo. » en minuscule (Matteo 16/10)
- **Mesure qui le ferme** : ordre 2115 : prenomAffiche (prenom.test.ts) à l'accueil, sur la carte de compte et dans le menu

## ligne 173 | section : Fermés
- **Item** : Fiche 2.4 : vignette sans lien, carte agrandie non posée (F3)
- **Mesure qui le ferme** : 16/10, f3/README.md : vignette devenue bouton (2.4 à 0 pixel, conformité 71 sur 71), vue agrandie du prototype avec le vrai fond MapLibre + PMTiles (magasin clairiere-fond-de-carte, sha256 identique à l'extrait), chargée au geste seulement (0 requête à l'ouverture de la fiche) ; repli sur le contour du prototype vérifié sur 404, réseau coupé et fichier invalide (carte-agrandie.verif.mjs, Chromium, WebKit, Firefox, ordinateur et téléphone)

## ligne 174 | section : Fermés
- **Item** : Panneau Vérifié : « 0 chiffre de cette réponse retrouvé… », coché, sur une réponse sans chiffre
- **Mesure qui le ferme** : décision Jarvis du 16/10 : ligne retirée quand le nombre est 0 (reponse.ts, resume null) ; l'affichaient 8 réponses réelles sur les 67 qui ont un panneau (72 tours v2f et 10 live) ; test sur les 7 cas du dépôt, rouge rejoué sur 80290c5 ; compte strict 71/71 inchangé (Ver-1 : 14 chiffres, Ver-2 : 2)

## ligne 175 | section : Fermés
- **Item** : Fiche 2.4 coupée, rien ne défile (planches réelles n° 1)
- **Mesure qui le ferme** : #89 (Claudette 2, 2e0d215) ; confirmation indépendante du 16/10 (ordre 1345, mesure-fiches.mjs) : 419 fiches réelles ouvertes, 0 coupée à l'ordinateur et 0 au téléphone, 419 défilables ; celles qui dépassaient au départ (153 ordi, 295 tél) sont entières une fois défilées. Critère validé dans les deux sens sur 254fda6 (3/7 et 7/7 coupées) ; un scrollTop réglé par script en overflow hidden ne compte pas comme atteignable

## ligne 176 | section : Fermés
- **Item** : Intertitres Markdown `##` du moteur affichés bruts (planches réelles n° 2)
- **Mesure qui le ferme** : ordre 2026-10-16-1345 : corps.ts les lit comme intertitres ; 24 titres sur 72 tours deviennent 24 intertitres, aucun bloc ne garde « # » (donnees-reelles.test.ts, rouge rejoué sur 80290c5)

## ligne 177 | section : Fermés
- **Item** : Identifiants internes `[psup:…]` dans le texte affiché (n° 3)
- **Mesure qui le ferme** : ordre 1345 : sansIdentifiants (corps.ts) sur l'affichage, la copie et la lecture à voix haute ; préfixes psup, psup_app, mm (OrientIA src/eval/format_d.py:87-92 ; 313 fiches de prod) ; réponse live réelle à 2 identifiants : 0 affiché ; 72 tours v2f : 0 avant, 0 après (test rouge rejoué sur 80290c5)

## ligne 178 | section : Fermés
- **Item** : « Vos questions » et ses résultats non défilables à la souris (n° 4)
- **Mesure qui le ferme** : ordre 1345 : classe defile posée par mesure quand la liste déborde (use-debordement.ts, lot1.css) ; vos-questions.verif.mjs : historique fictif de 45 titres, les 45 atteintes à la molette et au glissé tactile, 45 résultats de recherche, témoin positif Échéances ; rouge sur 2e0d215 et avec VK_ECART=hist_fige ; 2.3 : 12 pixels de tramage déclarés (zone)

## ligne 179 | section : Fermés
- **Item** : Recherche dans l'historique : Markdown dans les extraits (n° 5)
- **Mesure qui le ferme** : ordre 1345 : la recherche lit et cite le texte lisible des réponses (texteLisible) ; 53 extraits réels cités sans « ** » ni « ## » (test rouge rejoué sur 80290c5)

## ligne 180 | section : Fermés
- **Item** : Tête d'Échéances : date d'ouverture annoncée comme un dernier jour (n° 8, cause corrigée : les données de l'accueil et d'Échéances concordaient)
- **Mesure qui le ferme** : ordre 1345 : prochaineEtape garde la tête de l'atelier pour l'état qu'elle dessine (7.1, 7.2), sinon « Ouvre le », titre et détail de l'étape (décision Jarvis 16/10) ; transitions listées par jour simulé (echeances.test.ts) ; planches sans maquette ; 7.1 à 7.3 à 0 pixel

## ligne 181 | section : Fermés
- **Item** : Nos pages comptées comme sources officielles (n° 10)
- **Mesure qui le ferme** : ordre 1345, décision Matteo 12886 : compte sur la liste C4 hors provenance « Clairière » (2 pages sur 93 dans data/procedures/sources.json, l.1245-1246 et l.1258-1259, organisme lu par src/api/clairiere.py:192, OrientIA fb5bf25d) ; badge « D'après les informations de Clairière » si seules ; section « INFORMATIONS DE CLAIRIÈRE » ; 6.2 en référence dérivée

## ligne 182 | section : Fermés
- **Item** : Mouvement : étapes affichées pendant la scène du passage
- **Mesure qui le ferme** : décidé, Matteo 12865 : différé comme le prototype (420 ms) ; Claire à 519 à 700 ms après l'envoi, contre 162 à 372 ms avant (transitions.verif.mjs, témoin rouge sur le build d'avant)

## ligne 183 | section : Fermés
- **Item** : Mouvement : délai de navigation ajouté par la transition, et fondu croisé entre pages
- **Mesure qui le ferme** : décidé, Matteo 12865 : délai accepté (+23 à +60 ms mesurés, navigateurs sans écran sous WSL) ; fondu croisé gardé (pas de fondu enchaîné)

## ligne 184 | section : Fermés
- **Item** : Passage de l'accueil à la conversation (charte, 420 ms) et fondu entre pages (Matteo 12825)
- **Mesure qui le ferme** : sous-lot mouvement (docs/refonte-clairiere/mouvement/README.md) : transitions.verif.mjs 244 sur 244, Chromium 149 et Firefox 151, ordi et tél, normal, réduit et sans l'API ; témoin 112 rouges sur la base sans drapeau ; compte strict 69 sur 69 au repos

## ligne 185 | section : Fermés
- **Item** : Dictée : message technique dans la notification d'échec
- **Mesure qui le ferme** : avis de Clairière (16/10, Matteo 12838) : « La dictée n'a pas marché. Vous pouvez écrire votre question. », sans le code du navigateur ; test use-dictee (« network » absent)

## ligne 186 | section : Fermés
- **Item** : Toasts sonner dans le parcours (cartes de la conversation, panneau, dictée)
- **Mesure qui le ferme** : avis de Clairière, le toast d'Échéances (16/10, Matteo 12838) ; avis.verif.mjs 20 sur 20 (Voir, Annuler, encore là à 7 s, parti avant 9,5 s, 0 sonner) ; reste ConversationItem.tsx, code mort hors du parcours

## ligne 187 | section : Fermés
- **Item** : Taille du texte non appliquée à la conversation
- **Mesure qui le ferme** : sous-lot 3d : « Très grand » pose tg-o (ordinateur) et tg-t (téléphone) sur la lecture ; 9.3 à 0 pixel ordinateur et téléphone, témoins VK_TAILLE=normal et grand rouges (149 526 et 188 429 pixels sur la question et la réponse seules), leviers rouges ; de bout en bout depuis Réglages (reglages.verif.mjs)

## ligne 188 | section : Fermés
- **Item** : « l'équipe qui fabrique Clairière » aligné sur l'invitation
- **Mesure qui le ferme** : Matteo 12769, 3 écrans recopiés de la sauvegarde, #74

## ligne 189 | section : Fermés
- **Item** : Mes possibilités : filtres par domaine et repli au-delà de 6 formations
- **Mesure qui le ferme** : validé tel quel par Matteo (12823, 16/10) : non repris, la page défile

## ligne 190 | section : Fermés
- **Item** : Mes possibilités : formation sans durée sourcée
- **Mesure qui le ferme** : validé tel quel par Matteo (12823) : barre pleine largeur avec « Durée non précisée dans nos données »

## ligne 191 | section : Fermés
- **Item** : Mes possibilités : retrait confirmé par l'ancien toast (sonner)
- **Mesure qui le ferme** : Matteo 12823 : toast d'Échéances (« Retirée de Mes possibilités. », Annuler, 8 s) ; possibilites.verif.mjs : Annuler remet à sa place, disparition à 8 s, 0 sonner

## ligne 192 | section : Fermés
- **Item** : Mes possibilités : barre d'une seule année (PASS) trop étroite pour son texte
- **Mesure qui le ferme** : Matteo 12823 : nom seul dans la barre, lieu et chiffres sur une ligne sous elle (2 / 8) ; barres de 2 et 3 ans et lignes du téléphone : 0 pixel de différence avant et après ; 6 écrans de l'atelier à 0 pixel

## ligne 193 | section : Fermés
- **Item** : Réglages, confirmation « Tout effacer » : `aside` avec role="alertdialog"
- **Mesure qui le ferme** : lot 2 (505c564) : div role=dialog ; axe confirmation ouverte ajouté au harnais (2 rouges sur la version fautive, 39 sur 39 après) ; 5 écrans de Réglages à 0 pixel

## ligne 194 | section : Fermés
- **Item** : Contraste : carrousel animé de Mes possibilités vide
- **Mesure qui le ferme** : lot 2 : en mouvement réduit, première carte à pleine opacité, axe 0 violation sur la page vide (possibilites.verif.mjs) ; carrousel aria-hidden ; règle de Matteo (12731)

## ligne 195 | section : Fermés
- **Item** : Contrôle de M1 sur une question réelle : ABANDONNÉ, décision Matteo 12803 (16/10)
- **Mesure qui le ferme** : Aucune mesure : Matteo juge le canary vert et les vecteurs C1 à C4 suffisants, et refuse l'option c (adresse du moteur dans l'environnement Preview), « pas nécessaire ». Le script de contrôle n'a pas été joué ; l'état de M1 en prod sur une question ordinaire reste donc non mesuré par nous

## ligne 196 | section : Fermés
- **Item** : Crise : numéros en champ structuré
- **Mesure qui le ferme** : moteur M1 en prod (`done.crise`, 094f628) ; sous-lot 1c : encart à 6 numéros lu dans le champ, 3.1 ordinateur et téléphone à 0 pixel, vecteur C1-01 rejoué (reponse.test.ts)

## ligne 197 | section : Fermés
- **Item** : Encart d'aide : numéros en champ structuré
- **Mesure qui le ferme** : moteur M1 en prod (`done.aide.titre`, `numeros`…) ; sous-lot 1c : 3.2 et 3.3 à 0 pixel (3.3 avec décalage sous-pixel et zones d'anticrénelage accordés), vecteurs C2 rejoués

## ligne 198 | section : Fermés
- **Item** : Crise et hors sujet indiscernables côté site
- **Mesure qui le ferme** : `done.tour_id` (M1) : sans `crise`, un court-circuit est un hors sujet ; titre habituel et drapeau sur 3.5, titre neutre pour toujours sur 3.1 (pannes.verif.mjs : le relais propose un titre, il n'apparaît ni à l'écran ni dans l'historique)

## ligne 199 | section : Fermés
- **Item** : done.secours lu nulle part
- **Mesure qui le ferme** : sous-lot 1c : `lireSecours` (reponse.ts) sur les réponses de secours réelles des bancs (fiches et vide) ; 4.1 à 0 pixel ; « Reprendre la question » rejoue la question en nouveau tour (pannes.verif.mjs)

## ligne 200 | section : Fermés
- **Item** : Question en attente perdue au rechargement (navigation retombée sur un rechargement complet, onglet fermé pendant le tour)
- **Mesure qui le ferme** : sous-lot 1c : une question restée sans réponse montre la ligne de 4.2 (« votre question est sauvegardée », Réessayer) et ne relance jamais seule (pannes.verif.mjs : 0 tour parti au chargement) ; accord Jarvis 15/10 23h30

## ligne 201 | section : Fermés
- **Item** : Pannes non affichées par la conversation Clairière
- **Mesure qui le ferme** : sous-lot 1c : LignePanne (4.2 réseau, 4.3 moteur, relais ou délai, 4.4 arrêt ; réponse vide et flux coupé sans `done` en 4.3) ; 4.2 à 4.4 à 0 pixel ; 8 cas de 4.3 sans code ni identifiant affichés, sans rouge (pannes.verif.mjs)

## ligne 202 | section : Fermés
- **Item** : Conversation : prefs.streamingDisabled et prefs.voiceOutput encore lus (home-chat.tsx)
- **Mesure qui le ferme** : sous-lot 1b : home-chat.tsx n'est plus que l'accueil Clairière (27 lignes) ; plus aucun lecteur hors de use-a11y-prefs.ts (grep sur src hors tests, 15/10)

## ligne 203 | section : Fermés
- **Item** : Bouton micro (dictée) sans effet sur l'accueil
- **Mesure qui le ferme** : use-dictee.ts (lot 1b) sur l'accueil et la conversation : reconnaissance vocale de MessageInput (fb1ca08) ; use-dictee.test.tsx rejoué sur VueConversation.tsx d'avant : 2 sur 2 rouges (15/10)

## ligne 204 | section : Fermés
- **Item** : Mouvement de la conversation (éclosion du symbole pendant l'attente, cascade des étapes)
- **Mesure qui le ferme** : lot 1b : apparition des étapes, repli, cascade de la réponse, symbole unique qui se pose sur Vérifié, mesurés image par image (conversation-mouvement.verif.mjs, 20 contrôles, témoin sans_mouvement : 6 rouges) ; vidéos normale et réduite ; arbitrage Jarvis 15/10 22h14

## ligne 205 | section : Fermés
- **Item** : Titre reformulé des conversations (Q17)
- **Mesure qui le ferme** : lot 1b : titre par le relais /api/v1/titre, neutre jusqu'au done, neutre pour toujours après une crise (Q17, décision Matteo 12739) ; 4 titres sur 5 identiques à l'atelier, le 5e corrigé hors ligne (lot1/1A.md) ; 2.1 dans sa zone déclarée

## ligne 206 | section : Fermés
- **Item** : Appels de source numérotés (exposants et pastilles numérotées, écrans 2.2, 2.3, 3.x, 6.x) : le moteur écrit « (Organisme) » en clair
- **Mesure qui le ferme** : Q15 C, décision Matteo 12769 (15/10 22h54) : texte tel que Claire l'écrit, pastilles tirées de « Sources : », pas d'exposants ; référence dérivée de 2.2 ordi et tél, 2.3 ordi (retrait de sup.src), témoins de derivation.verif.mjs verts. Suite : C6, ligne ouverte

## ligne 207 | section : Fermés
- **Item** : Écran 1.3, raccourci Rendez-vous : texte de conseiller alors que la prod n'a que l'équipe
- **Mesure qui le ferme** : décision Matteo 12697 (Q14) ; texte changé, écart déclaré et borné (ecarts-acceptes-lot1.json), 0 pixel hors zone (lot1a/README.md)

## ligne 208 | section : Fermés
- **Item** : Défaut du lot 0 : la spec comparait les écrans masqués à « X-masque.png » en vérifiant « X.masque.png » (Playwright réécrit le nom), donc le site à lui-même après le premier passage
- **Mesure qui le ferme** : trouvé et corrigé par la seconde Claudette (PR #66, nom « -masque » à la source, garde et témoin) ; X-masque.png identique à l'octet à la référence masquée dans les deux worktrees (cmp), donc les conclusions du lot 0 tiennent ; références masquées refaites au 1a

## ligne 209 | section : Fermés
- **Item** : Écrans 1.6 variante équipe recopiés depuis la sauvegarde
- **Mesure qui le ferme** : `cmp` identiques (3 fichiers), seuls fichiers différents (`diff -rq`) ; 1.6 ordi et tél à 0 pixel (lot1a/README.md)

## ligne 210 | section : Fermés
- **Item** : « Tout voir » du menu
- **Mesure qui le ferme** : ouvre /questions (écran 1.7 tél, 0 pixel ; accueil.verif.mjs)

## ligne 211 | section : Fermés
- **Item** : Mouvement du menu du téléphone
- **Mesure qui le ferme** : charte du prototype, mesuré image par image (lot1a/README.md) ; vidéo normal et réduit

## ligne 212 | section : Fermés
- **Item** : /ai-grand-challenge-2026 et son lien
- **Mesure qui le ferme** : page et test retirés (Matteo 12687) ; le lien était déjà retiré au lot 0

## ligne 213 | section : Fermés
- **Item** : Symbole de l'écran 1.2 absent de la sauvegarde
- **Mesure qui le ferme** : pièce déposée par Jarvis le 15/10 (`atelier/_blob/6e925716a704b787457986259ead549e.svg`, sha256 5ec017b0…68899) ; écran 1.2 du site, qui sert symbole-sombre.svg, à 0 pixel de cette référence (lot 0)

## ligne 214 | section : Fermés
- **Item** : Police chargée par le réseau dans les références
- **Mesure qui le ferme** : servie en local aux deux bouts (verify/clairiere/police.mjs) : mêmes empreintes qu'avec le réseau ; 10 passages d'identité + 10 du site à 5 sur 5 (lot 0, 15/10)

## ligne 215 | section : Fermés
- **Item** : Contrôle d'identité site / atelier à 0 pixel sur la coquille
- **Mesure qui le ferme** : 1.1 ordi, 1.1 tél, 1.2 à 0 pixel ; 1.4 et 1.5 à 0 pixel hors zone acceptée (docs/refonte-clairiere/lot0/README.md)

## ligne 216 | section : Fermés
- **Item** : Copie à l'octet de clairiere.css avec témoin
- **Mesure qui le ferme** : src/lib/clairiere/clairiere.test.ts, rouge sous CLAIRIERE_SABOTAGE=copie (15/10)

## ligne 217 | section : Fermés
- **Item** : Jour fictif des écrans de la home
- **Mesure qui le ferme** : 15/01/2027, calculé (Jarvis 15/10) : seule date de janvier des générateurs = le 20, devenu le 18 après correction du calendrier officiel (04/11/2026), jour fictif inchangé ; src/lib/clairiere/dates.ts, rouge sous CLAIRIERE_SABOTAGE=jour

## ligne 218 | section : Fermés
- **Item** : Mois passés de la frise d'Échéances : contraste 2,97:1 (axe, 15/10)
- **Mesure qui le ferme** : #6B756D (4,54:1) validé par Matteo (12703), dans l'atelier et le site ; axe 0 violation sur /echeances (sous-lot 3a)

## ligne 219 | section : Fermés
- **Item** : Carte de compte et roue ouvraient l'ancien panneau ; fonction d'effacement absente
- **Mesure qui le ferme** : sous-lot 3b : liens réels vers /reglages, roue active sur la page (écran 9.1) ; effacerTout sur CLES_STOCKAGE (effacement.test.ts, levier CLAIRIERE_SABOTAGE=effacement : 2 rouges) ; « Tout effacer » vérifié de bout en bout (reglages.verif.mjs)

## ligne 220 | section : Fermés
- **Item** : Échéances : filtre Master, bouton de tête de la Rentrée, étape passée non cochée, durée du toast
- **Mesure qui le ferme** : Matteo 12731 (15/10, 20h07) : filtre Master retiré (atelier retouché, 4 fichiers Ech recopiés de la sauvegarde) ; « Ouvrir etudiant.gouv.fr » ; l'étape passée non cochée disparaît ; toast de 8 s

## ligne 221 | section : Fermés
- **Item** : Commentaire faux « 27 événements »
- **Mesure qui le ferme** : S timeline.ts retiré au sous-lot 3a avec buckets.ts et l'ancien calendrier (aucun autre usage : grep sur src, 15/10) ; liens repris et cités dans src/lib/clairiere/echeances.ts

## ligne 222 | section : Fermés
- **Item** : Écran 1.6 : rendez-vous au CIO alors que seule la version équipe va en prod
- **Mesure qui le ferme** : variante équipe posée dans la sauvegarde et validée par Matteo (12678, 15/10)

## ligne 223 | section : Fermés
- **Item** : Contraste du texte discret et des placeholders (audit axe des 80 références, 15/10)
- **Mesure qui le ferme** : Matteo 12731 : règle unique, tout texte à 4,5:1 au moins, foncé au plus proche. clairiere.css e44fae5f : #6B776E -> #67736A (jeton entier : placeholder du champ de question, notes de chiffres, « Pas de chiffres ici »), .signal-champ::placeholder #7B857D -> #6B756D, .champ-r.clair input::placeholder #8A948C -> #6F7971. Références refaites : les 10 écrans qui portent ces règles, et eux seuls (liste attendue calculée à part, identique). axe sur les références : plus aucun de ces trois cas

## ligne 224 | section : Fermés
- **Item** : Réservation inerte, conseillers fictifs, adresse aide@orientai.gouv.fr
- **Mesure qui le ferme** : sous-lot 3c : la page enregistre le rendez-vous (clé clairiere_rendez_vous_v1, lue par l'accueil 1.6 : rendez-vous.verif.mjs) ; booking-client.tsx, components/booking et seeds.ts retirés (grep : aucune occurrence de « aide@orientai » ni de « Claire Lefèvre » dans src)

## ligne 225 | section : Fermés
- **Item** : « Effacer l'historique » sans confirmation
- **Mesure qui le ferme** : toast « Historique effacé. » avec Annuler pendant 8 s (Matteo 12752) ; reglages.verif.mjs : Annuler remet les 3 questions, sans Annuler l'historique reste effacé à 8 s

## ligne 226 | section : Fermés
- **Item** : Conformité : 28 écrans de conversation rouges (fermé le 05/11)
- **Mesure qui le ferme** : chantier comptes
- (cellules en plus) : cause mesurée sur Conv-2C-reponse-tel : seul écart, le badge « D'après » du commit 1282ec4 (décisions de Matteo 14054, 14056, 14059, 02/11) contre « Vérifié » dans l'atelier. Déclaré dans ecarts-communs.json (badge-dapres). Non rejoué sur les 28 un par un (consigne de Matteo 14300). Le pixel n'entre pas en CI, pour la même consigne : la CI joue parcours-reel.verif.mjs, qui contrôle la logique, pas le rendu

## ligne 227 | section : Fermés
- **Item** : Aucune identité ni limite sur le relais, le titre et le résumé (étude comptes du 03/11, section 2.1)
- **Mesure qui le ferme** : **L1, pas en prod** (ordre 2026-11-05-0135, OrientIA `docs/comptes/`) : le relais signe un billet par tour, titre et résumé passent par le moteur, comptés au budget ; `MISTRAL_API_KEY` n'est plus lue par `src`. Le `mur` s'affiche en ligne de panne jusqu'à LC, et `aide: true` n'y est pas encore montré

## ligne 228 | section : Fermés
- **Item** : Aucune base, aucun compte (étude comptes du 03/11, section 3)
- **Mesure qui le ferme** : **L2, pas en prod** (ordre 2026-11-05-0135) : PostgreSQL, Better Auth, code haché, âge côté serveur, refus sous 15 ans avec suppression, changement d'adresse, suppression du compte, e-mails affichés sans envoi. Transport Scaleway écrit, jamais joué. Clé maîtresse en variable d'environnement : Key Manager reste à brancher à la mise en service

## ligne 229 | section : Fermés
- **Item** : Aucun compteur (étude comptes du 03/11, section 6)
- **Mesure qui le ferme** : **L3, pas en prod** (ordre 2026-11-05-0135) : deux compteurs atomiques en base, fenêtre du samedi en SQL testée sur chaque heure de deux ans, question sans compte, plafonds par adresse et global, pause à 40 levée à minuit, codes premium, solde par l'avis signé du moteur. Joué dans Chromium (`verify/comptes-l3.verif.mjs`). Réglages : `src/lib/comptes/reglages.ts`, tous par variable

## ligne 230 | section : Fermés
- **Item** : Conversations seulement sur l'appareil (décision du 03/11)
- **Mesure qui le ferme** : **L4, pas en prod** (ordre 2026-11-05-0135) : bloc AES-256-GCM par conversation, une clé par compte, écriture à la fin du tour, import à la première connexion, détresse hors stockage par deux barrières (avis du moteur, contenu), effacement avec destruction de la clé, rejeu après restauration, inactivité à 12 mois. Joué dans Chromium sur deux appareils (`verify/comptes-l4.verif.mjs`). **Non établi : la restauration réelle d'un instantané à J+8, sans compte Scaleway**

## ligne 231 | section : Fermés
- **Item** : Revue à froid du serveur des comptes (ordre 2026-11-05-0415) : 15 défauts, dont course sur la réservation, mémoire et trace de détresse, effacement qui revient
- **Mesure qui le ferme** : **Pas en prod** : corrigés, 31 tests rouges sur cdb2f19 puis verts (`revue-froid.test.ts`). Restent ouverts : `QUESTIONS-MATTEO.md` 7 à 11. Préversions : ne jamais y brancher la base de prod. Tâche planifiée et route des codes : ligne suivante

## ligne 232 | section : Fermés
- **Item** : Aucune tâche planifiée, rétention jamais exécutée, liste des effacements perdue à la restauration, codes lisibles sur une préversion (ordre 2026-11-05-0535)
- **Mesure qui le ferme** : **Pas en prod** : cron quotidien `/api/v1/taches/quotidienne` (Hobby n'accepte pas plus, doc Vercel lue le 05/11), rétention sur 7 tables de plus, alerte en panne et à 48 h sans réussite, export et remise des effacements joués sur une vraie copie de base, `/api/dev/courriels` fermée sans `CLAIRIERE_DEV_COURRIELS=1`. 5 leviers (`taches.test.ts`), témoin sur un build (`verify/comptes-taches.verif.mjs`). Fiche : `docs/comptes/PROCEDURE-mise-en-service.md`, liée au code par `fiche.test.ts`. **Non établi :** aucun appel réel de Vercel, aucun instantané Scaleway. Ouverts : `QUESTIONS-MATTEO.md` 12 et 13

## ligne 233 | section : Fermés
- **Item** : E-mails de paiement absents ; file d'effacements vidée à la déconnexion, et un `*` en attente rejoué sur le compte suivant de l'appareil (ajout à l'ordre 2026-11-05-0535)
- **Mesure qui le ferme** : **Pas en prod** : refus de renouvellement, résiliation, fin d'accès, parent compris, sur les événements réels d'un abonnement de test (`stripe-evenements-reels.json`, sonde du 05/11). File par compte, qui survit à la déconnexion : `synchro.test.ts`, témoin Chromium `verify/comptes-effacements.verif.mjs`, 3 défauts rejoués sur copie jetable. Réglages, compte connecté : ni bloc ni Annuler, testé. **Non établi :** livraison réelle des webhooks ; un `*` différé efface aussi ce qui a été créé entre-temps sur un autre appareil. Ouvert : `QUESTIONS-MATTEO.md` 14

## ligne 234 | section : Fermés
- **Item** : Aucun e-mail, aucun outil pour Matteo (étude v2, section 4)
- **Mesure qui le ferme** : **Pas en prod** (ordre 2026-11-05-0135) : 12 gabarits indispensables, alertes à Matteo, fin d'accès, outil protégé en ligne de commande (`scripts/comptes/outil.mjs`). Parent, résiliation et refus de paiement : gabarits écrits, déclenchés par L5. **Aucun vrai e-mail n'est parti, le transport Scaleway n'a jamais été joué.** Aucune tâche planifiée : à poser à la mise en service

## ligne 236 | section : Fermés
- **Item** : « Jusqu'au [date] », « [Prix] par mois », Visa 4242 écrite en dur et `[Prix]` sur le Pack Parcoursup, chaîne verte (recette du 05/11, Chrome Windows)
- **Mesure qui le ferme** : la chaîne ne lisait que `/moi`, jamais le texte de l'écran. Générateur : `brancher()` remplit les marques, et échoue si une marque disparaît ; contrôle `sansMarque` dans `parcours-chaine.verif.mjs`, falsifié sur le build 3766fb9. Écarts dans ECARTS.md

## ligne 260 | section : Mise en service réelle, ordre 2026-11-05-1140 (14346, 14348, 14359, 14361, 14363)
- **Recette du 05/11 : plus aucun défilement à l'ordinateur, barre au travers du titre, retour sur les arbres, offres et paiement coupés, cadre de paiement blanc, sceau sur le logo** : Carte qui se soulève sous le pointeur pendant le défilement (là où il reste)
- **ordre 2026-11-05-0935. Cause mesurée : scène de 790 px dans une fenêtre de 695, et titre remonté à 56 px sous une barre restée à 84 px. `sans-defilement.verif.mjs` : ancienne version 2 verts sur 80 à 1536 x 695. Leviers `SABOTAGE=hauteur`, `barre`, `focus`, `saut`** : mesuré le 05/11 sur l'ancienne version : 10 px de plus que ses voisines, et elle penche. Supposé être le bug signalé par Matteo sur les offres (4.png), non confirmé par lui. `data-defile` coupe le survol pendant le défilement, contrôle dans `sans-defilement.verif.mjs`, rouge sur l'ancienne version

## ligne 261 | section : Mise en service réelle, ordre 2026-11-05-1140 (14346, 14348, 14359, 14361, 14363)
- **Recette du 05/11 : plus aucun défilement à l'ordinateur, barre au travers du titre, retour sur les arbres, offres et paiement coupés, cadre de paiement blanc, sceau sur le logo** : Déconnexion refusée : l'écran disait « À bientôt » et effaçait l'appareil, le cookie restait
- **ordre 2026-11-05-0935. Cause mesurée : scène de 790 px dans une fenêtre de 695, et titre remonté à 56 px sous une barre restée à 84 px. `sans-defilement.verif.mjs` : ancienne version 2 verts sur 80 à 1536 x 695. Leviers `SABOTAGE=hauteur`, `barre`, `focus`, `saut`** : lu par Claudette 1 (#142), reproduit le 05/11 sur l'ancien build : `parcours-reel.verif.mjs`, scénario 8, rouge sur l'ancien code, serveur en panne et réseau coupé

