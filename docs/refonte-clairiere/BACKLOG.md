# Backlog de la refonte Clairière

Créé le 15/10/2026 (phase A de l'ordre 2026-10-15-1634) : le dépôt n'en avait aucun
(`git ls-tree -r --name-only origin/main | grep -i backlog` vide). Chaque item cite la mesure qui l'ouvre. Un item se
ferme avec la mesure qui le ferme.

## Ouverts

| Item | Lot | Mesure qui l'ouvre |
|---|---|---|
| Renommage : restes visibles (dossier du jury INRIA, /recit, erreurs techniques du flux, prompt de résumé, faux contacts de la réservation) | 1 et 3 | après le lot 0 : 45 occurrences dans src hors tests, dont 15 visibles listées dans la PR du lot 0 (avant : 87 (`grep -rno "OrientAI" src --include=*.ts --include=*.tsx \| grep -v '\.test\.' \| wc -l` sur fb1ca08) + 3 marques coupées par un span) |
| Écrans 1.6 variante équipe : recopier depuis la sauvegarde, empreinte à refaire | 1 | Matteo 12678 ; l'atelier en ligne n'a pas la retouche (Jarvis, 15/10) |
| Ancienne suite visuelle verify/visual.spec.mjs : 11 baselines rouges par construction | 1 | 11 rouges sur le lot 0 (police et palette), lecture des planches : mise en page intacte ; à retirer avec les composants qu'elles décrivent |
| Carte de compte « Ajouter votre prénom » et roue : ouvrent l'ancien panneau, sans champ prénom | 3 | lien /reglages (page du lot 3), clic intercepté vers A11ySettings |
| Bouton micro (dictée) sans effet sur l'accueil | 1 | Accueil.tsx, à brancher avec le champ de la conversation |
| « Tout voir » du menu ramène à l'accueil | 1 | page « Vos questions » (écran 1.7) |
| Mouvement de la coquille (ouverture du menu, charte du prototype) | 1 | aucune animation ajoutée au lot 0 ; prototype à copier dans docs/refonte-clairiere/ (Q4, accord de Jarvis) |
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
| Vecteurs SSE existants divergés entre site et moteur (V12 à V17 : `v2f` côté site, `v2l` et `aide: null` côté moteur) | 1 (1b) | sha256 44778a05… (site src/lib/api/__fixtures__/vecteurs_sse_v2.json) contre 7ffef08d… (moteur docs/prod/vecteurs_sse_v2.json, 104ef0a1), 15/10 ; aucun test ne compare les deux copies |
| Calendrier 2027 officiel non publié | 3 | TIMELINE_2026 : 24 événements, rien sur Parcoursup 2027 (S src/lib/calendar/timeline.ts:81, mesure vitest du 15/10 citée au README de l'atelier l.36) |
| Réservation inerte, aucun rendez-vous enregistré | 3 | S booking-client.tsx:146-151, 377 |
| Fonction d'effacement absente | 3 | README de l'atelier l.40 |
| Identité de l'atelier : 1 rouge sur 11 passages (faux rouge) | tous | sous-lot 3a, 15/10 : écran 1.2, premier passage de la session, artefact non conservé ; harnais d'origine 3 sur 3 dans la même session ; 10 passages suivants verts. Si ça se reproduit, garder l'artefact (consigne Jarvis) |
| Filtre Master sans étape | 3 ou avant bascule | l'atelier n'a aucune date de démo Master (filtre non pressé en 7.1) ; le filtre bascule mais n'ajoute rien (echeances.ts) |
| Bouton de tête des étapes sans tête dans l'atelier | avant bascule | l'atelier n'en dessine que deux (vœux, bourse) ; Rentrée « Ouvrir etudiant.gouv.fr » et Master « Ouvrir MonMaster » SUPPOSÉS (echeances.ts, BOUTON_PAR_DEMARCHE) |
| Étape dont la fin est passée sans être cochée | 3 | aucun écran ; elle quitte la page (ni tête, ni liste) : prochaineEtape et la liste filtrent fin >= jour (echeances.ts) |
| Durée de la confirmation « Rangé dans Déjà fait » | 1 (charte du mouvement) | 8 s, choisie (DUREE_TOAST_MS, Echeances.tsx) ; aucun écran ne la fixe |
| Liens de l'accueil vers /calendrier | 1 | Accueil.tsx et Raccourcis.tsx (lot 1) ; servis par la redirection 308 vers /echeances (curl, 15/10) |

## Fermés

| Item | Mesure qui le ferme |
|---|---|
| Symbole de l'écran 1.2 absent de la sauvegarde | pièce déposée par Jarvis le 15/10 (`atelier/_blob/6e925716a704b787457986259ead549e.svg`, sha256 5ec017b0…68899) ; écran 1.2 du site, qui sert symbole-sombre.svg, à 0 pixel de cette référence (lot 0) |
| Police chargée par le réseau dans les références | servie en local aux deux bouts (verify/clairiere/police.mjs) : mêmes empreintes qu'avec le réseau ; 10 passages d'identité + 10 du site à 5 sur 5 (lot 0, 15/10) |
| Contrôle d'identité site / atelier à 0 pixel sur la coquille | 1.1 ordi, 1.1 tél, 1.2 à 0 pixel ; 1.4 et 1.5 à 0 pixel hors zone acceptée (docs/refonte-clairiere/lot0/README.md) |
| Copie à l'octet de clairiere.css avec témoin | src/lib/clairiere/clairiere.test.ts, rouge sous CLAIRIERE_SABOTAGE=copie (15/10) |
| Jour fictif des écrans de la home | 15/01/2027, calculé (Jarvis 15/10) : seule date de janvier des générateurs = le 20 ; src/lib/clairiere/dates.ts, rouge sous CLAIRIERE_SABOTAGE=jour |
| Mois passés de la frise d'Échéances : contraste 2,97:1 (axe, 15/10) | #6B756D (4,54:1) validé par Matteo (12703), dans l'atelier et le site ; axe 0 violation sur /echeances (sous-lot 3a) |
| Commentaire faux « 27 événements » | S timeline.ts retiré au sous-lot 3a avec buckets.ts et l'ancien calendrier (aucun autre usage : grep sur src, 15/10) ; liens repris et cités dans src/lib/clairiere/echeances.ts |
| Écran 1.6 : rendez-vous au CIO alors que seule la version équipe va en prod | variante équipe posée dans la sauvegarde et validée par Matteo (12678, 15/10) |
