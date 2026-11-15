# Mémoire de l'élève : la conception, pour Matteo (Jarvis, 14/11/2026)

Sources : CADRAGE.md (tes décisions), CONTRAT.md v1 (Claudette 2, relu par Claudette 1), PLAN-SITE.md, PLAN-MOTEUR.md,
RELANCES.md, QUESTIONS-SITE.md, QUESTIONS-MOTEUR.md, LEGAL-SITE.md. Aucun code écrit.

## Ce que l'élève verra

- Il parle à Claire comme aujourd'hui. Claire sait déjà sa classe, sa ville, ses spécialités, son projet, sa liste de
  formations et de quoi il a parlé les 5 dernières fois. Elle ne le rappelle que quand ça change la réponse
  (« Comme tu vises Toulouse, ... »).
- Une conversation ne se perd plus : ni après 2 h, ni quand on redéploie le moteur.
- Sous une réponse, quand Claire a retenu ou corrigé quelque chose : « Claire a mis à jour ce qu'elle sait de vous. Voir ».
- Ma liste (aujourd'hui « Mes possibilités », dans le navigateur seulement) passe sur son compte : elle le suit d'un appareil
  à l'autre et ne s'efface plus à la déconnexion. Claire la lit et peut y ajouter une formation (« Ajoutée par Claire »).
- Dans Mon compte, un bloc de deux lignes entre « Vous » et « Paiement » (structure gardée) : l'interrupteur
  « Claire se souvient de vous », et « Voir et corriger », qui ouvre une feuille : ce qui a changé (avec Annuler), son
  profil, ses intérêts, ses dernières conversations, chaque ligne modifiable ou retirable, « Tout oublier ».
- À l'approche d'une échéance : une carte dans le site, un lien « Faire le point avec Claire » dans l'e-mail de rappel qui
  part déjà, et Claire en parle une fois dans sa réponse si l'échéance tombe dans les 3 semaines.
- Jamais retenu : la santé, la détresse. Rien pour un visiteur sans compte.

## Comment c'est construit (en une ligne chacun)

- Le site garde la mémoire, chiffrée par compte comme les conversations, et l'envoie au moteur à chaque question.
- Le moteur ne stocke rien. Après chaque tour jugé non sensible, il envoie au site, serveur à serveur et signé, ce qu'il faut
  retenir (comme les conversations gardées aujourd'hui). Rien ne passe par le navigateur, donc rien n'est falsifiable.
- Claire retient avec l'outil de profil qu'elle a déjà, pendant sa réponse (un oubli sur 12 questions mesuré, B170). Un
  second modèle a été écarté : il a inventé « lycéen en terminale » le 13/10 (B120).
- Le résumé d'une conversation est fait par un petit modèle à partir des seules questions de l'élève, contrôlé (longueur,
  santé, aucun chiffre qu'il n'a pas dit), avec une ligne simple de secours.
- Santé : trois barrières indépendantes côté moteur, plus la marque du site.

## Coût, durée, calendrier

- Coût par question : +3,6 % en moyenne, +27 % au plafond (estimé par Claudette 2 depuis les tarifs de config.py, B143).
  Résumé : au plus 0,0005 USD par conversation.
- Mesure de fin : 20 questions avec et sans mémoire, vers 4,5 USD (plafond 7), plus ton scénario en réel, vers 1,8 USD.
- Durée : site 7 à 8 jours, moteur 5,5 jours, en parallèle (estimations non mesurées).
- Prod avant le 17/12 : tenable si tout est validé avant le 25/11 (supposé par Claudette 1).
- Chemin critique hors code : les textes légaux se publient avant l'allumage, donc l'avis de l'avocat est sur le chemin.
  8 points ajoutés à sa liste (LEGAL-SITE.md), dont les 15-17 ans et une analyse d'impact (AIPD) probable.

## Défaut trouvé en route (hors chantier, mesuré)

- « Télécharger mes données » dans Mon compte ouvre le portail Stripe au lieu de l'export (CompteOrdi.gen.tsx:533,
  CompteTel.gen.tsx:514). Le droit d'accès promis par la politique ne marche pas aujourd'hui. Réparé dans le lot 1.

## Ce que j'ai tranché (découle de tes décisions ou des règles, tu peux revenir dessus)

- Mémoire éteinte : Claire ne reçoit que la conversation en cours (QS-2 bis, Q7).
- Pas de case libre « autre chose sur toi » : la santé irait s'y loger (Q1). L'élève peut écrire dans les rubriques, avec
  « N'écrivez pas ici d'informations sur votre santé », et le moteur filtre toujours à l'entrée (QS-6, Q6).
- « Tout oublier » ne touche pas Ma liste (QS-5).
- Ancienne valeur gardée 30 jours pour « Annuler », puis seulement « Ville modifiée le ... » (QS-9).
- Appareil où des formations ont été enregistrées sans compte : on demande une fois avant de les ajouter à sa liste (QS-8).
- Relance : carte dans le site pour tout élève dont la fiche parle de Parcoursup, e-mail pour la Terminale seule (QS-7).
- Comptes déjà ouverts (les tiens) : un bandeau dans le site à la prochaine visite, aucun e-mail (QS-1).
- Repérage pendant la réponse (Q2 A), résumé par petit modèle contrôlé (Q3 A), 20 questions prises dans nos bancs (Q8 A),
  mémoire conditionnée au comptage, déjà en prod (Q11 A).

## Ce qui reste à toi

1. La forme des relances (QS-10, Q5).
2. Claire et Ma liste : quand elle ajoute, quand elle retire (Q9, Q10).
3. Mémoire éteinte : tout effacer, ou garder en sommeil (QS-2).
4. Une conversation supprimée : Claire oublie-t-elle ce qu'elle y a appris (QS-4).
5. Les deux textes donnés à Claire, mot pour mot (consigne v11, consigne du résumé, PLAN-MOTEUR 3.2 et 6).

Ensuite : contrat figé (v1.1, corrections de texte), migration 0014 en prod sur ta phrase, puis les lots en parallèle.
