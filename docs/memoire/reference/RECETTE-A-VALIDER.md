# À montrer à Matteo à la recette (Jarvis, tenu au fil du chantier)

Matteo tranche sur le rendu, en local. Chaque point : où il est, ce qui est à décider, la reco.

1. Textes vus par l'élève côté site : `TEXTES-ELEVE-SITE.md` (Claudette 1), sur les écrans réels (feuille, ligne sous la réponse, boutons Oui/Non, confirmations, Ma liste, bandeau QS-1, e-mail).
2. Table des libellés de valeurs (CONTRAT 8.6, `LIBELLES` dans `src/api/memoire.py`, clé `libelles` du fichier de vecteurs), affichée dans « X devient Y » et Mon compte. Point à trancher : `bac+5` = « 5e année après le bac » (reco Claudette 2 : la valeur vient aussi de ce que l'élève dit, une 5e année d'école n'est pas un Master 2 ; bac+1 couvre L1 et BTS 1) ou les noms de classe (« Master 2 ») ; dans ce cas une règle (nom de classe seulement quand la valeur vient du compte), pas une seconde table.
3. Phrase de confirmation de « Tout oublier » et « Éteindre » (CONTRAT v1.4, 3.1 bis ; la conversation en cours peut encore s'en servir ; classe, voie et Ma liste non touchées).
4. Fiche « Comment je fonctionne » de Claire (B404, lot M4) : **validée v2 par Matteo (15414, 14/11 21h04)**, sans la phrase sur l'entraînement chez Mistral (réglage console non vérifié).
5. Textes légaux (lot 8) : après l'avis de l'avocat.
6. Go de dépense de la mesure de fin (~1,8 + 4,9 USD, plafond 7) : **scénario réel accordé (15421, 22h57), mesure de fin (4,9 USD) encore à demander**.
7. Décision santé des valeurs retenues : **tranchée A par Matteo (15410)**, contrat v1.6.
8. Découpage de la source officielle parcoursup-calendrier-2027 (B405) : à montrer avec la fiche B404.
9. Scénario de fin (SCENARIO-MATTEO.md) : **validé par Matteo (15416, 14/11 21h06)**. Le jeu réel (vers 1,8 USD) attend encore son go de dépense (point 6).
10. Deux textes du moteur après le scénario réel (14/11 23h, 0,25 USD) : **tranchés A par Matteo (15426, 15/11 01h20)**. Résumé : « l'utilisateur » ou le prénom (si le moteur le reçoit déjà), jamais il ou elle, et un résumé dont une phrase commence par Il ou Elle retombe sur la ligne simple. Échéance : « Si ta réponse donne déjà cette date, ne la répète pas. » ajoutée au texte validé en 15410.

## Recette du 15/11 (Matteo 15467)
- R4 (libellé bac+5) : **A, « 5e année après le bac »** (déjà dans `LIBELLES`, src/api/memoire.py:62, aucun changement).
- R5 (découpage psup-calendrier-2027, 3 sections) : **ok**.
- Textes du site (R1 à R3) : refusés sur le ton (« comme si tu me parlais », « pas assez pro ») ; confirmation de Tout oublier trop détaillée ; phrase santé sous les champs à supprimer. Réécriture proposée par Jarvis (Telegram 15469) en ton d'entreprise, santé déplacée en une ligne de l'introduction (seule protection : rien ne filtre ce que l'élève tape). En attente de sa validation.
