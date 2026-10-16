# Sous-lot 3d de la refonte Clairière : texte très grand dans la conversation (9.3)

Ordre 2026-10-15-1845 (Jarvis), sous-lot 3d, débloqué par l'entrée de 1b et 1c dans `refonte/clairiere` (0c37444) ;
ordre de passage validé par Jarvis le 16/10 (3d, puis Range, puis fiche 2.4). Branche `feat/clairiere-lot3d`, depuis
`refonte/clairiere` (a9fb2b3). Moteur non touché.

## Ce que le sous-lot pose

- La conversation lit le réglage de Réglages (`useA11yPrefs`) : « Très grand » pose les classes de l'atelier sur la
  lecture, `tg-o` à l'ordinateur, `tg-t` au téléphone (VueConversation.tsx, deux lignes). Seules la question et la
  réponse grossissent, comme dans 9.3. Le reste de 9.3 est l'échange de 2.2, déjà posé au lot 1 (bas du fil de
  118 et 116 px compris).
- Harnais : `etatConversation` du lot 1 exporté (un mot) et repris pour 9.3 avec la préférence ; mêmes écarts que 2.2
  (défilement du fil, exposants retirés de la référence, Q15 C).
- `reglages.verif.mjs` : de bout en bout, « Très grand » choisi dans Réglages agrandit la conversation, « Normal » la
  rend.

## Mesures (16/10, serveur de prod local)

| Étape | Résultat |
|---|---|
| 9.3 ordinateur et téléphone, compte strict | 0 pixel |
| Témoins de taille (levier `VK_TAILLE`) | normal : 2 rouges (149 526 et 188 429 pixels, sur la question et la réponse seules, carte des écarts relue) ; grand : 2 rouges |
| Leviers | luminosité, un_px, gardien_decalage, gardien_taille : 2 rouges chacun, motif lu |
| Tous les écrans de la branche | atelier 63 sur 63, site 63 sur 63 |
| Harnais | reglages 39 (37 de la base, qui n'a pas encore le correctif de « Tout effacer » de #78, plus 2), conversation-a11y 20, conversation-mouvement 20, conversation-suite 10, pannes 97, accueil 24, coquille 31 |
| Gate statique | tsc 0, eslint 0 erreur, vitest 324 sur 324 |

## À valider

- « Grand » n'a pas d'écran : il ne change que Réglages. Proposition au BACKLOG : valeurs intermédiaires, à dessiner
  dans l'atelier.

## Fichier partagé touché

`src/components/clairiere/conversation/VueConversation.tsx` (lot 1) et `verify/clairiere/etats-lot1.mjs` (export) :
annoncés à Jarvis, le sous-lot « mouvement » passera par la même vue.

Planches : `planche-Reg-3-tres-grand-<ordi|tel>.png`, contre la référence dérivée, 0 pixel.
