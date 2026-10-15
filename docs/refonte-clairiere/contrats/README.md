# Contrats front / moteur du lot 1 (C1 à C4)

Ordre 2026-10-15-1840 (Jarvis), étape 1A, 15/10/2026. Proposés, pas encore codés d'un côté ni de l'autre.

| Contrat | Écrans | Ce qui s'ajoute au moteur | Fichier |
|---|---|---|---|
| C1 Crise structurée | 3.1, 3.5 | `done.crise` | [C1-crise.md](C1-crise.md) |
| C2 Numéros de l'encart d'aide | 3.2, 3.3, 3.4 | `done.aide.titre`, `.intro`, `.numeros`, `.autour` | [C2-aide.md](C2-aide.md) |
| C3 Signalements | 4.5, 4.6 | `done.tour_id`, `POST /v2/signalements` | [C3-signalements.md](C3-signalements.md) |
| C4 Vérifié | 6.1, 6.2 | `done.verification.fiches_lues`, `.pages`, `.recherches_vides` | [C4-verifie.md](C4-verifie.md) |

## Règles communes

1. **Ajouts seulement.** Aucun champ existant n'est modifié ni retiré tant que la prod sert fb1ca08 (site) : le texte
   de la trame `token` reste celui d'aujourd'hui, à l'octet (crise, aide, hors sujet compris). Les nouveaux champs
   doublent ce texte sous une forme structurée ; ils ne le remplacent pas.
2. **Le site tolère leur absence.** Le moteur de prod (v2l, image 1cc32b76) ne les émet pas. Chaque contrat a un
   vecteur de repli (`*-R1`) qui fixe ce que le site affiche sans eux ; le test du site le rejoue.
3. **Les textes affichés sont ceux de l'atelier**, lus par script dans les artboards (espaces insécables compris), pas
   ceux du `token` quand ils diffèrent (exemple : le 15 est en tête dans l'atelier, le 3114 dans URGENT_RESPONSE).
4. **Clés nommées en français**, comme les champs existants de `done` (`court_circuit`, `secours`, `verification`).

## Vecteurs partagés

`vecteurs/C1-crise.json` à `vecteurs/C4-verifie.json`, produits par
`node scripts/refonte-clairiere/vecteurs-contrats.mjs`, jamais édités à la main. Chaque vecteur porte :

- `entree` : l'état du moteur (routage, niveau de mal-être, appel d'outil) ; `null` pour un vecteur de repli ;
- `trame` : ce que le moteur émet (`token`, champs de `done`) et `absents`, les clés qui ne doivent pas y être ;
- `affichage` : ce que le site en montre.

Le test du moteur rejoue `entree -> trame` ; le test du site rejoue `trame -> affichage`. Un vecteur rouge d'un côté
dit lequel des deux a quitté le contrat.

Sources des chaînes : les artboards `Cas-1`, `Cas-2`, `Cas-3`, `Cas-4`, `Ver-1`, `Ver-2`, `Pan-5`, `Pan-6` (empreinte de
chaque fichier dans `sources.atelier`) et, pour les textes que le moteur émet déjà, `URGENT_RESPONSE`, `HORS_SUJET`,
`SALUTATION`, `AIDE`, `AIDE_DOUX` lus par `ast` dans `src/rag/scope_classifier.py` et `src/v2/routeur.py` à la
référence 104ef0a1 (empreinte de chaque fichier dans `sources.moteur`).

Le générateur refuse d'écrire si l'atelier contredit le moteur là où ils doivent coïncider (introduction de la crise,
phrase douce), ou si un compte lu diffère de l'atelier (6 numéros, 2 dans l'encart, 3 motifs, 4 + 2 et 1 + 3 + 1 lignes
de Vérifié).

### Accord entre les deux dépôts

Les deux dépôts gardent une copie des vecteurs. `vecteurs/empreintes.json` donne le sha256 de chaque fichier ; le test
du site et celui du moteur épinglent ces empreintes et échouent si leur copie en diffère.

Pourquoi : la copie existante `src/lib/api/__fixtures__/vecteurs_sse_v2.json` du site (sha256 44778a05…) et
`docs/prod/vecteurs_sse_v2.json` du moteur (7ffef08d…, origin/main 104ef0a1) ont **divergé** sans qu'aucun test ne le
voie (mesure du 15/10) : le moteur a passé V12 à V17 en `version: v2l` avec `aide: null`, le site les a gardés en `v2f`.
L'écart est sans effet (le site ignore ces clés), mais rien ne l'empêchait d'en avoir un.

Limite dite : aucune CI ne lit les deux dépôts. L'épinglage rend un changement visible des deux côtés (il faut modifier
l'empreinte dans les deux tests), il ne le rend pas impossible. Avant chaque PR qui touche un contrat, `--verifier` est
joué des deux côtés et les deux copies sont comparées par `cmp`.

### Témoins du générateur (15/10, copie jetable)

| Levier | Résultat attendu | Mesuré |
|---|---|---|
| aucun (`--verifier` sur la sortie) | exit 0 | exit 0 |
| `"3114"` remplacé par `"3115"` dans C1-crise.json | périmé, exit 1 | C1-crise.json périmé, exit 1 |
| le 15 remplacé par 17 dans l'artboard Cas-1 | périmé, exit 1 | 5 fichiers périmés, exit 1 |
| moteur lu à une autre référence (4f632b4f) | périmé, exit 1 | 5 fichiers périmés, exit 1 (référence inscrite dans `sources`) |
