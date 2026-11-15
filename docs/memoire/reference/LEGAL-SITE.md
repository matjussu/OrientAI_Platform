# Textes légaux touchés et points pour l'avocat (Claudette 1, 14/11/2026)

Textes lus sur `origin/main` 3e24542 : `src/lib/legal/textes/politique-confidentialite.md` (« Mise à jour le 12 novembre 2026 »),
`conditions-utilisation.md`. Aucun texte n'est écrit ici : la liste de ce qui change, à rédiger au lot 8 et à publier **avant**
d'allumer `CLAIRIERE_MEMOIRE`.

## 1. Politique de confidentialité

| Section | Ce qui change |
|---|---|
| 2, tableau | Trois lignes neuves : « Ce que Claire sait de vous (chiffré) : ce que vous lui dites en parlant (ville, spécialités, notes, projet, vœux...), ce que vous corrigez, les changements récents et un court résumé de vos 5 dernières conversations » ; « Votre liste de formations (chiffrée) » ; « La conversation en cours, pour la reprendre après une coupure ». Pourquoi, base (le contrat ? QS avocat 1), durée (tant que le compte existe, ou jusqu'à l'effacement ; ancienne valeur d'un changement : QS-9) |
| 2, ligne des conversations | « Les retrouver sur vos appareils » ne suffit plus : le serveur en tire les résumés (PLAN-SITE 8). À dire |
| 2, Effacement | Ajouter : éteindre la mémoire efface tout ce que Claire sait (QS-2 A, Matteo 15372), tout oublier, retirer une ligne, depuis Mon compte ; supprimer une conversation efface son résumé, pas ce que Claire y a appris (QS-4 A, Matteo 15372). **À dire aussi (15/11)** : si une conversation est en cours, Claire peut encore se servir de ce qu'elle avait reçu jusqu'à la fin de celle-ci (2 h d'inactivité au plus) ; la confirmation ne le dit plus (point 9 ci-dessous) |
| 3, Si vous allez mal | Ajouter : rien n'est retenu dans la mémoire, et ce que Claire avait retenu de cette conversation est effacé. Idem pour la santé |
| 4, Qui reçoit | Ce que Claire sait de vous part avec chaque question vers Scaleway et Mistral, le temps de répondre. La phrase « une conversation reste en mémoire 2 heures après votre dernier message, puis disparaît » devient fausse pour un compte : la conversation en cours est gardée sur nos serveurs avec la conversation |
| 5, Qui voit | La console ne voit ni la mémoire ni la liste |
| 6, Moins de 18 ans | Même mémoire, même transparence de 15 à 17 ans (décision 6A), sous réserve de l'avocat |
| 7, Sur votre appareil | Pour un compte, la liste n'est plus seulement sur l'appareil |
| 8, Vos droits | « Depuis Mon compte » : voir et corriger ce que Claire sait de vous ; et le téléchargement doit marcher (QS-0) |
| 9, Sécurité | Ajouter la mémoire et la liste aux données chiffrées |
| 10, Modifications | Changement important : prévenir avant (QS-1) |

## 2. Autres textes

- **Conditions d'utilisation**, section 3 « Sans compte, avec un compte » : dire ce que le compte apporte de plus (Claire se souvient
  de vous, votre liste vous suit), et que sans compte rien n'est retenu.
- **Écran de déconnexion** (`phraseEffacementCompte`, `effacement.ts:66`) : « Vos possibilités sauvegardées ... seront effacées de
  cet appareil. Vous ne pourrez pas les retrouver » devient faux pour un compte.
- **Fiche « Comment je fonctionne »** côté moteur (`clairiere-fonctionnement.txt` l.10, « profil effacé après 2 h », signalé par
  Claudette 2) : à changer le même jour que la politique, pour que les deux disent la même chose.
- **Texte d'accueil de Mon compte** (« Vos questions ne sont jamais relues ») : pas touché.

## 2 bis. Écrit au lot 8, sans l'avis de l'avocat (15/11)

Matteo (15495, relayé par Jarvis) : « On aura pas du tout l'avis de l'avocat aujourd'hui. Go texte puis on allume. » La prod n'a que
ses comptes et ceux de test. La politique (mise à jour du 15 novembre 2026) et les conditions d'utilisation, section 3, disent les
points des sections 1 et 2 ci-dessus, dont la conversation en cours (2 h) et la marque santé (13 mois). Base retenue pour la mémoire,
la liste et l'état des conversations : « Le contrat », en attente de la question 1. **Les questions de la section 3 restent ouvertes**
et l'avis est à prendre avant le lancement du 18/01. Le bandeau QS-1 est retiré du lot (Matteo 15497 : aucun utilisateur) ; la
section 10 de la politique (« nous vous prévenons ») n'a donc été tenue que par la date de mise à jour : à revoir s'il y a des comptes.
Reste hors de ce dépôt : la fiche « Comment je fonctionne » du moteur (« profil effacé après 2 h »), côté Claudette 2.

## 3. Points à ajouter à la liste de l'avocat

1. **Base légale** d'une mémoire allumée par défaut : exécution du contrat (c'est le service) ou consentement ? Elle change le
   défaut (décision 5A) et l'information des comptes existants (QS-1).
2. **15-17 ans** comme les majeurs (décision 6A) : un profil d'orientation tenu sur un mineur, allumé par défaut. Suffit-il de la
   même transparence, ou faut-il l'accord du mineur, voire des parents ?
3. **Profilage** : la mémoire est un profil de la personne utilisé pour adapter les réponses. Une analyse d'impact (AIPD) est-elle
   obligatoire (mineurs, profilage, technologie nouvelle) ? Supposé probable, à confirmer.
4. **Santé écrite par l'élève lui-même** dans sa fiche (QS-6) : même avec l'avertissement, une donnée de santé peut entrer ;
   quelle conduite (le filtre du moteur l'écarte de ce qui part, mais elle est rangée chez nous) ?
5. **Résumés tirés des conversations** : nouvel usage des conversations gardées, à couvrir par la même base ?
6. **Durées** : mémoire « tant que le compte existe » (effacement à 12 mois sans connexion) ; ancienne valeur d'un changement (QS-9).
7. **Import d'une liste d'un appareil partagé** (QS-8) : l'import silencieux des conversations, déjà en place, pose la même question.
8. **Relance personnalisée** (RELANCES, forme C, écartée par Matteo 15376) : si un jour la mémoire sert à cibler ou écrire un e-mail, est-ce un nouvel usage ?
9. **Ce qui survit à « Éteindre » et à « Tout oublier »** (ajout du 14/11 soir, PLAN-SITE v4, 4.1) : le site efface tout, état
   gardé des conversations compris ; seul le moteur garde en mémoire vive, pour une conversation en cours, ce qu'il avait reçu,
   jusqu'à 2 h d'inactivité. **Corrigé le 15/11** : l'élève n'en est plus prévenu à la confirmation. La phrase « Si une conversation est
   en cours, Claire peut encore s'en servir jusqu'à la fin de celle-ci » a été retirée des deux confirmations par la réécriture au ton
   d'entreprise (Matteo 15470 ; décision de Jarvis du 15/11 : elle sera dite dans la politique, au lot 8, section 2, Effacement).
   Question pour l'avocat : la politique suffit-elle pour un geste présenté comme « Effacer la mémoire » ?
   Et l'état gardé de chaque conversation (sa « reprise ») est une donnée de l'élève : il entre dans « Télécharger mes données ».
10. **Marque santé posée mémoire éteinte** (ajout du 15/11, préparation de la mise en prod ; décision de Jarvis : elle reste telle
   quelle). La 0014 est jouée en prod : dès le déploiement de #186, même sans `CLAIRIERE_MEMOIRE`, chaque avis du moteur qui voit de la
   santé dans un tour pose une ligne `conversations_sante` (`reception-memoire.ts`, `apresAvisMemoire`). Une clé HMAC opaque de la
   conversation, sans compte ni texte, gardée 13 mois (`profil.ts`, `purgerTraces`), comme `conversations_sensibles` pour la détresse.
   Elle sert à ne jamais rien retenir d'une conversation de santé, y compris après l'allumage. Question pour l'avocat : ce marquage,
   fait pour tous les élèves et avant que la mémoire leur soit proposée, doit-il être dit dans la politique (section 1), et sous quelle base ?
