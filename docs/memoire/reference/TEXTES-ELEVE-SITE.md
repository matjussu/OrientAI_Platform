# Textes vus par l'élève, ajoutés ou changés côté site (Claudette 1, 14/11/2026) : à valider par Matteo

Ordre 2026-11-14-1830. Tous les mots que le site ajoute ou change pour la mémoire et Ma liste, rangés par endroit. Aucun n'est
encore dans le code. Le site vouvoie (Mon compte, e-mails) : je garde le vous. Les textes de Claire elle-même (consigne, bloc de
mémoire, texte de l'outil pour une proposition) sont côté moteur : PLAN-MOTEUR 3.1 et 3.2, CONTRAT 5.5.1.

Les textes légaux (politique, conditions) ne sont pas ici : liste de ce qui change dans `LEGAL-SITE.md`, rédaction au lot 8.

Entre accolades, ce que le site remplit : `{avant}` et `{valeur}` par la table `libelles` du CONTRAT 8.6, lue dans le fichier de vecteurs
(`docs/memoire/CONTRAT-memoire-vecteurs.json`, clé `libelles`), seule source des libellés de valeurs ; aucun libellé de valeur n'est écrit ici, Matteo valide la table à la recette ; `{formation}` par le nom de la fiche, `{n}` un nombre.

## 1. Sous la réponse de Claire

| Où, quand | Texte |
|---|---|
| Proposition de changement (case remplie, autre valeur) | « Mettre à jour : {avant} devient {valeur} ? » boutons « Oui » « Non » |
| Proposition de retrait d'un élément | « Oublier : « {valeur} » dans {rubrique} ? » boutons « Oui » « Non » |
| Proposition de retrait d'une case entière | « Oublier : {rubrique} ({avant}) ? » boutons « Oui » « Non » |
| Après Oui, mémoire allumée | « C'est noté. » lien « Voir » |
| Après Oui, mémoire éteinte | « C'est noté pour cette conversation. » |
| Après Non | « D'accord, rien ne change. » |
| Après Oui sur l'année (QS-11 A) | « Votre classe dans Mon compte reste {classe}. » lien « La changer » |
| Attente de l'avis (409) | bouton « Un instant... » |
| Après 3 attentes sans réponse | « Ce n'est pas encore possible. Vous pouvez le faire dans Mon compte. » |
| Proposition expirée (410) | « Ce changement n'est plus possible ici. Vous pouvez le faire dans Mon compte. » |
| Case vide remplie, ou oui écrit confirmé (mémoire allumée) | « Claire a mis à jour ce qu'elle sait de vous. » lien « Voir » |
| Claire a ajouté à Ma liste | « Claire a ajouté {formation} à votre liste. » lien « Retirer » |
| Claire a retiré de Ma liste (sur demande) | « Claire a retiré {formation} de votre liste. » lien « Remettre » |
| Ajout refusé, liste pleine | « Votre liste est pleine (200 formations) : {formation} n'a pas été ajoutée. » |

## 2. Mon compte

| Où | Texte |
|---|---|
| Titre du bloc (entre VOUS et PAIEMENT) | « CE QUE CLAIRE SAIT DE VOUS » |
| Ligne 1 | « Claire se souvient de vous » et l'interrupteur |
| Ligne 2 | « {n} choses retenues, {n} changement(s) récent(s) » lien « Voir et corriger » |
| Ligne 2, mémoire vide | « Rien pour l'instant » lien « Voir et corriger » |
| Ligne 2, mémoire éteinte | « Claire ne retient rien en ce moment » |

## 3. La feuille « Ce que Claire sait de vous »

| Où | Texte |
|---|---|
| Titre, fermeture | « Ce que Claire sait de vous », « Fermer » |
| Chapeau | « Claire s'en sert pour vous répondre. Vous pouvez tout corriger. » |
| Rubrique | « CE QUI A CHANGÉ » |
| Ligne de changement, après un oui | « {date}. {rubrique} : {avant} devient {valeur} (vous avez dit oui) » lien « Annuler » |
| Ligne de changement, faite dans la feuille | « {date}. {rubrique} : {avant} devient {valeur} (modifié par vous) » lien « Annuler » |
| Ligne de retrait | « {date}. {rubrique} : « {valeur} » retiré » lien « Annuler » |
| Après 30 jours (QS-9) | « {date}. {rubrique} modifiée » sans lien |
| Rubrique | « VOTRE PROFIL » et la note « (classe et voie : dans « Vous ») » |
| Rubrique, seulement si différente de la classe du compte | « VOTRE ANNÉE, SELON CLAIRE » |
| Rubriques du profil | libellés du contrat (CONTRAT 4) : « Tu es », « Classe », etc., **à revoir au vous** : « Vous êtes », « Votre bac », « Vos spécialités », « Votre moyenne », « Vos notes », « Ville », « Jusqu'où vous pouvez aller », « Budget », « Alternance », « Ce qui vous intéresse », « Ce que vous voulez éviter », « Votre projet », « Vos vœux » |
| Rubrique | « VOS DERNIÈRES CONVERSATIONS » |
| Boutons de ligne | « Modifier », « Retirer », « + Ajouter » |
| Sous un champ à texte | « N'écrivez pas ici d'informations sur votre santé. » |
| Après un retrait | toast « Retiré » lien « Annuler » |
| Mémoire vide | « Rien pour l'instant. Claire retient ce que vous lui dites en parlant. » |
| Mémoire éteinte | « Claire ne retient rien en ce moment. Rallumez « Claire se souvient de vous » pour qu'elle retienne ce que vous lui dites. » |
| Bouton du bas | « Tout oublier » |

## 4. Confirmations

| Geste | Texte (QS-12 A ; dernière phrase changée le 14/11 soir, PLAN-SITE 4.1 : les reprises sont effacées, seul l'état du moteur reste pour une conversation en cours) |
|---|---|
| Éteindre | « Éteindre la mémoire ? Claire oublie tout ce qu'elle sait de vous et ne retiendra plus rien. Votre liste, vos conversations, votre classe et votre voie dans Mon compte restent. Si une conversation est en cours, Claire peut encore s'en servir jusqu'à la fin de celle-ci. » boutons « Éteindre et oublier » « Annuler » |
| Tout oublier | « Claire oublie tout ce qu'elle sait de vous. Votre liste, vos conversations, votre classe et votre voie dans Mon compte restent. Si une conversation est en cours, Claire peut encore s'en servir jusqu'à la fin de celle-ci. » boutons « Tout oublier » « Annuler » |

## 5. Ma liste

| Où | Texte |
|---|---|
| Carte d'une formation ajoutée par Claire (Mes possibilités) | « Ajoutée par Claire » |
| Première connexion sur un appareil avec une liste sans compte (QS-8) | « Cet appareil a {n} formations enregistrées sans compte. Les ajouter à votre liste ? » boutons « Les ajouter » « Non merci » |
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
