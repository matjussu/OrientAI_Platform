# C2 Numéros de l'encart d'aide

Écrans 3.2 (fort, en tête), 3.3 (léger, à la fin), 3.4 (phrase douce). Vecteurs : `vecteurs/C2-aide.json` (C2-01 à
C2-04, repli C2-R1).

## Aujourd'hui (M = moteur 104ef0a1, en prod)

`done.aide` existe déjà (v2l, M src/api/v2.py:518-520) : `null`, ou
`{niveau: "fort"|"leger", type: "complet"|"doux", position: "tete"|"fin", texte}` (M src/v2/routeur.py:365-370).
`texte` est AIDE (Markdown, numéros dans le texte) ou AIDE_DOUX ; ce même texte est **déjà inséré dans le `token`**, en
tête pour un fort complet, à la fin avant « Sources : » sinon (M routeur.py:353-363).

## Ajout

Pour `type = complet` seulement, quatre clés de plus dans `done.aide` :

```
titre:   string   // « Besoin d'en parler ? »
intro:   string   // « Des personnes formées écoutent, gratuitement. »
numeros: { libelle, numero, detail, tel }[]   // 2 : SOS Amitié puis 3114, dans l'ordre de l'atelier
autour:  string   // « Autour de soi : le Psy-EN… »
```

Pour `type = doux`, rien de plus (vecteur C2-03 : ces clés sont absentes). `niveau`, `type`, `position`, `texte`
inchangés.

## Site

Le site retire `aide.texte` du `token` pour afficher le corps seul, puis place l'encart selon `position` :

- `tete` : le `token` commence par `texte + "\n\n"` ; encart avant la réponse (3.2) ;
- `fin` : `texte` est juste avant `"\n\nSources :\n"`, ou en fin de `token` ; encart après les sources (3.3), ou phrase
  `.doux` avant les sources pour `type = doux` (3.4).

Si `texte` n'est pas trouvé là où `position` le dit, le `token` est affiché tel quel, sans encart séparé (aucune perte
de texte) ; un test le fixe.

Repli (C2-R1, moteur de prod) : `type = complet` sans `numeros` -> l'encart `.aide` contient `texte` rendu en Markdown, à
la place prévue.
