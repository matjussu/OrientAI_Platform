# Réponses de Claudette 1 pour la fiche « Comment je fonctionne » (B404, lot M4 de Claudette 2)

14/11/2026, demande relayée par Jarvis. Code lu : site, worktree `OrientAI_Platform-wt-memoire`, `origin/main` 3e24542 plus la
migration 0014 (jouée en prod le 14/11 à 19:53). Pour chaque point : **aujourd'hui** (mesuré dans le code) et **après le chantier**
(ce que PLAN-SITE v4 et le CONTRAT v1.5 prévoient). **Rien de la mémoire n'est encore codé** au-delà des tables de la 0014 : tout ce
qui est marqué « après » est prévu, pas livré, et reste éteint tant que `CLAIRIERE_MEMOIRE` n'est pas allumée.

## 1. Ce que le site garde sur le compte, combien de temps, et qui l'efface

| Donnée | Aujourd'hui | Après le chantier | Durée, purge | L'élève l'efface lui-même |
|---|---|---|---|---|
| Conversations gardées | oui, un bloc chiffré par conversation (`conversations.ts:1-3`) | inchangé | **plafond de 50** : au-delà, les plus anciennes partent (`conversations.ts:23`, l.106-107) ; aucune durée propre ; partent avec le compte | **« Effacer l'historique des questions »** dans Mon compte (`CompteOrdi.gen.tsx:501`, `CompteTel.gen.tsx:482`) et dans Réglages (`Reglages.tsx:89`). **Une seule conversation : impossible aujourd'hui** (voir la note ci-dessous) |
| Conversation où l'élève a exprimé une détresse | jamais gardée : supprimée, seul un hachage reste pour refuser les écritures suivantes (`conversations.ts:5-8`, l.68) | inchangé, et rien n'en entre dans la mémoire (CONTRAT 7) | hachage purgé à 13 mois (`profil.ts:192`) | sans objet |
| Mémoire (profil retenu, résumés des 5 dernières conversations, trace des changements) | **n'existe pas** (table `memoires` vide, rien ne l'écrit) | une ligne chiffrée par compte | tant que le compte existe ; l'ancienne valeur d'un changement s'efface à 30 jours, une ligne de trace à 13 mois (PLAN-SITE 1) | « Voir et corriger » dans Mon compte (ligne par ligne), « Tout oublier », « Éteindre » (PLAN-SITE 4 et 5) |
| État de chaque conversation (la « reprise ») | n'existe pas | une ligne chiffrée par conversation : ce que Claire savait dans cette conversation, pour ne plus la perdre après 2 h | part avec sa conversation, avec « Effacer l'historique », à « Tout oublier » et à « Éteindre » (CONTRAT 3.1 bis) ; avec le compte | indirectement, par les gestes ci-contre |
| Ma liste (« Mes possibilités ») | **dans le navigateur seulement** (`possibilites.ts`, clé `orientai_possibilites_v1`), même connecté ; effacée de l'appareil à la déconnexion (`effacement.ts:65-69`) | sur le compte, chiffrée, plafond 200 ; reprise de ce qu'il y avait dans le navigateur | tant que le compte existe ; « Tout oublier » et « Éteindre » ne la touchent pas | retirer une formation dans Mes possibilités |
| Prénom, date de naissance | sur le compte, chiffrés (`profil.ts:106`, l.119 ; `chiffre.ts:2`) | inchangé | avec le compte | modifier le prénom dans Mon compte, « Supprimer mon compte » |
| Classe, voie, notifications | sur le compte, **en clair** (`0001_comptes.sql`, table `profils`) | inchangé ; plus l'interrupteur de la mémoire et sa date d'oubli | avec le compte | Mon compte |

Pour tout le compte :
- **Inactivité** : un e-mail de prévenance à 11 mois sans activité, puis effacement à 12 mois, au moins 25 jours après l'e-mail
  (`inactivite.ts:10-11`, l.29).
- **« Supprimer mon compte »** dans Mon compte (`CompteOrdi.gen.tsx:540`) : tout part en cascade (`profil.ts:67-79`), mémoire, liste
  et reprises comprises (cascade de la 0014, testée dans `migration-0014.test.ts`). L'effacement est rejoué après une restauration
  de sauvegarde (`profil.ts:172`).

**Note, à corriger dans mon plan.** Le serveur sait supprimer une seule conversation (`routes.ts:183`, `supprimerConversation`), et
le navigateur a la fonction (`conversations-context.tsx:283`, `deleteConversation`), mais **aucun écran ne l'appelle** :
`grep -rn deleteConversation src/components` ne rend rien. La fiche ne doit donc pas dire « tu peux supprimer une conversation ».
Mon plan (section 9, « Supprimer une conversation ») supposait ce geste. Je le remonte à Jarvis : soit on l'ajoute au chantier,
soit la fiche dit « effacer ton historique ».

## 2. Chiffrement

- **Chiffré par compte** (AES-256-GCM, une clé par compte, elle-même chiffrée par une clé maîtresse hors de la base ; contexte lié au
  propriétaire, `chiffre.ts:1-6`, l.22-29) : les conversations, le prénom, la date de naissance. **Après le chantier** : la mémoire,
  Ma liste et les reprises, chacune en un bloc (commentaires de la 0014, PLAN-SITE 2).
- **Chiffré avec une autre clé** (`CLAIRIERE_CLE_RELECTURE`, jamais la clé maîtresse) : les copies de relecture, seulement avec le
  consentement « Aider à améliorer Claire » (`0013_copies.sql:1-5`).
- **En clair** (pas des contenus, mais à ne pas présenter comme chiffré) : l'adresse e-mail (`comptes.email`, nécessaire pour la
  connexion et les codes) ; classe, voie, notifications ; le mois et l'année de la majorité (`majeur_le`, `chiffre.ts:2-3`) ; les
  réglages (interrupteur de la mémoire, date du dernier oubli, date de la classe, 0014) ; les lignes `tours` (une par question :
  compte, conversation hachée, offre, coût, état, **aucun texte** ; purgées à 13 mois, `profil.ts:198`), avec leurs drapeaux
  `memoire` et `avis_sur` (0014) ; les consentements (sujet, valeur, date).

Formulation qui reste vraie : « tes conversations, ton prénom et ce que Claire retient de toi sont chiffrés ».

## 3. Mémoire allumée par défaut

- Confirmé : `profils.memoire boolean NOT NULL DEFAULT true` (0014). Relevé de la prod après migration : 6 profils sur 6 allumés.
- Libellé de l'interrupteur : **« Claire se souvient de vous »**, dans **Mon compte**, bloc « CE QUE CLAIRE SAIT DE VOUS », entre
  « Vous » et « Paiement » (TEXTES-ELEVE-SITE, section 2 ; PLAN-SITE 5). Le site vouvoie. **Pas encore codé** (lot 5).
- Les comptes existants sont prévenus par un bandeau à leur prochaine visite (QS-1) : rédigé au lot 8, **non publié** avant l'avis de
  l'avocat.

## 4. « Tout oublier » et « Éteindre » (CONTRAT 3.1 bis, v1.4)

| | Effacé | Reste |
|---|---|---|
| **Tout oublier** | ce que Claire sait (profil retenu, résumés, trace) ; l'état de toutes les conversations (reprises) | Ma liste ; classe et voie de Mon compte ; les conversations, **visibles** dans l'historique ; l'interrupteur reste allumé |
| **Éteindre** | la même chose | la même chose ; l'interrupteur est éteint : Claire ne retient plus rien ni ne lit Ma liste, jusqu'à ce qu'il soit rallumé (la mémoire repart alors vide) |

- Les conversations restent visibles et lisibles par l'élève. Une conversation commencée avant l'oubli n'apprend plus rien à Claire
  pour la suite, et n'a plus de résumé.
- Seule exception acceptée par Matteo : une conversation **en cours** peut encore se servir de ce que Claire savait, jusqu'à 2 h sans
  message (ou un redémarrage du moteur).
- Texte de confirmation vu par l'élève (à valider par Matteo à la recette) : « Claire oublie tout ce qu'elle sait de vous. Votre
  liste, vos conversations, votre classe et votre voie dans Mon compte restent. Si une conversation est en cours, Claire peut encore
  s'en servir jusqu'à la fin de celle-ci. »
- **Pas encore codé** (lot 1).

## 5. Le prénom

- **Oui, le serveur du site le garde, chiffré, sur le compte** : `prenom_chiffre`, chiffré au contexte `prenom:<compte>`
  (`profil.ts:119`). « Ton prénom n'est jamais envoyé au serveur » est donc **faux** pour un élève qui a un compte. Pour un visiteur
  sans compte, il reste dans le navigateur (`orientai_profile_v1`).
- **Il n'est jamais envoyé au moteur** : le relais compose lui-même le corps de la requête, avec la question, l'id de conversation et
  les 6 derniers messages, rien d'autre (`route.ts:247`). Après le chantier, le bloc mémoire ne le porte pas non plus (CONTRAT 3.1,
  « Jamais envoyés : prénom, date de naissance, e-mail, abonnement »).
- La proposition **« ton prénom n'est jamais transmis à Claire »** est exacte, à une réserve près : si l'élève écrit son prénom dans
  une question, il part avec la question, comme tout ce qu'il écrit.

## 6. Sans compte

- Pas de mémoire pour un visiteur sans compte : confirmé. Le site ne joint le bloc mémoire qu'avec un compte (PLAN-SITE 6.1), et le
  moteur l'ignore pour un billet `sans_compte` (CONTRAT 3.2, vecteur M-F7).
- Ce que le navigateur seul garde (clés relevées par `grep` dans `src`, hors tests) : l'historique des conversations
  (`orientai_history_v2`), Mes possibilités (`orientai_possibilites_v1`), le prénom et le profil choisis à l'accueil
  (`orientai_profile_v1`), les étapes cochées du calendrier (`orientai_calendar_completions_v1`), les préférences d'accessibilité
  (`orientai_a11y_prefs_v1`), plus des clés techniques (`orientai_compte_marque_v1`, `orientai_conversations_locales_v1`,
  `orientai_effacements_en_attente_v1`, `orientai_cle_oubliee_v1`). Côté serveur, un visiteur laisse une ligne `tours` par question,
  sans texte, purgée à 13 mois.

## 7. Les résumés

- Après le chantier, le serveur du site **déchiffre** une conversation gardée pour en tirer les questions de l'élève et les envoie au
  moteur, qui en fait un résumé d'une ou deux lignes avec le modèle (CONTRAT 6, PLAN-SITE 8). Le commentaire
  `conversations.ts:2-3` (« Le serveur ne cherche ni ne lit dedans ») sera réécrit avec ce code. **Pas encore codé** (lot 4).
- D'accord avec la reco de Jarvis : une phrase simple dans la fiche, pour que Claire ne promette pas « personne ne lit ». Proposition :
  « Pour se souvenir de tes conversations, Claire en garde un court résumé : nos serveurs relisent tes questions automatiquement pour
  l'écrire, aucune personne ne les lit. »

## 8. Qui voit

- **Aucun écran de l'équipe ne montre une conversation, un prénom ou une mémoire.** La console n'en lit rien et ne déchiffre rien :
  règle de `console/lectures.ts:2-4`, tenue par `console.test.ts` avec deux leviers qui la font rougir (`console_fuite_prenom`,
  `console_fuite_conversation`). La page Relecture ne lit que les copies de relecture, jamais les conversations des comptes
  (`console/relecture.ts:2-4`). Après le chantier, la console ne voit ni la mémoire, ni Ma liste, ni leur taille (PLAN-SITE 9).
- Réserve à ne pas cacher : quelqu'un qui aurait à la fois la base et la clé maîtresse (variable sensible chez Vercel, avec une copie
  hors ligne, `chiffre.ts:5-6`) pourrait techniquement déchiffrer. Aucun outil ne le fait. La formulation qui reste vraie : « personne
  de l'équipe ne lit tes conversations ni ce que Claire retient de toi ; seules les conversations que tu as choisi de partager pour
  aider à améliorer Claire sont relues ».

## 9. Relances par e-mail

Jarvis répond (une ligne). Pour mémoire : aujourd'hui, les rappels ne concernent que la Terminale (`rappels-dates.ts:23-24`), et le
bouton de l'e-mail deviendra « Faire le point avec Claire » au lot 7 (pas encore codé).
