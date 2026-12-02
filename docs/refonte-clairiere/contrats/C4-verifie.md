# C4 Vérifié

Écrans 6.1 (fiches lues, pages officielles) et 6.2 (recherche sans résultat en tête). Vecteurs :
`vecteurs/C4-verifie.json` (C4-01, C4-02, repli C4-R1).

## Aujourd'hui (M = moteur 104ef0a1, en prod)

`done.verification = {etapes, chiffres_verifies, fiches, pages_procedure, ouvrir}` : des comptes seulement
(M src/api/forme.py:161-172). Les arguments des appels d'outils ne sont pas recopiés (:166).

## Ajouts dans `done.verification`

```
fiches_lues: { id, etablissement, formation, commune, session }[]
pages:       { provenance, titre, lien: string | null }[]
recherches_vides: { outil, filtres, libelle, note }[]
```

- `fiches_lues` : les fiches comptées par `fiches` (porteuses d'un chiffre adossé, plus les fiches désignées), une par id,
  même compte que `fiches`. `etablissement` en titre, `formation · commune · session` en sous-titre (atelier 6.1).
  `session` est le libellé de la plateforme et de l'année de la donnée (« Parcoursup 2025 »).
- `pages` : les pages de `sources_procedures`, dans leur ordre, même compte que `pages_procedure`. `provenance` =
  l'organisme, `titre` = le titre de la page ; `lien: null` pour une page sans adresse publique (« Clairière, Repères
  et renvois » dans l'atelier 6.2, ligne non cliquable).
- `recherches_vides` : chaque appel de recherche (`chercher_formations`, `chercher_masters`, `trouver_formation`) qui a
  rendu 0, avec `filtres` = ses arguments validés, et deux phrases composées par le moteur :
  - `libelle`, groupe nominal des filtres : type, filière en minuscules, « en apprentissage », « à moins de N km de
    Commune » (vecteur C4-02 : « BUT informatique en apprentissage, à moins de 30 km de Roubaix ») ;
  - `note` : « Aucune formation dans nos données, qui ne recensent l'apprentissage qu'en partie. » quand le filtre
    apprentissage est posé (atelier 6.2) ; sans lui, « Aucune formation dans nos données. » (Matteo 12697, Q12).

  Espace insécable entre un nombre et son unité dans ces deux phrases (« 30 km »), là où l'artboard 6.2 a une espace
  simple : règle de l'ordre et README de l'atelier (« à l'implémentation »). Le générateur des vecteurs la pose.

  Une combinaison de filtres que la règle ne sait pas dire donne `libelle: null` ; le site montre alors la phrase de
  l'étape (`etapes[n].texte`) du même appel. Les combinaisons couvertes sont fixées par des vecteurs ajoutés avec le code.

## Site

- Badge : « Vérifié sur N fiche(s) » / « Vérifié dans N source(s) officielle(s) » (comptes existants, inchangés).
- Panneau : résumé « N chiffres de cette réponse retrouvés dans les données officielles. », puis, dans cet ordre et
  seulement si non vides : CHERCHÉ SANS RÉSULTAT, FORMATIONS CONSULTÉES (FORMATION CONSULTÉE au singulier ; « FICHES LUES »
  et « FICHE LUE » jusqu'au 02/12, renommées sur décision de Matteo 16308, les maquettes et le vecteur gardant l'ancien
  texte, renommage déclaré dans reponse.test.ts), PAGES OFFICIELLES (PAGE
  OFFICIELLE au singulier), INFORMATIONS DE CLAIRIÈRE. Nos pages (provenance « Clairière ») ne sont pas des pages
  officielles (décision de Matteo 12886, 16/10) : elles vont dans la dernière section et ne comptent pas dans le badge.
  La trame ne change pas (le moteur émet déjà `provenance`) ; `pages_procedure` garde son sens, il est lu par le site
  en prod (fb1ca08, `VerifieLigne.tsx`). Vecteur C4-02 réaligné le 16/10.
- Une fiche ouvre la fiche formation (`?fiche=<id>`, lot 2 ; au lot 1, le lien vise l'adresse, la feuille arrive au lot 2).
- Repli (C4-R1) : sans les listes, le panneau ne montre que le résumé.
