# Relances : la partie du moteur (v0, 14/11/2026 ; décision en section 4)

Claudette 2, ordre 2026-11-14-1645. À fusionner par Jarvis dans `RELANCES.md` (porté par Claudette 1 : où, canal,
fréquence, lien avec les rappels e-mail). Fichier à part pour ne pas écrire à deux dans le même document.

Décision 4 de Matteo : pas de phrase d'accueil à l'ouverture, mais Claire relance d'elle-même quand une échéance approche.
Cette note dit seulement ce que **Claire** (le moteur) peut faire, et ce que ça coûte.

## 1. Ce qui existe

- **Les dates sont côté site** : `src/lib/comptes/rappels-dates.ts`, calendrier officiel Parcoursup 2027 relu le 05/11,
  chaque date confrontée au texte source par un test. Terminale seule ; Mon Master sans aucune date 2027 ; premier envoi
  possible le 18/01/2027 (`rappels.ts`, `jourDesRappels`).
- **Les rappels e-mail ne portent aucun contenu de conversation, par construction** (`rappels.ts`, en-tête : « `courrielRappel`
  ne reçoit que l'adresse, un rappel de la liste et le lien »).
- **Le moteur ne connaît pas ces dates** : sa fiche de repères dit encore « Le calendrier officiel de la session 2027 de
  Parcoursup n'est pas encore publié » (`data/procedures/sections.jsonl`, `clairiere-reperes-01`, revérification prévue le
  15/01/2027). Écart entre les deux dépôts, noté B405.
- **Le moteur reçoit déjà la date du jour** (`src/v2/prompt.py`, `note_date`), placée après la consigne.

## 2. Trois formes possibles

### R1. Claire en parle dans sa réponse

Le site met dans `memoire` les échéances proches qui concernent l'élève, tirées de sa liste (`rappels-dates.ts`) :
`echeances: [{ id, date, libelle, source }]`, au plus 3, dans les 21 jours (fenêtre supposée). Le code les ajoute après la
consigne, à côté de la note de date : « Échéance proche pour cet élève : dernier jour des vœux Parcoursup, jeudi 11 mars
2027 (calendrier officiel). » Claire la mentionne en une phrase, à la fin, **une fois par conversation**, et seulement si la
question touche à l'orientation de l'élève (pas pour « c'est quoi un BUT »).

- Coût : vers 60 jetons par appel (supposé), soit moins de 0,0005 USD par tour (tarif de la section 2.3 de PLAN-MOTEUR).
- Ce qu'il faut au moteur : un champ de plus dans `memoire`, une ligne écrite par le code dans le bloc de mémoire (texte à
  valider par Matteo), et une règle « une fois par conversation » tenue par le code, dans l'état de la conversation.
  **Corrigé le 14/11** : (1) « la date comme valeur adossée, sinon le vérificateur compte « 11 » et « 2027 » non adossés »
  était faux, écrit sans mesure : le vérificateur ne lit que pct, eur, places et effectif (mesuré : « jeudi 11 mars 2027 »,
  « 11/03/2027 », « 25 jours » ne sont pas des chiffres contrôlés) ; rien à adosser. (2) « et dans la reprise » : la
  reprise est une forme fixée par le CONTRAT, sans champ pour cela ; la marque vit dans l'état seul, et une échéance peut
  être redite une fois après une perte d'état (limite acceptée par Jarvis, sans v1.6).
- Cohérent avec la décision 3 : comme la mémoire, elle n'en parle que si ça sert.
- Limite : ne joue que si l'élève vient parler. Un élève qui ne revient pas n'est relancé que par l'e-mail du site.

### R2. Une relance écrite par Claire, affichée par le site

La tâche quotidienne du site demande au moteur, pour un élève qui a une échéance proche et une mémoire, un texte de deux
lignes tiré de sa mémoire (« Tu regardais le BUT informatique de Lyon 1 : les vœux ferment jeudi 11 mars. »), par un usage
`relance` de `/v2/court` (Mistral Small, consigne du moteur). Le site l'affiche à l'ouverture de Clairière ou dans Mon compte.

- Coût : vers 0,0003 USD par élève et par échéance (même calcul que le résumé, PLAN-MOTEUR section 6, entrée plus courte).
- Risque : un texte de modèle, non vérifié par le vérificateur, montré hors conversation. Il faudrait les mêmes contrôles que
  le résumé (chiffres et dates seulement s'ils sont dans l'entrée, lexique santé).
- **Pas dans l'e-mail** : ce serait du contenu de conversation chez le transporteur (Brevo), contraire au principe de
  `rappels.ts`. Sur le site seulement.

### R3. Claire ouvre la conversation

À l'ouverture d'une nouvelle conversation, dans la fenêtre d'une échéance, Claire écrit le premier message. Écartée par moi :
c'est la phrase d'accueil que la décision 4 refuse, et elle coûterait un appel au cerveau sans question.

## 3. Reco

**R1 côté moteur**, et la carte d'échéance déterministe côté site (sans modèle : la date de `rappels-dates.ts` et le nom des
formations de Ma liste, que le site a déjà). C'est la même information que R2 sans texte de modèle, donc sans contrôle à
construire et sans coût. R2 ne vaut que si Matteo veut une phrase « à la Claire » hors de la conversation.

Calendrier : aucune fenêtre n'ouvre avant le 18/01/2027, après la cible de mise en prod du 17/12. R1 se teste avant par la
date forcée (`date_du_jour` du pipeline, déjà injectable) ; rien ne se verra en vrai avant janvier.

## 4. Tranché par Matteo (15376, 14/11)

R1 retenue côté moteur. Côté site : ni carte ni calendrier ; le lien « Faire le point avec Claire » dans l'e-mail de rappel
qui part déjà. R2 et R3 écartées. Notifications : plus tard, avec une application mobile. Le bloc `echeances` reste dans
`memoire` (CONTRAT v1.2, 3.1) ; lot M5 (PLAN-MOTEUR 10, B408).
