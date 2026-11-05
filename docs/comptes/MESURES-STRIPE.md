# Mesures Stripe, étude v2 section 5.5

Mode test, compte de Matteo, 05/11/2026, Chromium seulement, serveur local en HTTP. `stripe` 23.1.0, `@stripe/stripe-js` 10.2.1, `@stripe/react-stripe-js` 7.0.1. La CLI Stripe a été refusée par le classifieur : aucune livraison réelle de webhook.

| # | Point | Mesuré | État |
|---|---|---|---|
| 0 | Managed Payments | Actif par défaut sur le compte, refuse `ui_mode: elements` (`req_6xyMzm5t6jI8Ot`). Désactivé pour nos sessions. Question à Matteo dans QUESTIONS-MATTEO.md | Établi, choix à confirmer |
| 1 | Libellés | Textes de Stripe, en français. Couleurs et arrondi à nos valeurs par `appearance` | Établi |
| 1 | Police Atkinson dans le cadre | **Pas appliquée en local**, malgré `fonts` et l'en-tête CORS (servi, lu par curl). Cause non cherchée : le serveur local est en HTTP, le cadre en HTTPS | **Non établi, à refaire en HTTPS** |
| 2 | Hauteur du cadre, téléphone 390 px | Champs empilés : cadre de 367 px au mois, panneau de 240 à 807 px, tient dans 844 px | Établi |
| 2 | Hauteur, ordinateur 1280 x 860 | Date et code côte à côte comme l'atelier, cadre de 258 px, panneau de 640 px inchangé | Établi |
| 2 | Hauteur, 1366 x 650 et 375 x 667 | Panneau complet, la colonne défile (D14 A) | Établi |
| 2 | Hauteur avec une erreur de saisie | Cadre de 884 et 900 px mesurés avant le retrait de Link, non remesuré après | **Non établi** |
| 3 | 3D Secure, carte 4000 0000 0000 3220 | Fenêtre de Stripe de 844 px par-dessus la scène, gardée derrière, `pay` reste à `cours`. Après validation, la scène passe à « C'est bon, Léa. » | Établi |
| 4 | Case du parent et portefeuilles | Aucun bouton de portefeuille en local sans HTTPS ni domaine enregistré | **Non établi** |
| 5 | Politique de sécurité | Les parcours carte et 3D Secure passent avec la liste de `next.config.ts`. Une image `data:` est refusée par un `img-src 'self'` qui n'est pas le nôtre : cadre tiers, sans effet visible | Établi pour la carte |
| 6 | Mentions visibles | Au mois, Stripe ajoute : « En vous abonnant, vous autorisez [nom] à vous débiter conformément aux conditions jusqu'à votre résiliation » (`terms` en `auto`). Le nom vient du compte Stripe | Établi, à l'avis juridique |
| 6 | Marque Stripe | Pastille « stripe » en bas à droite : outil de développement du mode test, supposé absent en réel | **Supposé** |
| 7 | Apple Pay, Google Pay | Stripe l'écrit en console : HTTPS et domaine enregistré exigés. iPhone et Android à Matteo | **Non établi** |
| 8 | Entrée dans le cadre | Non joué | **Non établi** |
| 9 | Webhooks | Pas de CLI : charges signées localement, à écrire avec L5 | **Non établi** |
| 10 | Reçus | Non joué | **Non établi** |

Refus joués : 4000 0000 0000 0002 « Votre carte a été refusée. », 4000 0000 0000 9995 « Votre carte ne dispose pas de fonds suffisants. Veuillez en utiliser une autre. », affichés dans notre `.pa-msg`, le bouton redevient actif. Succès : 4242 4242 4242 4242 mène au sceau. Ces trois passages ont été joués avant le retrait de Link et la réduction des champs ; seul le 3D Secure a été rejoué après.

Réglages trouvés en route, tous dans `src/lib/comptes/stripe.ts` et `StripeCadre.tsx` : `allowed_payment_method_types: ["card"]` (le paramètre `payment_method_types` n'existe plus dans ce SDK, relevé par `tsc`), `wallet_options.link.display: "never"` (Link ajoutait 400 px de formulaire).
