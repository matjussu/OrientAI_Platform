# Textes vus par l'élève, ajoutés ou changés côté site (Claudette 1, 14/11/2026) : à valider par Matteo

Ordre 2026-11-14-1830. Tous les mots que le site ajoute ou change pour la mémoire et Ma liste, rangés par endroit. Aucun n'est
encore dans le code. Le site vouvoie (Mon compte, e-mails) : je garde le vous. Les textes de Claire elle-même (consigne, bloc de
mémoire, texte de l'outil pour une proposition) sont côté moteur : PLAN-MOTEUR 3.1 et 3.2, CONTRAT 5.5.1.

Les textes légaux (politique, conditions) ne sont pas ici : liste de ce qui change dans `LEGAL-SITE.md`, rédaction au lot 8.

Entre accolades, ce que le site remplit : `{avant}` et `{valeur}` par la table `libelles` du CONTRAT 8.6, lue dans le fichier de vecteurs
(`docs/memoire/CONTRAT-memoire-vecteurs.json`, clé `libelles`), seule source des libellés de valeurs ; aucun libellé de valeur n'est écrit ici, Matteo valide la table à la recette ; `{formation}` par le nom de la fiche, `{n}` un nombre.

**Mis à jour le 15/11 (ordre 2026-11-15-1330)** : recette de Matteo (15467), réécriture de Jarvis (15469) validée par Matteo (15470,
« Oui beaucoup mieux »). Règle pour la suite : **ton d'entreprise, court, factuel, au vous, jamais conversationnel**. Elle vaut pour le
site, pas pour les réponses de Claire. Sections 1 à 5 : les textes du code au 15/11 (branche `feat/memoire-lot-5c`). Les déclinaisons
marquées « (déclinaison) » ne figuraient pas dans la réécriture validée ; Jarvis les a acceptées le 15/11, avec ses arbitrages des
points restants (fondés sur la règle de Matteo, pas remontés un par un).

## 1. Sous la réponse de Claire

| Où, quand | Texte |
|---|---|
| Proposition de changement (case remplie, autre valeur) | « Remplacer {avant} par {valeur} dans votre profil ? » boutons « Confirmer » « Ignorer » |
| Proposition de retrait d'un élément | « Retirer « {valeur} » de votre profil ? » boutons « Confirmer » « Ignorer » |
| Proposition de retrait d'une case entière | « Retirer « {avant} » de votre profil ? » (« Retirer « Lyon » de votre profil ? ») ; sans valeur lisible, « Retirer {Rubrique} de votre profil ? » avec le libellé de la table (« Retirer Ville de votre profil ? ») ; boutons « Confirmer » « Ignorer » |
| Après Confirmer, mémoire allumée | « Profil mis à jour. » lien « Voir » |
| Après Confirmer, mémoire éteinte | « Pris en compte pour cette conversation. » |
| Après Ignorer | « Aucune modification. » |
| Après Confirmer sur l'année (QS-11 A) | « Votre classe dans Mon compte reste {classe}. » lien « Modifier » |
| Attente de l'avis (409) | « Enregistrement… » |
| Après les essais sans réponse (5 essais à 2 s, gardés par Jarvis le 15/11) | « Modification impossible pour le moment. Vous pouvez la faire depuis Mon compte. » |
| Autre refus (réseau, 4xx autre que 409 et 410) | même texte que ci-dessus (déclinaison) |
| Proposition expirée (410) | « Cette modification n'est plus disponible. Vous pouvez la faire depuis Mon compte. » |
| Case vide remplie, ou oui écrit confirmé (mémoire allumée) | « Votre profil a été mis à jour. » lien « Voir » ; tue quand un Confirmer de ce tour a réussi (« Profil mis à jour. Voir » le dit déjà) |
| Claire a ajouté à Ma liste | « Ajouté à votre liste : {formation}. » lien « Retirer » |
| Après Retirer sur cette ligne | « Retiré de votre liste : {formation}. » (déclinaison) |
| Claire a retiré de Ma liste (sur demande) | « Retiré de votre liste : {formation}. » lien « Annuler » |
| Après Annuler sur cette ligne | « Ajouté à votre liste : {formation}. » (déclinaison) |
| Ajout refusé, liste pleine | « Votre liste a atteint 200 formations. Impossible d'ajouter {formation}. » Affiché aujourd'hui quand l'élève ajoute lui-même (Ma liste du compte, `possibilites-context.tsx`) ; sous la réponse, `done.memoire` ne porte pas le refus (backlog, lot 6) |

## 2. Mon compte

| Où | Texte |
|---|---|
| Titre du bloc (entre VOUS et PAIEMENT) | « CE QUE CLAIRE SAIT DE VOUS » (gardé, Jarvis 15/11) |
| Ligne 1 | « Mémoire de Claire » et l'interrupteur |
| Ligne 2 | « {n} informations enregistrées » (« 1 information enregistrée ») lien « Consulter et modifier » |
| Ligne 2, mémoire vide | « Aucune information enregistrée » lien « Consulter et modifier » |
| Ligne 2, mémoire éteinte | « Mémoire désactivée » |

## 3. La feuille « Ce que Claire sait de vous » (mise en page A, ordre 2026-11-15-1137)

| Où | Texte |
|---|---|
| Titre, fermeture | « Ce que Claire sait de vous », « Fermer » (gardés, Jarvis 15/11) |
| Introduction | « Claire utilise ces informations pour personnaliser ses réponses. Touchez une ligne pour la modifier ou la supprimer. N'indiquez pas de données de santé. » À l'ordinateur : « Cliquez sur une ligne » |
| Rubrique | « Classe et voie », la valeur, puis « Elles se changent dans « Vous », en haut de Mon compte. » |
| Rubrique, seulement si différente de la classe du compte | « Votre année, selon Claire » |
| Rubriques du profil | « Vous êtes », « Votre bac », « Vos spécialités », « Votre moyenne », « Vos notes », « Ville », « Jusqu'où vous pouvez aller », « Budget », « Alternance », « Ce qui vous intéresse », « Ce que vous voulez éviter », « Votre projet », « Vos vœux » |
| Une ligne | la valeur, un crayon ; nom lu : « Modifier {valeur} » (un lieu : « Supprimer {valeur} ») |
| Ligne ouverte | le champ, boutons « Enregistrer » « Supprimer » « Annuler » ; aucune phrase sous le champ |
| Rubrique en liste vide | « Aucune information. » lien « Ajouter » |
| À droite d'une rubrique où l'on peut écrire | « Ajouter » ; panneau : le champ, « Ajouter » « Annuler » ; aucune phrase sous le champ |
| Autres rubriques à texte | « Ajouter une autre information » (gardé, Jarvis 15/11) |
| Rubrique | « Vos dernières conversations » ; chaque résumé porte une croix, nom lu « Supprimer le résumé du {date} » |
| Repli des changements | « Modifications récentes ({n}) » |
| Ligne de changement, après un Confirmer | « {date}. {rubrique} : {avant} remplacé par {valeur} (confirmé) » lien « Annuler » |
| Ligne de changement, faite dans la feuille | « {date}. {rubrique} : {avant} remplacé par {valeur} (modifié) » lien « Annuler » |
| Ligne de retrait | « {date}. {rubrique} : « {valeur} » supprimé » lien « Annuler » |
| Après 30 jours (QS-9) | « {date}. {rubrique} modifiée » sans lien (inchangé) |
| Erreur d'un geste | « Une erreur est survenue. Veuillez réessayer. » (aussi pour l'interrupteur de Mon compte) |
| Après une suppression | toast « Supprimé » lien « Annuler » |
| Mémoire vide | « Aucune information enregistrée. » |
| Mémoire éteinte | « Mémoire désactivée. Activez-la dans Mon compte pour que Claire retienne vos informations. » (déclinaison de Jarvis) |
| Bouton du bas | « Effacer la mémoire » (il ouvre « Effacer la mémoire de Claire ? ») |

## 4. Confirmations

| Geste | Texte |
|---|---|
| Éteindre | titre « Désactiver la mémoire ? », texte « Claire ne retiendra plus d'informations et celles déjà enregistrées seront supprimées. Votre liste, vos conversations et votre profil sont conservés. », boutons « Désactiver » « Annuler » |
| Tout oublier | titre « Effacer la mémoire de Claire ? », texte « Toutes les informations retenues seront supprimées. Votre liste, vos conversations et votre profil sont conservés. », boutons « Effacer » « Annuler » |

Retiré le 15/11 de ces deux textes : « Si une conversation est en cours, Claire peut encore s'en servir jusqu'à la fin de celle-ci. »
(PLAN-SITE 4.1). Le comportement reste ; la phrase qui le disait n'est plus affichée, par décision de Matteo (15470). Elle sera dite
dans la politique, au lot 8 (décision de Jarvis du 15/11, notée dans `LEGAL-SITE.md`, section 1 et point 9).

## 5. Ma liste

| Où | Texte |
|---|---|
| Carte d'une formation ajoutée par Claire (Mes possibilités) | « Ajoutée par Claire » (inchangé) |
| Première connexion sur un appareil avec une liste sans compte (QS-8) | « {n} formations sont enregistrées sur cet appareil. Les ajouter à votre liste ? » ; au singulier « 1 formation est enregistrée sur cet appareil. L'ajouter à votre liste ? » (déclinaison) ; boutons « Ajouter » « Ignorer » (le toast porte « Ajouter ») |
| Déconnexion (`phraseEffacementCompte`, `effacement.ts:66`), aujourd'hui | « Vos {n} possibilités sauvegardées et vos réglages seront effacés de cet appareil. Vous ne pourrez pas les retrouver. Vos questions et votre prénom restent sur votre compte. » |
| Déconnexion, avec la liste sur le compte | « Vos réglages seront effacés de cet appareil. Vos questions, votre liste et votre prénom restent sur votre compte. » |

## 6. Comptes déjà ouverts (QS-1)

| Où | Texte |
|---|---|
| Bandeau, une fois, à la prochaine visite | « Claire se souvient maintenant de vous. » liens « Voir ce qu'elle sait » « Éteindre » |

## 7. E-mail de rappel (Matteo 15376)

| Où | Texte |
|---|---|
| Bouton de l'e-mail (`gabarits.ts:89-94`), aujourd'hui « Demander à Claire » | « Faire le point avec Claire » |
| Ligne en texte brut de l'e-mail, aujourd'hui « Demander à Claire : {site} » | « Faire le point avec Claire : {lien} » |

Questions écrites d'avance dans la barre, une par rappel. Identifiants et dates relevés dans `RAPPELS` (`rappels-dates.ts:29-101`)
par `grep`, pas tapés de mémoire ; dans le code, la date viendra de `RAPPELS`, pas du texte.

| Rappel | Question proposée |
|---|---|
| `parcoursup-voeux-ouverture-2027` | « Les vœux Parcoursup sont ouverts : par où je commence ? » |
| `parcoursup-voeux-fin-2027` | « Où en sont mes vœux avant le 11 mars ? » |
| `parcoursup-confirmation-fin-2027` | « Que dois-je vérifier avant de confirmer mes vœux le 1er avril ? » |
| `parcoursup-admission-debut-2027` | « Les réponses Parcoursup arrivent le 1er juin : comment ça se passe ? » |
| `parcoursup-classement-2027` | « Comment classer mes vœux en attente avant le 7 juin ? » |
| `parcoursup-complementaire-debut-2027` | « La phase complémentaire ouvre le 10 juin : est-ce que ça me concerne ? » |
| `parcoursup-principale-fin-2027` | « La phase principale se termine le 10 juillet : que dois-je faire avant ? » |
| `parcoursup-complementaire-fin-2027` | « La phase complémentaire se termine le 9 septembre : que puis-je encore faire ? » |

## 8. Ce que je demande à Matteo

- Valider ou corriger ces textes, mot pour mot.
- Les libellés des rubriques du profil, écrits au tutoiement dans le contrat (CONTRAT 4) : vous, comme le reste de Mon compte
  (ma reco), ou tu, comme Claire ?
- QS-11 et QS-12 (`QUESTIONS-SITE.md`) changent deux lignes ci-dessus.
