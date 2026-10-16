# Refonte Clairière

Implémentation de la nouvelle plateforme à l'identique des maquettes de l'atelier (version 116, 80 écrans retenus sur
9 pages, validés par Matteo les 14 et 15/10/2026), branchée au moteur. L'atelier fait foi pour les écrans et les
textes ; la charte du mouvement du prototype fait foi pour le mouvement.

- `PROPOSITION.md` : phase A (ce qui disparaît, méthode de comparaison et son témoin, traduction de clairiere.css,
  plan des lots et contrats moteur, questions).
- `CARTE.md` : écran par écran, produite par `node scripts/refonte-clairiere/carte.mjs` (`--verifier` pour contrôler).
- `CSS-INVENTAIRE.md` : produit par `node scripts/refonte-clairiere/inventaire-css.mjs`.
- `annotations.mjs` : ce que la carte ajoute à l'atelier (route, composants, données, manques, lot).
- `BACKLOG.md` : items ouverts avec leur mesure.
- `atelier/` : copie de la sauvegarde `~/projets/_orientai-ref/maquettes-plateforme-2026-10-14/` (écrans, clairiere.css,
  canvas.json, logos). Ne pas modifier : c'est la référence.
- `temoin/` : planches du témoin d'écart.

Comparer (voir PROPOSITION.md §2) :

```
node verify/clairiere/references.mjs <écran.dc.html...>
VK_TEST_DIR=$PWD/verify/clairiere ~/projets/.claude/verify-kit/node_modules/.bin/playwright test \
  --config ~/projets/.claude/verify-kit/visual.config.mjs --retries=0
```
