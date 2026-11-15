# Ajout au BACKLOG du site (à reporter dans `docs/refonte-clairiere/BACKLOG.md` par la PR du lot 1)

Écrit ici parce que la conception n'ouvre aucune PR (ordre 2026-11-14-1650). Le BACKLOG du dépôt n'a pas de numéros : des sections
par ordre, des tableaux « Item | Lot | Mesure qui l'ouvre » (`git show origin/main:docs/refonte-clairiere/BACKLOG.md`, lu le 14/11).
Même forme ci-dessous, à placer en tête.

## Mémoire de l'élève et Ma liste (ordre 2026-11-14-1650)

Conception du 14/11 : `_orientai-ref/memoire-eleve-2026-11-14/` (`PLAN-SITE.md`, `RELANCES.md`, `RELECTURE-CONTRAT-C1.md`,
`QUESTIONS-SITE.md`, `LEGAL-SITE.md`), contrat avec le moteur `CONTRAT.md` v1.2 (Claudette 2), relu dans `RELECTURE-CONTRAT-C1-v1.2.md`. Mis à jour le 14/11 au soir (ordre 2026-11-14-1830) : lots renumérotés selon `PLAN-SITE.md` v3. Aucune ligne de code avant la validation de
Matteo.

| Item | Lot | Mesure qui l'ouvre |
|---|---|---|
| **« Télécharger mes données » ouvre le portail Stripe au lieu de l'export** | lot 1 | `CompteOrdi.gen.tsx:533` et `CompteTel.gen.tsx:514` : `onClick={v.portail}` ; `v.telecharger` défini (`MachineCompte.tsx:189`) et appelé par aucun écran généré. La politique promet le téléchargement depuis Mon compte (section 8) |
| **La liste d'un élève connecté se perd à la déconnexion** | lot 2 | `effacement.ts:65-69` : « seront effacés de cet appareil. Vous ne pourrez pas les retrouver » ; la liste ne vit que dans `orientai_possibilites_v1` (`possibilites.ts:1-3`) |
| **La marque santé ne vaut que si la relecture est configurée** | lot 3 | `ecarterConversation` sort sans écrire sans `CLAIRIERE_RELECTURE_SECRET` (`copies.ts:120-125`, l.139-141). Sans gravité pour les copies (rien n'a pu s'écrire sans le secret), mais toute autre garantie qui lirait `conversations_ecartees` hériterait de la condition. La mémoire a sa table à elle (0014) |
| **`profils.modifie_le` ne date pas la classe** | 0014 | il bouge aux notifications et à la désinscription (`profil.ts:137`, `rappels.ts:56`). Colonne `classe_le` |
| **Une classe de juin reste la classe de novembre** | hors lot, à décider | `profils.classe` ne change que si l'élève la change ; une Terminale de juin recevrait en janvier les rappels Parcoursup de la Terminale (`rappels-dates.ts:23-24`). Proposé : demander la classe à la rentrée |
| Migration 0014 (mémoire, liste, reprises, marque santé, interrupteur, `classe_le`, `tours.memoire`, `tours.avis_sur`) | lot 0 | `PLAN-SITE.md` section 2. Jouée sur la phrase de Matteo, avant le code, outil `base-prod.mjs` |
| Textes à publier avant `CLAIRIERE_MEMOIRE=on` | lot 8 | `LEGAL-SITE.md` : politique (sections 2 à 10), conditions (section 3), phrase de déconnexion, fiche « Comment je fonctionne » du moteur |
| Le commentaire « le serveur ne cherche ni ne lit dedans » deviendra faux | lot 4 | `conversations.ts:2` ; les résumés lisent les conversations gardées (`PLAN-SITE.md` section 8). À réécrire avec le code, pas après |
| **`done` est rangé tel quel dans le navigateur** | lot 6 | `DoneClairiereSchema` en `.passthrough()` (`src/lib/clairiere/reponse.ts:52-73`), rangé entier dans le message (`use-tour.ts:166-172`), donc dans `orientai_history_v2` et la conversation gardée. Toute clé neuve de `done` y entre : `memoire` doit être retirée avant de ranger (M-PR15, levier `memoire_dans_historique`) |
| **La table des tours ne sait pas si un avis était v2 et sûr** | 0014, lot 3 | `tours` porte `etat`, `fin`, `sensible`, ni version ni santé (`0001_comptes.sql:157-181`, `0013_copies.sql:29`). Colonne `tours.avis_sur`, posée dans le crochet de l'avis (`routes.ts:135-139`) |
| Bouton « Demander à Claire » de l'e-mail de rappel : devient « Faire le point avec Claire », avec une question écrite d'avance | lot 7 | Matteo 15376 ; `gabarits.ts:89-94` ; aucune page de conversation ne lit un paramètre d'adresse aujourd'hui (`useSearchParams` seulement dans `essai-scene`) |
| **La page Calendrier affiche la campagne 2025-2026** | hors chantier, sans urgence (Matteo 15376) | relevé par Jarvis le 14/11 : `src/lib/calendar/timeline.ts`, vœux Parcoursup jusqu'au 2026-03-12, dernier commit 86ca3e9 du 10/05/2026. À remettre aux dates 2027 avant le 18/01/2027 : Parcoursup 2027 est déjà vérifié dans `rappels-dates.ts:29-101` ; MonMaster, DSE, CVEC 2027 à vérifier |
| « Supprimer cette conversation » : geste absent, seul « Effacer l'historique » existe | hors chantier, sans urgence (Jarvis, A, 14/11 19h25), environ 0,25 j | route serveur `routes.ts:183` (`supprimerConversation`) et fonction navigateur `conversations-context.tsx:283` (`deleteConversation`), mais `grep -rn deleteConversation src/components` ne rend rien. QS-4 A s'applique donc à « Effacer l'historique » ; la fiche « Comment je fonctionne » ne promet pas ce geste |
