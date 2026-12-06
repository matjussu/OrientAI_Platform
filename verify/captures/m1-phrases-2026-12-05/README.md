# M1 sur la fiche : captures avant / après (ordre 2026-12-05-1405)

Spec : `verify/clairiere/fiche-m1.spec.mjs` (verify-kit v2). Données : réponses réelles de `GET /v2/fiches` de la prod du
05/12 (aucun appel de modèle), servies à la page ; conversation simulée (aucun tour payant).

- `avant-*` : build de `main` 69214c0 (ce que sert clairiere.eu le 05/12), avec les mêmes réponses de la route, champs
  neufs compris : main les ignore.
- `apres-*` : build de la branche `feat/m1-phrases`.
- `tel` : 375 x 812, `ordi` : 1440 x 900. Les 4 fiches témoins : `psup-2032` (Théo, BUT informatique, Bourg-en-Bresse),
  `mm-1801081AVB4N` (Sarah, master Marketing, Tours), `psup_app-46220` (Yanis, BTS PME en apprentissage, Bobigny),
  `mm-1402045MUZX6` (master Études politiques, Nanterre : tous poursuivent). `badge-1`, `badge-16` : le badge sous une réponse.
- `lignes-375.json` : texte, taille, largeur et nombre de lignes rendues de chaque chaîne, 11 fiches, au téléphone.
- `comparaison-sonde.md` : ces lignes face à la sonde de la conception (OrientIA `docs/verite/m1-phrases/lignes_375.json`).
  Égales partout où la sonde a mesuré le même texte. Écart : la phrase d'apprentissage servie (103 caractères) prend 3
  lignes ; la sonde avait mesuré une forme plus courte (85) en 2.

Bobigny garde ses tuiles InserJeunes (« 50 % en emploi 12 mois après », « 46 % poursuivent leurs études ») : hors de ce lot,
décision de Jarvis du 05/12, B857 du moteur.
