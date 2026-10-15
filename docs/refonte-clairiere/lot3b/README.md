# Sous-lot 3b de la refonte Clairière : Réglages

Ordre 2026-10-15-1845 (Jarvis), sous-lot 3b. Branche `feat/clairiere-lot3b`, PR vers `refonte/clairiere`. Moteur non touché.

## Ce que le sous-lot pose

- Page `/reglages` (écrans 9.1 et 9.2, ordinateur et téléphone) : prénom (Retirer), taille du texte (Normal, Grand,
  Très grand), police adaptée à la dyslexie, Vos données (effacer l'historique ; tout effacer avec confirmation :
  fenêtre à l'ordinateur, feuille du bas au téléphone, comptes réels), À propos.
- Coquille : la carte de compte et la roue mènent à `/reglages` par de vrais liens ; la roue est active sur la page
  (atelier, écran 9.1). Le panneau A11ySettings est retiré, avec la route POST `/api/v1/falc-rewrite`.
- Préférences (`src/hooks/use-a11y-prefs.ts`, même clé `orientai_a11y_prefs_v1`) : dyslexie et taille du texte ;
  lecture tolérante de l'ancienne forme ; lecture facilitée, synthèse vocale et réponse d'un bloc retirées
  (`streamingDisabled` et `voiceOutput` rendus toujours false tant que la conversation du lot 1 les lit). La taille est
  posée sur `html[data-taille-texte]` ; son application à la conversation (écran 9.3) est le sous-lot 3d.
- Police dyslexie réellement appliquée aux pages Clairière : `src/styles/clairiere/reglages.css` (la règle de
  globals.css ne passait pas les styles en ligne de l'atelier ; mesuré par reglages.verif.mjs sur le contenu et la barre
  latérale).
- Effacement : `src/lib/clairiere/effacement.ts`, sur `CLES_STOCKAGE` du lot 0 ; test et levier
  `CLAIRIERE_SABOTAGE=effacement` (2 rouges).
- Atelier : `Reg-1-page-tel.dc.html` recopié de la sauvegarde corrigée par Jarvis (le générateur omettait « À propos »
  sur l'écran haut, gen_regl.py l.1717 ; sha256 2571ce1f).

## Mesures (15/10, serveur de prod local, verify-kit v2)

| Étape | Résultat |
|---|---|
| Gate statique (typecheck, lint, tests, build) | 4 sur 4 ; vitest 316 |
| Lint a11y strict de la CI ; e2e | 0 erreur ; 13 sur 13 (le test du panneau retiré remplacé par celui de la confirmation : focus gardé, Échap, retour au déclencheur) |
| Conformité au compte strict, 24 écrans (lots 0, 1, 3a, 3b) | 3 passages, 24 sur 24 ; identité de l'atelier 2 passages, 24 sur 24 |
| Leviers sur les 5 écrans de Réglages | luminosité, 1 px, gardien décalage, gardien taille, couleur du texte : 5 rouges chacun ; sur 9.1 tél bas et 9.2 tél : décalage 1 px, un seul élément, intrus : rouges |
| Comportement (`reglages.verif.mjs`) | tout vert : prénom avec espace, Retirer, taille, dyslexie appliquée et retirée, confirmation (comptes, focus, Tab, Échap), effacer l'historique, tout effacer de bout en bout (instantané au départ de la page : les 7 clés retirées ; après rechargement aucune donnée), feuille du bas et voile au téléphone, axe 0, console 0 |
| Échéances, accueil, coquille (`*.verif.mjs`) | tout vert |

## Écarts acceptés (`verify/clairiere/ecarts-acceptes-lot3.json`)

- Les 5 écrans : tramage du conteneur défilant (accord Jarvis 15/10 18h48).
- 9.1 téléphone bas et 9.2 téléphone : décalage sous-pixel du bas de page, valeur mesurée 0,40625 px (accords
  20h18 et 20h38) : garde d'appariement, 61 éléments visibles côté atelier, 58 paires, 51 translatées (minimum 50),
  éléments sans paire déclarés nommément (les 2 lignes « À propos » reportées, les conteneurs de chaque côté). Avant
  translation : 68 484 et 68 219 pixels (planches `-brut-avant-translation`). Correction : « 106 paires » annoncé d'abord
  pour 9.1 téléphone bas était le compte de 7.3 ordinateur.

Planches : `planche-<écran>.png` (atelier, site, carte des écarts), toutes à 0 pixel.
