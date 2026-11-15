# Recette de la mémoire de l'élève, captures (nuit du 15/11/2026)

Ordre 2026-11-14-1855, lots 2, 5 et 6. Captures prises par `verify/memoire.verif.mjs` (verify-kit v2, règle 8) sur un build de la branche
`feat/memoire-lot-4`, vraie base PostgreSQL, vraie session, moteur doublé par un serveur local (aucun appel payant). 67 contrôles verts.
Régénérées le 15/11 à midi sur `feat/memoire-lot-5b` pour la feuille en version A « une liste à lire » (ordre 2026-11-15-1137, choix de
Matteo sur les planches de `docs/memoire/planches-feuille/`) : 85 contrôles verts.
Ce que Matteo regarde à 10h : ces images, dans l'ordre, puis le même parcours en vrai sur une préversion (variable posée).

| Image | Ce qu'elle montre |
|---|---|
| `*-1-mon-compte.png` | les deux lignes « Ce que Claire sait de vous » dans Mon compte, entre VOUS et la suite |
| `*-2-feuille.png` | la feuille, version A : la classe du compte, une ligne par élément sans lien (le crayon), Ajouter à côté de sa rubrique, une rubrique vide, les changements repliés en bas |
| `*-2b-ligne-ouverte.png` | une ligne touchée : le champ, l'avertissement santé, Enregistrer, Retirer, Annuler |
| `*-3-retire-toast.png` | après Retirer (second geste) : le toast « Retiré » et son Annuler |
| `*-4-ajouter.png` | Ajouter dans « Ce que vous voulez éviter » : le champ dans sa rubrique, « N'écrivez pas ici d'informations sur votre santé. » |
| `*-5-tout-oublier.png`, `*-6-eteindre.png` | les deux confirmations, textes validés (TEXTES-ELEVE-SITE 4) |
| `*-7-sous-la-reponse.png` | sous la réponse : deux propositions (Oui, Non), « Claire a mis à jour », « Claire a ajouté » |
| `*-8-oui-non.png` | après Oui (attendu l'envoi signé : « Un instant... », puis écrit) et Non |
| `*-9-ajoutee-par-claire.png` | Mes possibilités : « Ajoutée par Claire » sur la carte |
| `*-10-feuille-pire.png`, `*-10b-ligne-ouverte-pire.png`, `*-11-sous-la-reponse-pire.png` | break-ui : valeurs de 120 caractères sans espace, 20 intérêts (lecture interceptée : le serveur en plafonne 10), une rubrique vide, une ligne ouverte au pire, 10 vœux, 3 propositions au plus long, à 320 px et 1024 px |
| `tel-12-question-de-reprise.png` | lot 2 : la question de reprise d'un appareil sans compte, une seule fois |

`*` : `ordi` (1440 px, puis 1024 pour break-ui) et `tel` (téléphone, puis 320 pour break-ui).

## Défauts trouvés par la vérification, corrigés

| Défaut | Témoin | Correctif |
|---|---|---|
| Sous la réponse, une proposition de 120 caractères sans espace débordait à 320 et 1024 px | break-ui rouge sur le build fautif (`DIV.sous-reponse`, `P`) | `overflowWrap: anywhere` sur la ligne (`SousLaReponse.tsx`) |
| Feuille au téléphone, 320 px : « Fermer » rétréci 2 px sous son texte par le titre | break-ui rouge (`BUTTON.co-l 46>44`) | le bouton ne rétrécit plus (`FeuilleMemoire.tsx`) |
| Lot 2 : la question de reprise apparaissait deux fois sur Mes possibilités (bloc et toast) | contrôle « une seule fois », rouge sur l'ancien build, vert après | pas de toast sur Mes possibilités, où le bloc la porte déjà (`possibilites-context.tsx`) |
| Un 200 sans vue (doublure, intermédiaire) aurait affiché un bloc vide dans Mon compte | lu dans `verify/clairiere/panneaux.etats.mjs:43` (la doublure répond `{ ok: true }` à toute route) | `lireMemoire` exige `allumee` booléen, sinon pas de bloc (`api.ts`) ; panneaux, break-ui, mobile-native, relecture-case verts |

## Version A de la feuille (15/11, midi)

| Défaut ou piège | Témoin | Suite |
|---|---|---|
| Le contrôle de débordement lisait `scrollWidth` sur un champ : c'est la largeur du texte saisi, pas de la boîte (565>232 sur un champ qui tenait) | lu sur `tel-10b`, champ dans sa boîte | pour un champ, sa boîte contre celle de son parent ; témoin positif dans le même run : le champ forcé à 2000 px est vu (3 éléments) |
| Sortir du champ enregistrait (ancienne feuille) : avec Retirer dans la ligne ouverte, un appui sur Retirer aurait d'abord écrit | `memoire-ecran.test.tsx`, « sortir du champ n'enregistre rien », rouge sur la feuille d'avant | Enregistrer ou Entrée seulement |

Oracle de la version A :

```json
{
  "captures": ["tel-2-feuille.png", "tel-2b-ligne-ouverte.png", "ordi-2-feuille.png", "ordi-4-ajouter.png", "tel-10b-ligne-ouverte-pire.png"],
  "reference": "docs/memoire/planches-feuille/ (version A retenue), ordre 2026-11-15-1137",
  "score": 0.9,
  "verdict": "pass",
  "differences": [
    { "zone": "tel-10b, 320 px", "attendu": "Enregistrer, Retirer, Annuler sur une ligne", "constate": "Annuler passe à la ligne suivante (les gestes se replient, rien ne déborde)", "gravite": "mineur" },
    { "zone": "*-2-feuille, bas", "attendu": "la feuille entière", "constate": "capture d'élément coupée à la hauteur de la fenêtre (la feuille défile en elle-même) ; la feuille entière est dans les baselines `verify/__baselines__/memoire-feuille-*.png`", "gravite": "mineur" },
    { "zone": "texte d'introduction", "attendu": "« Touchez une ligne » (planche)", "constate": "« Cliquez sur une ligne » à l'ordinateur, « Touchez » au téléphone : écart volontaire, à valider avec le texte « Classe et voie »", "gravite": "mineur" }
  ]
}
```

## Textes au ton d'entreprise (15/11, 14h)

Ordre 2026-11-15-1330 (réécriture de Jarvis validée par Matteo, 15470), branche `feat/memoire-lot-5c` : toutes les captures régénérées,
`verify/memoire.verif.mjs` vert (contrôles de texte réécrits, dont « aucun texte au ton de conversation sous la réponse » et « aucune
phrase santé sous les champs »). Second passage le même jour après les arbitrages de Jarvis (« Effacer la mémoire »,
« Aucune information. », lignes « remplacé par », redite tue) : 95 contrôles verts.

```json
{
  "captures": ["tel-1-mon-compte.png", "tel-2-feuille.png", "tel-5-tout-oublier.png", "tel-6-eteindre.png", "tel-7-sous-la-reponse.png", "tel-8-oui-non.png"],
  "reference": "textes validés de l'ordre 2026-11-15-1330, docs/memoire/reference/TEXTES-ELEVE-SITE.md sections 1 à 5",
  "score": 0.9,
  "verdict": "pass",
  "differences": [
    { "zone": "tel-8, sous la réponse", "attendu": "une ligne par fait", "constate": "redite vue au premier passage (« Profil mis à jour. Voir » puis « Votre profil a été mis à jour. Voir ») ; corrigée le 15/11 à 14h (Jarvis) : la seconde se tait après un Confirmer réussi, vérifié sur la capture régénérée", "gravite": "mineur" },
    { "zone": "tel-1, titre du bloc", "attendu": "ton d'entreprise", "constate": "« CE QUE CLAIRE SAIT DE VOUS » gardé : hors de la réécriture validée", "gravite": "mineur" }
  ]
}
```

## Oracle vision (lecture des captures, verify-kit étape 4)

```json
{
  "captures": ["ordi-1-mon-compte.png", "ordi-2-feuille.png", "ordi-8-oui-non.png", "ordi-9-ajoutee-par-claire.png", "tel-6-eteindre.png", "tel-10-feuille-pire.png", "tel-11-sous-la-reponse-pire.png", "tel-12-question-de-reprise.png"],
  "reference": "PLAN-SITE v4, section 5 (maquette de la feuille) et 7.1 ; TEXTES-ELEVE-SITE 1 à 5 ; style des lignes de Mon compte",
  "score": 0.9,
  "verdict": "pass",
  "differences": [
    { "zone": "tel-11, bas de l'image", "attendu": "les trois propositions, puis « Claire a mis à jour... Voir » et « Claire a ajouté... »", "constate": "la barre de question fixe recouvre la fin de la capture d'élément (élément plus haut que la fenêtre) ; dans la page, ces lignes défilent sous la barre comme le reste du fil", "gravite": "mineur" },
    { "zone": "ordi-9, colonne « Suites possibles »", "attendu": "texte entier", "constate": "« admissic » coupé dans la case pointillée : composant de la frise, que ces lots ne touchent pas ; non vérifié sur main (supposé antérieur), au backlog", "gravite": "mineur" },
    { "zone": "ordi-1", "attendu": "« 6 choses retenues, 2 changements récents » et « Voir et corriger » au style des lignes voisines", "constate": "conforme", "gravite": "mineur" }
  ]
}
```

## Régression visuelle du dépôt (baselines commitées)

Suite entière du verify-kit sur ce build : 65 verts, 86 rouges. Les 86 rouges sont **les mêmes, test pour test**, sur un build de `main`
3e24542 joué le même soir (conformite 71, survol-icones 6, attente-phrases 6, fiche-micro-retours 2, visual 1) : baselines déjà périmées
avant ces lots, et non repeintes ici. Les specs qui couvrent Mon compte et Ma liste (panneaux 16, break-ui 15, mobile-native 4,
relecture-case 6) sont vertes.

Commande : `flock -o /tmp/clairiere-lourd.lock sh -c 'CLAIRIERE_COMPTES=on ./node_modules/.bin/next build && CAPTURES=docs/memoire/recette node verify/memoire.verif.mjs'`.

## Mémoire éteinte, préparation de la mise en prod (15/11, 15h)

Ordre 2026-11-14-1855 (déblocage de Jarvis, Matteo 15477) : ce que l'élève voit en prod après la fusion de #186, `CLAIRIERE_MEMOIRE` et
`CLAIRIERE_MEMOIRE_SECRET` absentes (relevé des noms de Vercel Production le 15/11), migration 0014 jouée (`docs/memoire/reference/prod/`).
`verify/memoire-eteinte.verif.mjs`, sur un build sans la variable, vraie base avec la 0014, moteur doublé.

| Défaut trouvé | Témoin | Correctif |
|---|---|---|
| Sous la réponse, aucune garde du site : un `done.memoire` du moteur faisait paraître Confirmer et Ignorer, et Confirmer finissait sur « Modification impossible » (404). L'absence tenait au seul moteur (CONTRAT M-F1) | `memoire-tour.test.tsx`, « `memoire_allumee` null : rien sous la réponse », rouge sur ed8f337 ; contre-épreuve (éteinte par l'élève : boutons) verte sur les deux ; vérif, témoin `/moi` intercepté | `SousLaReponse` ne rend rien si `/moi` dit `memoire_allumee: null` |
| « Télécharger mes données » portait `memoire: { allumee: true, ... }`, `ma_liste: null`, `reprises: []` pour chaque compte : `allumee` vient du DEFAULT de la 0014, pas d'un choix de l'élève | `memoire.test.ts`, deux tests « export » du bloc fermé, rouges sur ed8f337 | fermée : rien de vide ni d'interrupteur ; ce qui est gardé sort toujours |
