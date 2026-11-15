# B405 : le corpus dit le calendrier Parcoursup 2027 « pas encore publié » (brouillon, Claudette 2, 14/11)

Rien n'est changé dans le corpus. À faire valider par Matteo avant toute nouvelle empreinte du corpus (lot M4, avec la
fiche « Comment je fonctionne », B404).

## Le défaut, mesuré

`data/procedures/copies/clairiere-reperes.txt`, section `clairiere-reperes-01` (revérification prévue le 15/01/2027) :
« Le calendrier officiel de la session 2027 de Parcoursup n'est pas encore publié. » C'est faux depuis sa publication.
Le dépôt moteur a le PDF officiel (`docs/couverture/l0/sources/calendrier-parcoursup-2027.pdf`, sha 9f7b7878ae35,
parcoursup.gouv.fr, téléchargé le 27/10, RAPPORT-L0 section B186), et le site en garde l'extraction
(`docs/comptes/sources/calendrier-parcoursup-2027.txt`, `pdftotext -raw`, relue le 05/11, source des rappels par e-mail).
Claire dit donc « pas publié » quand le site envoie des rappels aux dates officielles.

## Option 1 (recommandée) : une source officielle, pas un document Clairière

Nouvelle source `parcoursup-calendrier-2027` : organisme Parcoursup (ministère de l'Enseignement supérieur), copie =
l'extraction du PDF (la même que celle du site, à l'octet), sections découpées par étape, texte du calendrier tel quel.
La section `clairiere-reperes-01` est retirée. Avantage : chaque date est adossée à la source officielle ; Claire la cite
comme telle, et le vérificateur la lit comme une valeur d'outil. Il n'y a rien à valider mot à mot, puisque le texte est
celui du ministère : seulement le découpage. **Manque : l'URL exacte du PDF** (le rapport dit « parcoursup.gouv.fr »).

## Option 2 : réécrire la section Clairière (texte à valider mot pour mot)

« Calendrier de Parcoursup 2027
Le calendrier officiel de la session 2027 est publié sur parcoursup.gouv.fr. La carte des formations 2027 ouvre le jeudi
17 décembre 2026. On s'inscrit et on formule ses vœux du lundi 18 janvier au jeudi 11 mars 2027 ; le dernier jour pour
compléter son dossier et confirmer ses vœux est le jeudi 1er avril 2027. La phase d'admission principale va du mardi 1er
juin au samedi 10 juillet 2027 ; entre le vendredi 4 juin et le lundi 7 juin 2027 inclus, il faut classer ses vœux en
attente. La phase complémentaire va du jeudi 10 juin au jeudi 9 septembre 2027. Pour les formations en apprentissage, on
peut encore formuler des vœux après le 1er avril 2027. Vérifie toujours ces dates sur parcoursup.gouv.fr. »

Chaque date ci-dessus est recopiée de l'extraction (lignes « JEUDI 17 DÉCEMBRE 2026 », « DU LUNDI 18 JANVIER AU JEUDI 11
MARS 2027 », « JEUDI 1er AVRIL 2027 », « MARDI 1er JUIN 2027 », « Entre le vendredi 4 juin et le lundi 7 juin 2027
inclus », « JEUDI 10 JUIN 2027 », « SAMEDI 10 JUILLET 2027 », « JEUDI 9 SEPTEMBRE 2027 », « après le 1er avril 2027 »).
Un test les confrontera à l'extraction, comme `rappels.test.ts` côté site.

## Coût

Embeddings des sections touchées : Option 1, vers 5 sections ; Option 2, 1 section. Quelques centimes au plus avec
`mistral-embed` (à demander à Jarvis avant d'appeler).
