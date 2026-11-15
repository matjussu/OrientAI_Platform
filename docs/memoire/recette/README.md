# Recette de la mémoire de l'élève, captures (nuit du 15/11/2026)

Ordre 2026-11-14-1855, lots 2, 5 et 6. Captures prises par `verify/memoire.verif.mjs` (verify-kit v2, règle 8) sur un build de la branche
`feat/memoire-lot-4`, vraie base PostgreSQL, vraie session, moteur doublé par un serveur local (aucun appel payant). 67 contrôles verts.
Ce que Matteo regarde à 10h : ces images, dans l'ordre, puis le même parcours en vrai sur une préversion (variable posée).

| Image | Ce qu'elle montre |
|---|---|
| `*-1-mon-compte.png` | les deux lignes « Ce que Claire sait de vous » dans Mon compte, entre VOUS et la suite |
| `*-2-feuille.png` | la feuille : ce qui a changé, le profil, la classe du compte, Modifier, Retirer, + Ajouter, Tout oublier |
| `*-3-retire-toast.png` | après Retirer : le toast « Retiré » et son Annuler |
| `*-4-ajouter.png` | + Ajouter : la rubrique, le champ, « N'écrivez pas ici d'informations sur votre santé. » |
| `*-5-tout-oublier.png`, `*-6-eteindre.png` | les deux confirmations, textes validés (TEXTES-ELEVE-SITE 4) |
| `*-7-sous-la-reponse.png` | sous la réponse : deux propositions (Oui, Non), « Claire a mis à jour », « Claire a ajouté » |
| `*-8-oui-non.png` | après Oui (attendu l'envoi signé : « Un instant... », puis écrit) et Non |
| `*-9-ajoutee-par-claire.png` | Mes possibilités : « Ajoutée par Claire » sur la carte |
| `*-10-feuille-pire.png`, `*-11-sous-la-reponse-pire.png` | break-ui : valeurs de 120 caractères sans espace, 10 intérêts, 10 vœux, 3 propositions au plus long, à 320 px et 1024 px |
| `tel-12-question-de-reprise.png` | lot 2 : la question de reprise d'un appareil sans compte, une seule fois |

`*` : `ordi` (1440 px, puis 1024 pour break-ui) et `tel` (téléphone, puis 320 pour break-ui).

## Défauts trouvés par la vérification, corrigés

| Défaut | Témoin | Correctif |
|---|---|---|
| Sous la réponse, une proposition de 120 caractères sans espace débordait à 320 et 1024 px | break-ui rouge sur le build fautif (`DIV.sous-reponse`, `P`) | `overflowWrap: anywhere` sur la ligne (`SousLaReponse.tsx`) |
| Feuille au téléphone, 320 px : « Fermer » rétréci 2 px sous son texte par le titre | break-ui rouge (`BUTTON.co-l 46>44`) | le bouton ne rétrécit plus (`FeuilleMemoire.tsx`) |
| Lot 2 : la question de reprise apparaissait deux fois sur Mes possibilités (bloc et toast) | contrôle « une seule fois », rouge sur l'ancien build, vert après | pas de toast sur Mes possibilités, où le bloc la porte déjà (`possibilites-context.tsx`) |
| Un 200 sans vue (doublure, intermédiaire) aurait affiché un bloc vide dans Mon compte | lu dans `verify/clairiere/panneaux.etats.mjs:43` (la doublure répond `{ ok: true }` à toute route) | `lireMemoire` exige `allumee` booléen, sinon pas de bloc (`api.ts`) ; panneaux, break-ui, mobile-native, relecture-case verts |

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
