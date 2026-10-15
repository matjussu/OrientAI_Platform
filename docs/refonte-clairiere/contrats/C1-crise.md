# C1 Crise structurée

Écrans 3.1 (crise) et 3.5 (hors sujet). Vecteurs : `vecteurs/C1-crise.json` (C1-01 à C1-03, repli C1-R1).

## Aujourd'hui (M = moteur 104ef0a1)

- Le filtre rend `label = urgent` ; le pipeline court-circuite avec URGENT_RESPONSE (M src/rag/scope_classifier.py:216,
  src/v2/pipeline.py:609), texte Markdown, 3114 en tête.
- `done.court_circuit = true` pour la crise **et** pour le hors sujet, la salutation et l'identité (M routeur.py:285-332) :
  le site ne peut pas les distinguer.

## Ajout

`done.crise`, présent **seulement** quand le routage du tour est `urgent`, absent sinon (jamais `null`) :

```
crise: {
  intro:   string   // Markdown, = premier paragraphe d'URGENT_RESPONSE (le générateur le vérifie)
  titre:   string   // « Numéros d'écoute gratuits et anonymes »
  numeros: { libelle: string, numero: string, detail: string, tel: string }[]   // 6, dans l'ordre de l'atelier, le 15 en tête
  fin:     string   // paragraphe « Tu peux aussi en parler… »
  mention: string   // « Je suis un outil d'orientation… »
}
```

- `numero` est la forme affichée (« 09 72 39 40 50 ») ; `tel` est le lien complet (`tel:0972394050`).
- Les chaînes sont une constante du moteur, égale à celle du vecteur C1-01 (test : `done.crise == vecteur.trame.done.crise`).
- Le `token` reste URGENT_RESPONSE à l'octet.

## Site

| Cas | Titre de la conversation | Rendu |
|---|---|---|
| `crise` présent (C1-01) | « Conversation » (titre neutre, la question n'est pas résumée) | intro, encart `.aide .appels.deux` aux 6 numéros, fin, mention ; pas de badge ; le `token` n'est pas affiché |
| court-circuit sans `crise`, avec `tour_id` (moteur M1 ; C1-02, C1-03) | résumé habituel de la question | réponse simple, sans badge |
| repli : ni `crise` ni `tour_id` (moteur de prod ; C1-R1) | « Conversation » pour **tout** court-circuit | `token` en Markdown, sans badge |

Le discriminant est `tour_id`, que le moteur M1 pose sur chaque `done` (C3) : avec lui, l'absence de `crise` veut
dire « pas de crise ». Le repli met un titre neutre sur le hors sujet aussi, tant que C1 n'est pas en prod : sans le champ, une crise et un hors
sujet ne se distinguent pas, et résumer une question de crise en titre est le défaut le plus grave des deux.

## Ce qui n'est pas couvert

- Le registre « vous » : URGENT_RESPONSE n'existe qu'en « tu » (M scope_classifier.py:216) ; l'atelier aussi.
