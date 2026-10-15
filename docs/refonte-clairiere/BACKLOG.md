# Backlog de la refonte Clairière

Créé le 15/10/2026 (phase A de l'ordre 2026-10-15-1634) : le dépôt n'en avait aucun
(`git ls-tree -r --name-only origin/main | grep -i backlog` vide). Chaque item cite la mesure qui l'ouvre. Un item se
ferme avec la mesure qui le ferme.

## Ouverts

| Item | Lot | Mesure qui l'ouvre |
|---|---|---|
| Police chargée par le réseau dans les références | 0 | 1 passage sur 5 sous le levier `--creme` avec des écarts de glyphes sur 2 écrans téléphone, cause non établie (PROPOSITION.md §2) |
| Contrôle d'identité site / atelier à 0 pixel sur la coquille | 0 | aucun écran du site n'existe encore ; témoin de la méthode : PROPOSITION.md §2 |
| Copie à l'octet de clairiere.css avec témoin | 0 | à créer (PROPOSITION.md §3.1) |
| Renommage OrientAI vers Clairière dans l'interface et les métadonnées | 0 | 87 occurrences dans src hors tests (`grep -rno "OrientAI" src --include=*.ts --include=*.tsx \| grep -v '\.test\.' \| wc -l` sur fb1ca08) + 3 marques coupées par un span (`grep -rn "Orient<" src`) |
| Écran 1.6 : rendez-vous au CIO alors que seule la version équipe va en prod | 1 | Matteo 12674 ; aucun écran 1.6 version équipe dans l'atelier |
| Jour fictif des écrans de la home | 1 | 1.1 à 1.5 et 1.7 montrent le 20 janvier comme prochaine date, 1.6 est au 10/02/2027 (Q2) |
| Crise : numéros en champ structuré | 1 | texte seul, M src/rag/scope_classifier.py:216-232 |
| Encart d'aide : numéros en champ structuré | 1 | texte Markdown, M src/v2/routeur.py:166-169 |
| Crise et hors sujet indiscernables côté site | 1 | les deux passent par `court_circuit`, M routeur.py:291-332 |
| Signalements : enregistrement et identifiant de tour | 1 | aucun endpoint (inventaire moteur §7) ; `done` sans identifiant de tour, M v2.py:515-520 |
| Vérifié : listes et filtres des recherches ratées | 1 | comptes seulement, M src/api/forme.py:161-172 ; `arguments` non copiés, :166 |
| done.aide, done.court_circuit, done.secours lus nulle part | 1 | grep vide dans S src (inventaire site §3) |
| Fiche : tendance, coordonnées, boursiers, académie, insertion | 2 | M src/api/fiches.py:8-9, 32-45 ; lat/lon seulement dans M src/v2/outils.py:651, 665 |
| Calendrier 2027 officiel non publié | 3 | TIMELINE_2026 : 24 événements, rien sur Parcoursup 2027 (S src/lib/calendar/timeline.ts:81, mesure vitest du 15/10 citée au README de l'atelier l.36) |
| Réservation inerte, aucun rendez-vous enregistré | 3 | S booking-client.tsx:146-151, 377 |
| Fonction d'effacement absente | 3 | README de l'atelier l.40 |
| Commentaire faux « 27 événements » | 3 | S timeline.ts:73 dit 27 ; `awk "NR>=81 && NR<426" src/lib/calendar/timeline.ts | grep -c 'id: "'` rend 24 (15/10) |

## Fermés

| Item | Mesure qui le ferme |
|---|---|
| Symbole de l'écran 1.2 absent de la sauvegarde | pièce déposée par Jarvis le 15/10 (`atelier/_blob/6e925716a704b787457986259ead549e.svg`, sha256 5ec017b0…68899) ; rendu de référence : voir l'order-done du lot 0 |
