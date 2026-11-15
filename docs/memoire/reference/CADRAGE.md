# Mémoire de l'élève : cadrage du 14/11/2026 (Jarvis, décisions de Matteo)

But (Matteo 15355) : « un agent personnel d'orientation ». Claire connaît l'élève, reprend où il en était, et rien ne se perd de A à Z.

## État mesuré le 14/11 (Jarvis, sur origin/main)

- Moteur (OrientIA f33b71b8) : `V2Request` = question + conversation_id + history (6 messages max) ; aucun profil, aucune conversation antérieure (`src/api/schemas.py:111-118`).
- Moteur : l'état d'une conversation (profil construit en route, valeurs des outils, historique) vit en mémoire vive du processus, oublié après 2 h d'inactivité (`TTL_DEFAUT_S = 7200`, `src/v2/conversations.py`) et à chaque redémarrage ou redéploiement. Après une perte, seul l'historique renvoyé par le site sert : 6 messages, 9 000 caractères au total (`borner_historique`, `src/api/v2.py:608`).
- Site (OrientAI_Platform 3e24542) : profil = prénom et date de naissance chiffrés, classe, voie, notifications (`src/lib/comptes/profil.ts`). Pas de ville, spécialités, projet.
- Site : conversations déjà stockées sur nos serveurs, un bloc chiffré par conversation et par compte, plafond 50, le serveur ne lit pas dedans ; détresse jamais stockée (`src/lib/comptes/conversations.ts`).
- Site : rappels par e-mail selon la classe dans la tâche quotidienne (`src/lib/comptes/rappels.ts`) ; Brevo gratuit 300 e-mails par jour codes compris (commentaire l.87).
- Page Rendez-vous : « Bientôt » quand les comptes sont ouverts (hors chantier).

## Décisions de Matteo (15355)

1. C : Claire retient le profil du compte + les faits que l'élève donne en parlant (ville, spécialités, notes, projet, formations qui l'intéressent, vœux) + un court résumé de ses conversations passées (une ou deux lignes, les 5 dernières).
2. C : Claire remplit la fiche en parlant ; l'élève peut corriger et ajouter.
3. C : Claire dit qu'elle se souvient seulement quand ça change la réponse.
4. A + relance : pas de phrase d'accueil à l'ouverture (il pose sa question, Claire sait déjà qui il est) ; MAIS Claire relance d'elle-même quand une échéance approche (vœux Parcoursup, MonMaster...). « À voir comment on fait ça au mieux » : forme à PROPOSER (où, quand, par quel canal, à quelle fréquence, lien avec les rappels e-mail existants), Matteo tranche.
5. A : mémoire allumée par défaut, visible dans Mon compte, modifiable ligne par ligne, effaçable, interrupteur pour l'éteindre.
6. A : 15-17 ans comme les majeurs, même transparence (à confirmer par l'avocat, point ajouté à sa liste).
7. A : pour tous les comptes, gratuits compris.
8. B : fini = scénario de Matteo écrit d'avance (3 conversations sur plusieurs jours, puis une nouvelle où Claire sait sans qu'on redise) + tests automatiques + 20 questions réelles rejouées avec et sans mémoire (~5 USD, 40 tours à 0,13 USD), un seul passage, pour vérifier que les réponses ne se dégradent pas.
Plus : la mémoire de la conversation EN COURS ne doit plus se perdre (2 h, redéploiement).

## Posé par Jarvis (découle des règles existantes)

- Santé personnelle et détresse jamais retenues dans la mémoire.
- Pas de mémoire pour un visiteur sans compte.
- Politique de confidentialité à mettre à jour ; point ajouté à la liste de l'avocat.
- Cible : en prod avant le 17/12/2026 (catalogue 2027 ensuite).

## Phase 1 : conception seulement, aucun code

Livrables dans ce dossier, validés par Matteo avant toute ligne de code :
- `CONTRAT.md` (Claudette 2 rédige, Claudette 1 relit via Jarvis) : ce qui circule entre site et moteur, forme exacte, vecteurs de test partagés.
- `PLAN-MOTEUR.md` (Claudette 2), `PLAN-SITE.md` (Claudette 1) : lots, ordre, migrations, estimation.
- `RELANCES.md` (Claudette 1, avec la partie moteur demandée à Claudette 2 via Jarvis) : 2-3 formes possibles, reco.
- `POUR-MATTEO.md` (Jarvis assemble) : ce que l'élève verra, en mots simples, et les questions restantes (une par décision, options, reco).

Règles de travail : les deux Claudettes ne se parlent pas, tout passe par Jarvis. Aucune dépense de modèle sans demander. Aucune suite lourde (C: ~27 Go libres, garde-fou df /mnt/c < 10 Go). Un serveur à la fois (/tmp/clairiere-lourd.lock). Tenir son journal pendant l'ordre.

## Ajouts de Matteo (15361, 14/11 16h50)

9. « Ma liste » entre dans le chantier. Aujourd'hui « Mes possibilités » vit dans le navigateur seulement (`src/lib/storage/possibilites.ts`, clé `orientai_possibilites_v1`, plafond 200, choix 11080 d'avant les comptes) : Claire n'y a pas accès. Voulu : Claire lit les formations enregistrées par l'élève ET peut en enregistrer elle-même directement dans la plateforme. Conséquence probable : la liste passe sur le compte (chiffrée, comme les conversations), avec reprise de ce qui est dans le navigateur. L'élève doit voir ce que Claire a ajouté et pouvoir le retirer.
10. Claire corrige sa propre mémoire : si l'élève dit quelque chose qui contredit un fait retenu (« j'ai déménagé », « finalement plus médecine »), Claire modifie ou retire le fait elle-même. L'élève voit ce qui a changé.

## Réponses de Matteo aux 5 décisions (15372, 14/11 18h05)

- Relances (QS-10, Q5) : A pour le lien dans l'e-mail existant et la phrase de Claire dans sa réponse. La carte sur l'accueil : il doute, « sauf si c'est le calendrier des échéances ». Proposé en 15375 : pas de bandeau, la relance vit dans la page Calendrier remise aux dates 2027 (mesure : `src/lib/calendar/timeline.ts` sur main affiche la campagne 2026, vœux jusqu'au 2026-03-12, dernier commit 86ca3e9 du 10/05/2026). EN ATTENTE de sa réponse.
- Ma liste (Q9, Q10) : A. Ajout sur demande ou intérêt net, retrait seulement sur demande.
- Mémoire éteinte (QS-2) : A, tout effacer.
- Conversation supprimée (QS-4) : A, la fiche garde ce qu'elle y a appris.
- Textes : consigne du résumé validée telle quelle. Consigne v11 validée SAUF la phrase « Si l'élève dit autre chose... » : Matteo veut que Claire signale l'écart (en répondant quand même) et demande avant de modifier (cas : élève en master qui pose une question pour son frère en terminale).
  - Nouvelle phrase proposée en 15374, EN ATTENTE de validation mot pour mot : « Si l'élève dit autre chose que ce que tu sais de lui, réponds à sa question avec ce qu'il dit maintenant, puis signale l'écart en une phrase et demande s'il faut mettre à jour (« Tu m'avais dit être en master : je note la terminale, ou tu demandes pour quelqu'un d'autre ? »). Ne change rien tant qu'il n'a pas dit oui. »
  - Mécanisme posé par Jarvis (découle de sa règle, non dépendant du modèle) : quand `mettre_a_jour_profil` vise une case déjà remplie avec une autre valeur (ou `oublier` une case remplie), le moteur n'écrit rien et émet une PROPOSITION ; le site affiche « Mettre à jour : X devient Y ? Oui / Non » ; Oui = le site applique (l'élève corrige sa propre fiche, rien de falsifiable) ; un « oui » écrit au tour suivant vaut aussi. Case vide = retenue sans question, avec la note « Claire a mis à jour ce qu'elle sait de vous ». Conséquence contrat : décision 10 devient « Claire corrige après confirmation » ; CONTRAT v1.2 à poser par Claudette 2 (proposition dans done, route d'application côté site).
- Relances, suite (15376, 18h09) : **B**. Pas de carte ni de calendrier dans le site : l'e-mail de rappel existant avec le lien « Faire le point avec Claire » + la phrase de Claire dans sa réponse. Notifications : plus tard, avec une application mobile. Le calendrier en dates 2026 (`timeline.ts`) part au backlog site, hors chantier, sans urgence (zéro utilisateur).

- 18h15 Matteo 15378 : point 5 validé (nouvelle phrase consigne + mécanisme proposition). Toutes les décisions prises. Avis envoyé 15379.
- Textes de code (15389, 18h34) : **validés tels quels** par Matteo : bloc mémoire de PLAN-MOTEUR 3.1 (3 lignes, la 3e seulement si proposition en attente) et texte de l outil pour une proposition (CONTRAT 5.5.1). Envoyés en 15387 et 15388. Tous les textes donnés à Claire sont arrêtés.
- Relecture C1 du v1.2 (18h37) : bon pour figer sous D1-D5. Tranché par Jarvis (18h45) : QS-11 A (un Oui sur l année ne touche jamais la classe du compte, ligne « Votre classe reste X. La changer ») ; QS-12 B si couvert par la reprise pour moins de 0,5 j (Claire oublie aussi dans la conversation ouverte), sinon A ; rubriques du profil au vous dans Mon compte ; bandeau QS-1 gardé (information, pas relance, hors décision 15376). Textes vus par l élève (TEXTES-ELEVE-SITE.md) : validés par Matteo sur le rendu en local à la recette. Ordre 2026-11-14-1845 à C2 : CONTRAT v1.3 figé.
- QS-12 (Matteo 15392, 18h40) : **A**. Une conversation déjà ouverte peut garder ce qu elle avait ; rien côté moteur. Relayé à C2.
- QS-12, sens précisé par Jarvis (19h05, après relevé de C1) : la v1.3 gardait les reprises à Éteindre/Tout oublier, donc une conversation rouverte plus tard retrouvait les faits oubliés sans limite. Contraire à l intention de Matteo (15392 = la conversation déjà ouverte) et au droit à l effacement. Tranché : le site vide les reprises de toutes les conversations à Éteindre et Tout oublier, et ignore l envoi d un tour commencé avant l oubli ; reste accepté l état en mémoire vive du moteur pour une conversation en cours (2 h max). v1.4 demandée à C2.
- CONTRAT FIGÉ v1.4 (C2, 19h00) : section 3.1 bis oubli, M-O1..O5. Une conversation d avant l oubli : plus de reprise, changements de tous ses tours ignorés (Ma liste s applique), pas de résumé, boutons 410 ; modif sur case vide = ajout ; compte non effacé. Relayé à C1.
- Matteo 15410 (20h39) : santé **A** (contrôle modèle des valeurs retenues, v1.6) ; texte d échéance M5 **validé** ; fiche B404 « trop détaillée, honnête ça fait peur, plus pro et carré » -> réécriture courte (4 idées, détail renvoyé à la politique, rien de faux).
