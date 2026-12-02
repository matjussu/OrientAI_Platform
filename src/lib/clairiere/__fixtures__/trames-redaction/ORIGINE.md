Vecteurs du contrat moteur-site des phrases d'attente (B810, ordre 2026-12-02-1030), copiés tels quels de la branche moteur
`fix/phrases-attente`, commit 3d932146 (« vecteurs du contrat tirés de trois vrais tours, témoin local de B810 »),
`docs/forme/phrases-attente/vecteurs/`, inchangés à la tête e9524280 (relu le 02/12). Trames d'étape de trois VRAIS tours du
témoin local du 02/12 de Claudette 1 (v2x, `src_v2_sha` c2fb8b404e4c, réglages de la prod), contrat point 8 :
- `outil-apres-redaction.json` : le modèle rappelle un outil après chaque rédaction (3 fois) ;
- `erreur-puis-redaction.json` : une erreur d'outil masquée (rien n'est émis), puis la rédaction, une étape et la rédaction finale ;
- `recherche-vide.json` : deux recherches vides, et un profil retenu à fin vide.
Les premiers vecteurs (78fb7d59, modèle scripté) sont retirés, dont `redaction.json`.
