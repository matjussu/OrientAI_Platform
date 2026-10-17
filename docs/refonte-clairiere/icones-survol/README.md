# Survol des icônes : pose dans le site (ordre 2026-10-17-1515)

Retour n°3 de Matteo (16/10) : une animation propre à chacun des boutons Envoyer, Micro, Mes possibilités, Échéances,
Rendez-vous et Loupe. Démo comparée par Matteo sur la PR #110 (brouillon, jamais fusionnée, branche
`feat/clairiere-icones-survol`, rapport dans son `docs/refonte-clairiere/icones-survol/README.md`). Choix de Matteo
(Telegram 13011, 17/10) :

| Bouton | Variante | Ce qui se passe au survol |
|---|---|---|
| Envoyer | C, le bouton s'avance | le bouton monte de 2 px, une lueur d'ocre l'entoure, la flèche suit (reste) |
| Micro | B, le micro se lève | la capsule monte de 2 px sur son pied (reste) |
| Mes possibilités | A, le signet se remplit | le signet se remplit d'ocre, fondu seul (reste) |
| Échéances | B, un jour s'allume | une pastille d'ocre apparaît dans la grille du calendrier (reste) |
| Rendez-vous | A, un signe de tête | la tête descend puis remonte, une fois par survol |
| Loupe | B, le verre grossit | le verre grandit, le manche reste en main (reste) |

PR #111, empilée sur `feat/clairiere-fluidite-2b` (#109) : à recibler sur main après la fusion de #109.

## Ce qui a changé

- `src/styles/clairiere/survol-icones.css` (nouveau, importé dans `globals.css`, couche `clairiere`) : CSS seul, sur
  les classes du site (`.envoyer`, `.micro`, `.side .nav a[href=...]`, `.side .hist-tete .ico`). Durées et courbes :
  jetons de `mouvement.css` uniquement (`--d-court`, `--d-moyen`, `--d-ample`, `--c-sortie`, `--c-doux`). Ce qui reste
  en place repart en 0,75 fois sa durée d'entrée (charte, `FACTEUR_SORTIE`).
- `src/components/clairiere/icones.tsx` : `IcoCalendrier` porte une pastille `.ico-jour`, invisible au repos partout
  (y compris dans le menu du téléphone), allumée seulement au survol d'Échéances dans la barre latérale.
- Aucun fichier de Claudette 1 touché (liste de l'ordre).

Partout où les boutons apparaissent sur ordinateur : champ de l'accueil (barre ouverte et repliée), champ de la
conversation, barre latérale. Survol sous `@media (hover: hover) and (pointer: fine)` ; le focus clavier
(`:focus-visible`) joue le même état ; mouvement réduit : déplacements retirés, fondus gardés (lueur d'Envoyer, signet,
pastille qui apparaît sans grandir).

## Vérification (verify-kit v2, Chromium seulement, 17/10)

- **Gate statique** (`verify-web.sh`) : typecheck, lint, 314 tests, build, 4 sur 4. Les 5 avertissements de lint sont
  dans d'autres fichiers et existaient avant.
- **Source unique du mouvement** : `mouvement.test.ts` vert. Il lit bien le nouveau fichier : sur une copie jetable,
  une durée en dur ajoutée à `survol-icones.css` le fait rougir (« survol-icones.css : .envoyer { transition: opacity
  150ms ease; »), l'arbre de travail n'est pas touché.
- **Harnais** `verify/clairiere/survol-icones.verif.mjs`, sur le build : 77 contrôles verts.
  - Accueil barre ouverte, accueil barre repliée, conversation : au repos rien ne tourne ; chaque survol lance la
    bonne propriété (Envoyer : transform et box-shadow ; Micro et Loupe : transform ; Mes possibilités : fill ;
    Échéances : opacity et transform ; Rendez-vous : keyframes `survol-signe`). État d'arrivée lu sur les styles
    calculés : Envoyer levé de 2 px, pastille d'Échéances à l'opacité 1 au survol et 0 au repos.
  - Clavier : le focus joue l'animation des 6 boutons.
  - Mouvement réduit : aucun déplacement ; le signet se remplit encore ; la pastille s'allume sans grandir. Témoin : en
    mouvement normal, la même mesure voit 5 boutons se déplacer (Mes possibilités n'est qu'un fondu).
  - Toucher : les 8 règles de survol des 6 boutons sont toutes sous `(hover: hover)`, ce média est faux au toucher ;
    témoin : une règle non gardée injectée est trouvée. On ne tape pas : sous l'émulation tactile de Chromium, un appui
    ne pose pas `:hover` (mesure du 17/10 sur la démo #110), un contrôle par appui ne pourrait pas échouer.
  - Téléphone : la pastille du calendrier reste invisible dans le menu (opacité 0).
  - axe sans violation sur la conversation, 0 erreur console.
- **Repos inchangé, au pixel** : la base 002c828 (`git archive`, servie à part) et cette branche, mêmes états, mêmes
  données, même horloge : 0 pixel différent sur 5 écrans (accueil ordinateur, barre repliée, conversation, Échéances,
  menu du téléphone). Témoin du même instrument : la base n'a aucune pastille `.ico-jour`, la branche une ; Envoyer
  survolé diffère de 5 748 pixels entre les deux.
- **Régression visuelle** `verify/clairiere/survol-icones.spec.mjs` : état d'arrivée de 6 survols (Envoyer accueil et
  conversation, Micro, Mes possibilités, Échéances, Loupe) ; 6 baselines `verify/__baselines__/survol-icones-*.png`,
  générées sur cette spec seule, deux passages verts consécutifs, aucune image en double (md5).
- **Vidéo Chromium** : `scripts/refonte-clairiere/video-survol-icones.mjs`, 50 s, 1280 x 720 : accueil (6 boutons),
  barre repliée et conversation (Envoyer, Micro), à vitesse réelle puis avec `--lent` à 4. Pointeur visible injecté
  pour le tournage, posé à côté de l'icône. Hors dépôt :
  `~/projets/_orientai-ref/icones-survol-2026-10-17/survol-icones-site.mp4`.

- **Après le merge de 2b** (bbd4a96, Coquille.tsx et fichiers de vérification seulement, aucun chevauchement) : gate
  4 sur 4 (314 tests, build), harnais 77 verts, régression visuelle 6 sur 6, sur d95421f.
- **Aperçu Vercel** ouvert dans Chromium par le lien de partage (17/10) : une pastille `.ico-jour`, Envoyer survolé
  levé de 2 px, pastille d'Échéances allumée au survol. Une erreur console, qui ne vient pas du lot : le script
  `vercel.live` injecté par Vercel sur les aperçus est bloqué par notre CSP (même constat sur la démo #110).
- La CI GitHub (lint jsx-a11y, Playwright) ne tourne pas sur cette PR tant que sa base est `feat/clairiere-fluidite-2b`
  (seul Vercel est rapporté) : elle tournera au reciblage sur main.

Non fait, par décision : aucune passe WebKit, aucune vérification au téléphone (17/10). Recette de Matteo à faire.

## Oracle vision

```json
{
  "captures": ["verify/__baselines__/survol-icones-*.png (6)", "images de la vidéo", "A/B au repos (5 écrans)"],
  "reference": "démo #110, variantes choisies par Matteo (13011) ; base 002c828 pour le repos",
  "score": 0.9,
  "verdict": "pass",
  "differences": [
    { "zone": "barre latérale", "attendu": "animation lisible", "constate": "icônes de 16 px : le signe de tête de Rendez-vous A est discret, comme sur la démo", "gravite": "mineur" },
    { "zone": "vidéo, passage vers la conversation", "attendu": "-", "constate": "une image montre la conversation en cours de chargement pendant la navigation (état transitoire, hors du lot)", "gravite": "mineur" }
  ]
}
```
