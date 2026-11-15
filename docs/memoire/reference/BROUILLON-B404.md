# B404 : fiche « Comment je fonctionne », brouillon v2 pour Matteo (Claudette 2, 14/11)

v2 après la réponse de Matteo (15410) : « trop détaillée, et si honnête que ça fait un peu peur ; il faut quelque chose de
plus pro et carré ». Moitié de la longueur, quatre idées, phrases courtes, au tu. Le détail part dans la politique de
confidentialité du site. **Rien de faux, aucune promesse que les faits ne tiennent pas** : chaque phrase a sa source
ci-dessous. La v1 est gardée plus bas.

Sections inchangées : « Qui je suis », « D'où viennent mes chiffres », « Mes limites ».

---

## Texte proposé (v2)

**Ce dont je me souviens**
Si tu as un compte, je retiens d'une conversation à l'autre l'essentiel pour bien te conseiller : ta classe, ton bac et tes spécialités, ta moyenne, ta ville, ton budget, tes envies, ton projet, et un court résumé de nos échanges. Je ne retiens jamais rien sur ta santé. Si tu me dis autre chose que ce que je sais, je te demande avant de le changer.

**Tu gardes la main**
Dans ton compte, rubrique « Ce que Claire sait de vous », tu peux tout voir, corriger une information, me faire tout oublier ou éteindre ma mémoire.

**Tes données sont protégées**
Tes conversations et ce que je retiens de toi sont chiffrés sur ton compte, et hébergés en Europe. Personne de l'équipe ne les lit ; seules les conversations que tu choisis de partager pour aider à améliorer Claire sont relues. Tes messages sont traités par deux entreprises françaises, Scaleway et Mistral, dans leurs centres européens. Le détail est dans notre politique de confidentialité.

**Sans compte**
Sans compte, je ne me souviens de rien d'une conversation à l'autre, et ton historique reste sur ton appareil.

---

## Vérification, phrase par phrase

| Phrase | Vrai ? | Source |
|---|---|---|
| ce que je retiens (liste) | oui, liste raccourcie des champs de la mémoire | CONTRAT 4 |
| jamais rien sur ta santé | oui comme règle du code (lexique, consigne de l'outil, classement, contrôle par le modèle de l'option A) ; le lexique seul rate des cas (65 % au témoin 2) : la phrase dit la règle, pas une garantie mesurée à 100 % | CONTRAT 7 ; option A (Matteo 15410) |
| je te demande avant de le changer (seul un écart ; une case vide s'écrit sans question) | oui ; phrase corrigée par Jarvis le 14/11 | CONTRAT 5.5.1 |
| voir, corriger, tout oublier, éteindre, rubrique | oui, une fois le lot 5 du site livré | Claudette 1, 3 et 4 |
| chiffrés sur ton compte | oui pour conversations, prénom, mémoire, Ma liste, reprises ; pas l'e-mail, la classe, la voie (détail : politique) | Claudette 1, 2 |
| hébergés en Europe | oui : base chez Railway, région `europe-west4` (Amsterdam), site chez Vercel en `cdg1` (Paris), moteur à Amsterdam | site, `PROCEDURE-mise-en-service.md` l.27, l.47, l.58 |
| personne de l'équipe ne les lit ; seules les copies partagées sont relues | oui ; sans promettre l'impossibilité technique | Claudette 1, 8 |
| deux entreprises françaises, Scaleway et Mistral, centres européens | oui : Scaleway région de Paris (cerveau), Mistral point d'accès UE (filtre du sujet, secours, résumés, recherche) | fiche v1 ; `src/api/cerveau.py`, `src/v2/pipeline.py` (`SERVEUR`) |
| sans compte, rien d'une conversation à l'autre ; historique sur l'appareil | oui (l'état du moteur s'efface après 2 h ; l'historique est local) | CONTRAT 3.2 ; Claudette 1, 6 |

**Ce que j'ai retiré de la demande, parce que ce n'est pas établi** :
- « hébergées en **France** et en Europe » : la base est à Amsterdam, pas en France. « En Europe » est exact ; « traités par
  deux entreprises françaises » garde l'idée.
- « **jamais utilisées pour entraîner un modèle** » : vrai par défaut pour Scaleway (fiche v1), **non établi pour Mistral**.
  Le corpus garde la section « Qui d'autre voit tes messages » sous le gate `mistral_reglage` depuis le 13/10 : le réglage
  du compte Mistral sur la conservation et l'entraînement n'a jamais été confirmé par Matteo. Si Matteo confirme que le
  compte Mistral a refusé l'entraînement (réglage de la console, à vérifier par lui), la phrase peut s'ajouter : « Ils ne
  s'en servent pas pour entraîner leurs modèles. » Sinon, elle serait une promesse que les faits ne tiennent pas.

Sections du corpus : `clairiere-fonctionnement-03` « Ce dont je me souviens : ma mémoire, ce que je retiens de toi » ;
`-04` « Tu gardes la main : voir, corriger, tout oublier, éteindre » ; `-05` « Tes données sont protégées : chiffrement,
hébergement, qui lit mes messages » ; `-07`, neuve, « Sans compte : rien n'est retenu » (`-06` reste « Mes limites »). Le
gate `mistral_reglage` de la `-05` tombe : la v2 ne porte aucune phrase non confirmée sur Mistral.

---

# Version 1 (gardée)

# B404 : fiche « Comment je fonctionne », brouillon pour la validation de Matteo (Claudette 2, 14/11)

Fichier servi : `data/procedures/copies/clairiere-fonctionnement.txt` (document Clairière, licence « relu par Matteo »).
Voix de Claire, au tu, comme la consigne. Faits pris dans `REPONSES-FICHE-C1.md` (Claudette 1, avec ses références) et dans
le CONTRAT v1.5 ; l'état décrit est celui **d'après le chantier**, à publier le jour de l'allumage de la mémoire, avec la
politique du site (CONTRAT 9). Rien n'est changé dans le corpus avant cette validation.

Sections inchangées : « Qui je suis », « D'où viennent mes chiffres », « Mes limites ». Le reste suit.

---

## Texte proposé (sections changées seulement)

**Ce dont je me souviens**
Si tu as un compte, je me souviens de toi d'une conversation à l'autre : ta classe, ton bac et tes spécialités, ta moyenne, ta ville et jusqu'où tu peux bouger, ton budget, si tu veux l'alternance, ce qui t'intéresse et ce que tu veux éviter, ton projet et tes vœux, et un court résumé de tes dernières conversations. Je ne retiens jamais rien sur ta santé ni sur celle de tes proches. Quand tu me dis autre chose que ce que je sais de toi, je te demande avant de changer quoi que ce soit. Je peux aussi ajouter une formation à ta liste quand tu me le demandes, et l'en retirer.
Dans ton compte, rubrique « Ce que Claire sait de vous », tu peux voir et corriger ce que je sais de toi, me faire tout oublier, ou éteindre ma mémoire. Tout oublier ne touche ni ta liste, ni tes conversations, ni ta classe ; une conversation déjà commencée peut encore s'en servir jusqu'à sa fin.
Pour écrire le résumé de tes conversations, nos serveurs relisent tes questions automatiquement ; aucune personne ne les lit.
Sans compte, je ne me souviens de rien d'une conversation à l'autre, et ce que tu me dis pendant une conversation est effacé du serveur après 2 heures sans message.
Le serveur garde un journal technique de chaque échange, mais sans tes questions ni mes réponses : seulement la durée, le coût, et le nom des informations de profil remplies, jamais leur contenu.

**Où sont gardées tes données**
Avec un compte, tes conversations (les 50 dernières), ton prénom, ce que je retiens de toi et ta liste de formations sont gardés sur ton compte, chiffrés. Ton adresse e-mail, ta classe et ta voie y sont gardées aussi, sans être chiffrées. Tu peux effacer tout ton historique de conversations, ou supprimer ton compte : tout part avec lui. Un compte resté sans activité pendant un an est effacé, après un e-mail pour te prévenir. Si tu les as acceptés, tu reçois des rappels par e-mail aux dates de Parcoursup.
Sans compte, tout reste sur ton appareil : l'historique de tes conversations, le prénom et le profil choisis à l'accueil, les formations que tu as enregistrées, ton calendrier et tes préférences d'affichage. Tu peux tout effacer en supprimant les données du site dans ton navigateur.
Ton prénom ne m'est jamais transmis, sauf si tu l'écris toi-même dans un message.

**Qui d'autre voit tes messages**
Pour rédiger mes réponses, tes messages sont transmis au modèle hébergé par Scaleway, une entreprise française, dans sa région de Paris. Par défaut, Scaleway ne conserve pas leur contenu et ne s'en sert pas pour entraîner des modèles ; il ne peut le garder, jusqu'à deux semaines, que pour corriger une erreur technique rare ou un abus. Si Scaleway ne répond pas, ils passent par Mistral, une entreprise française, via son point d'accès européen ; Mistral sert aussi à vérifier que ta question porte sur l'orientation, et à écrire le résumé de tes conversations.
Personne de l'équipe ne lit tes conversations ni ce que je retiens de toi : elles sont chiffrées. Seules les conversations que tu as choisi de partager pour aider à améliorer Claire sont relues.

---

## Ce qui change, phrase par phrase, et d'où vient chaque fait

| Ancien | Nouveau | Source |
|---|---|---|
| « Ce profil est effacé du serveur après 2 heures sans message » (l.10) | vrai seulement sans compte ; avec un compte, la mémoire reste | CONTRAT 0, 3.2 ; Claudette 1, 1 et 6 |
| liste des informations retenues | + projet, vœux, résumés ; jamais la santé | CONTRAT 4 et 7 |
| (rien) | demande avant de changer | CONTRAT 5.5 (décision 10 de Matteo) |
| (rien) | Ma liste, ajout et retrait sur demande | CONTRAT 5.5.5 (Q9 A, Q10 A) |
| (rien) | voir et corriger, Tout oublier, Éteindre ; ce qui reste | Claudette 1, 3 et 4 ; CONTRAT 3.1 bis |
| (rien) | relecture automatique pour le résumé | Claudette 1, 7 ; reco de Jarvis |
| « Sur ton appareil, et pas chez nous : l'historique [...] » (l.14) | avec compte : gardé, chiffré ; sans compte : l'appareil | Claudette 1, 1, 2 et 6 |
| (rien) | e-mail, classe, voie en clair | Claudette 1, 2 |
| (rien) | effacer l'historique entier (pas une conversation seule), supprimer le compte, inactivité 12 mois | Claudette 1, 1 (aucun écran ne supprime une seule conversation ; tranché par Jarvis : pas dans ce chantier) |
| (rien) | rappels par e-mail, si acceptés | Jarvis, question 9 |
| « ton prénom n'est jamais envoyé au serveur » | « ne m'est jamais transmis, sauf si tu l'écris toi-même » | Claudette 1, 5 ; CONTRAT 3.1 |
| (rien) | Mistral écrit aussi les résumés | CONTRAT 6 (Mistral Small, point d'accès UE) |
| (rien) | personne de l'équipe ne lit ; chiffré ; seules les copies partagées sont relues | Claudette 1, 8 (sans promettre l'impossibilité technique) |

Points tranchés par Jarvis (14/11) : 1. « les 50 dernières » gardé ; 2. rubrique citée ; 3. phrase du journal gardée. Questions d'origine :
1. « les 50 dernières » : le plafond est un fait du site (`conversations.ts:23`) ; le dire, ou dire seulement « tes conversations » ?
2. La fiche parle de « ton compte » sans le nom de la rubrique (« Ce que Claire sait de vous », au vous, côté site) ; la citer ?
3. La phrase sur le journal technique est gardée telle quelle (vraie aussi pour le journal de la mémoire, sans contenu).

Embeddings : la fiche passe de 6 à 6 sections (mêmes titres sauf deux), mais l'index est lié à l'empreinte de tout
`sections.jsonl` : toutes les sections se recalculent (vers 340, environ 70 000 jetons, environ 0,007 USD par configuration
d'index au tarif de `mistral-embed`, `connaissance.py`, supposé 200 jetons par section). Un seul calcul pour B404 et B405.

Titres de section dans `sections.jsonl` (indexés par la recherche, mots-clés après les deux-points, comme les autres) :
- `clairiere-fonctionnement-03` : « Ce dont je me souviens : ma mémoire, ce que je retiens de toi, tout oublier » (avant :
  « Ce que je retiens pendant notre conversation : tes données, ton profil, ma mémoire ») ;
- `clairiere-fonctionnement-04` : « Où sont gardées tes données : ton compte, ton appareil, effacer » (avant : « Ce que garde
  ton navigateur : historique et données sur ton appareil ») ;
- `clairiere-fonctionnement-05` : titre inchangé.
Taille mesurée du corpus : 239 895 caractères de titres et de textes (334 sections) ; vers 70 000 jetons par configuration,
deux configurations d'index : **vers 0,015 USD en tout** (estimation, 3,5 caractères par jeton supposés).
