# Sous-lot 3c de la refonte Clairière : Rendez-vous, version équipe

Ordre 2026-10-15-1845 (Jarvis), sous-lot 3c. Branche `feat/clairiere-lot3c`, PR vers `refonte/clairiere`. Moteur non touché.
La version CIO (8.1 à 8.3) est hors refonte (Matteo 12674).

## Ce que le sous-lot pose

- Page `/rendez-vous` (écrans 8.4 ordinateur, téléphone haut et bas ; 8.5 ordinateur et téléphone) : avec qui (Ella ou
  Matteo), quand (semaine de 7 jours ouvrés, « Voir le mois » avec la grille de 8.1 bis reprise telle quelle), ce que
  Claire transmet (résumé de la conversation choisie, modifiable, « Ne rien transmettre »), récapitulatif et e-mail,
  confirmation (agenda .ics, déplacer ou annuler, résumé transmis modifiable ou retiré). Revenir avec un rendez-vous à
  venir montre la confirmation.
- Créneaux : `ServiceCreneaux` (`src/lib/clairiere/creneaux.ts`), implémentation FICTIVE. Outil réel choisi par Matteo :
  Google Agenda avec un compte dédié (12752) ; options comparées et liste de ce qu'il faut créer :
  `~/projets/_orientai-ref/clairiere-lot3-3c/`.
- Résumé : `use-summarize.ts` et `/api/v1/summarize` (repris) ; un seul état pour les deux mises en page, donc UN appel
  (mesuré par rendez-vous.verif.mjs). Le résumé ne part pas chez l'outil d'agenda.
- Rendez-vous enregistré (`clairiere_rendez_vous_v1`) au format lu par l'accueil 1.6 ; champs facultatifs ajoutés au
  type (annoncés). `.ics` : `src/lib/clairiere/ics.ts`, sans le domaine .gouv.fr de fb1ca08.
- Textes extraits de l'atelier (`scripts/refonte-clairiere/donnees-rendez-vous.mjs`), phrases composées testées contre
  eux (`rendez-vous.test.ts`, 6 tests, levier `CLAIRIERE_SABOTAGE=rdv` : 2 rouges).
- Retirés : `booking-client.tsx` et son test, `src/components/booking` (5 étapes, conseillers, `aide@orientai.gouv.fr`),
  `src/lib/booking/seeds.ts`.
- Réglages : toast « Historique effacé. » avec Annuler pendant 8 s (Matteo 12752).
- Contraste (règle de Matteo 12731, point 4 de l'audit) : placeholder du champ e-mail sur le récapitulatif vert à
  0,64 d'opacité. Mesure sur la référence 8.4 ordinateur : fond réel uniforme #2F4B39 sous le champ ; 0,6 = 4,23:1,
  0,64 = 4,56:1. clairiere.css 1a4cff9d recopié de la sauvegarde ; témoin d'empreintes : sur les 29 références des trois
  manifestes, seule 8.4 ordinateur change (refusée sans acceptation, puis acceptée) ; axe sur cette référence : 0.

## Mesures (15/10, serveur de prod local, verify-kit v2)

| Étape | Résultat |
|---|---|
| Gate statique | 4 sur 4 ; vitest 312 (316 au 3b, moins les 10 des fichiers retirés, plus 6) |
| Lint a11y strict de la CI ; e2e | 0 erreur ; 13 sur 13 (le titre attendu de /rendez-vous devient « Rendez-vous ») |
| Conformité au compte strict, 29 écrans (lots 0, 1, 3) | 2 passages, 29 sur 29 ; identité de l'atelier 29 sur 29 |
| Leviers, 5 écrans de Rendez-vous | luminosité, 1 px, gardien décalage, gardien taille, couleur du texte : 5 rouges chacun |
| Comportement (`rendez-vous.verif.mjs`) | tout vert : un seul résumé, présélection, jour complet, personne, vue du mois, conversation choisie, Modifier, Ne rien transmettre, e-mail vérifié, 8.5, .ics de 20 min, Retirer le résumé, Déplacer sans perdre le rendez-vous, Annuler le rendez-vous, accueil 1.6, résumé en échec, axe 0 (deux pages), console 0, téléphone |
| Réglages, Échéances, coquille, accueil (`*.verif.mjs`) | tout vert (dont le toast d'historique : Annuler remet les 3 questions ; sans Annuler, effacé à 8 s) |

Écart accepté : tramage du conteneur défilant (5 écrans, accord Jarvis 15/10 18h48). Aucun décalage ni zone masquée.
Planches : `planche-<écran>.png`, toutes à 0 pixel. États sans écran, pour Matteo : `etat-nouveau-*.png` dans
`~/projets/_orientai-ref/clairiere-lot3-3c/`.
