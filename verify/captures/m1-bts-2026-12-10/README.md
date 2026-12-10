# M1 BTS sur la fiche : captures avant / après (ordre 2026-12-10-1755)

Spec : `verify/clairiere/fiche-m1.spec.mjs` (verify-kit v2). Données au moment des captures : `fiches_m1_bts_contrat_2026-12-10.json`,
réponses de `GET /v2/fiches` de la prod du 10/12 (aucun appel de modèle) plus les phrases du contrat de la PR moteur #394.
Remplacées depuis par `src/lib/api/__fixtures__/fiches_m1_bts_prod_2026-12-10.json`, relevé de prod après #394 : textes
de Bobigny et Castres identiques à l'octet, les captures restent valables. Conversation simulée (aucun tour payant).

- `avant-*` : build de `main` 42d6a92 (ce que sert clairiere.eu le 10/12), mêmes réponses, champs neufs compris : main
  les ignore et garde les tuiles.
- `apres-*` : build de la branche `feat/m1-bts-phrases`.
- `tel` : 375 x 812 ; `ordi` : 1440 x 900. `psup_app-46220` : Bobigny, BTS Gestion de la PME en apprentissage, une série.
  `psup-10270` : Castres, BTS Opticien-lunetier, deux séries.
- `lignes-375.json` : texte, taille, largeur et nombre de lignes rendues de chaque chaîne au téléphone, 16 fiches (dont
  les 6 de BTS). Toutes les phrases tiennent en 2 lignes ; le périmètre le plus long (`psup_app:13774`, 133 caractères)
  en prend 3.

À rejouer sur un relevé de prod une fois le moteur en ligne (BACKLOG du site, section M1).
