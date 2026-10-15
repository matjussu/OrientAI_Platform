# C3 Signalements

Écrans 4.5 (fenêtre ou feuille Signaler) et 4.6 (« Merci, c'est transmis. »). Vecteurs :
`vecteurs/C3-signalements.json` (C3-01 à C3-05, repli C3-R1). Le lieu de stockage est la question Q9
(`../lot1/1A.md`).

## Aujourd'hui (M = moteur 104ef0a1)

Aucun endpoint ni stockage de signalement. `done` ne porte pas d'identifiant de tour ; le `request_id` du tour n'est
émis que dans une trame `error` (M src/api/v2.py:497, 515-520).

## Ajouts

1. `done.tour_id: string` : le `request_id` du tour (déjà généré pour le journal).
2. `POST /v2/signalements`, corps JSON :

```
{
  conversation_id: string            // celui de done
  tour_id:         string            // celui de done
  motif:           "fausse" | "hors_question" | "autre"
  detail:          string            // 0 à 1 000 caractères ; "" si rien
  question:        string            // la question de ce tour seulement (mention de l'écran 4.5)
  reponse:         string            // la réponse affichée de ce tour seulement
  version:         string            // done.version
}
```

Libellés des motifs (atelier 4.5, dans cet ordre) : `fausse` « Une information est fausse », `hors_question` « La réponse
ne répond pas à ma question », `autre` « Autre chose ».

Réponses : `201 {id}` à la création ; `200 {id}` (même `id`) si ce `tour_id` est déjà signalé, sans second
enregistrement ; `422` si un champ manque, si `motif` est hors liste ou `detail` dépasse 1 000 caractères. Question et
réponse sont plafonnées (proposé : 4 000 et 20 000 caractères) pour qu'un appel ne remplisse pas le stockage.

Rien d'autre n'est enregistré que ces champs et l'horodatage : ni adresse IP, ni en-têtes. La mention de l'écran 4.5
(« Nous envoyons cette question et cette réponse avec votre signalement, rien d'autre de votre conversation ») est une
promesse ; le test du moteur vérifie la liste exacte des clés écrites.

## Site

- Drapeau « Signaler une erreur » sous la réponse seulement si `done.tour_id` est présent (repli C3-R1 : pas de drapeau
  avec le moteur de prod).
- Le relais Hono du site transmet `POST /api/v1/signalements` au moteur, comme il le fait pour le flux.
- Envoi réussi : drapeau plein et « Merci, c'est transmis. » (4.6).
- Échec d'envoi : **aucun artboard**. Question Q11 (`../lot1/1A.md`).
