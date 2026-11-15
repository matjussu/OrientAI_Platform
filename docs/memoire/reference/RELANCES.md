# Relances à l'approche d'une échéance (Claudette 1, 14/11/2026 ; tranché par Matteo, 15376)

Décision 4 de Matteo : pas de phrase d'accueil à l'ouverture, mais Claire relance d'elle-même quand une échéance approche.
Ce fichier proposait la forme côté site (v1, gardée dans le journal de l'ordre) ; la partie moteur est de Claudette 2 (section 4).

## 0. Tranché

**Matteo, 15376 (14/11, 18h09)** : le lien « Faire le point avec Claire » dans l'e-mail de rappel qui part déjà, et la phrase de
Claire dans sa réponse. **Ni carte ni calendrier dans le site.** Les notifications du téléphone viendront plus tard, avec une
application mobile.

Attention aux lettres : le « B » de Matteo est celui des options que Jarvis lui a présentées en 15375. Ce n'est pas le B de ma
QS-10 (« la carte seule »), qui dit le contraire. Ce qui fait foi est le contenu ci-dessus.

| Forme proposée (v1) | Sort |
|---|---|
| A. Carte dans le site pendant la fenêtre | **écartée** (Matteo 15372 puis 15376) |
| B. Lien vers Claire dans l'e-mail existant | **retenue** (15376) |
| C. E-mail écrit à partir de la mémoire | **écartée** (non recommandée, la mémoire partirait chez Brevo) |
| Notifications du téléphone | plus tard, avec une application mobile (15376) |
| R1. Claire en parle dans sa réponse (moteur) | **retenue** (15376) |
| R2. Relance écrite par Claire, affichée par le site | écartée (15376) |
| R3. Claire ouvre la conversation | écartée (contraire à la décision 4) |

Relevé par Jarvis le 14/11 : la page Calendrier du site affiche encore la campagne 2026 (`src/lib/calendar/timeline.ts`, vœux
jusqu'au 2026-03-12, dernier commit 86ca3e9 du 10/05/2026). Hors chantier, au `BACKLOG-AJOUT.md`.

## 1. Ce qui existe, mesuré sur `origin/main` 3e24542

| Fait | Mesure |
|---|---|
| Les rappels par e-mail partent dans la tâche quotidienne, une fois par fenêtre et par compte | `rappels.ts:61-82`, clé primaire de `rappels_envoyes` |
| **Terminale seulement** | `rappels-dates.ts:23-24`, `CLASSES_AVEC_RAPPELS` (choix du 05/11, QUESTIONS-MATTEO 18) |
| **Parcoursup seulement** : 8 fenêtres, du 18/01/2027 au 09/09/2027, chaque date confrontée au calendrier officiel copié | `rappels-dates.ts:29-101`, `docs/comptes/sources/calendrier-parcoursup-2027.txt` |
| **Mon Master n'a aucune date 2027** ; bourse, Crous, CVEC, etc. sont des dates de démo et ne partent jamais | `rappels-dates.ts:5-6` |
| L'e-mail a déjà un bouton « Demander à Claire » vers l'accueil du site, et la phrase « Une question sur vos vœux ? Claire peut vous aider. » | `gabarits.ts:83-97` |
| Aucune page de conversation ne lit un paramètre d'adresse aujourd'hui | mesure du 14/11 : `useSearchParams` n'apparaît que dans `src/app/(parcours)/essai-scene/` |
| Opt-in : la case Notifications de Mon compte | `rappels.ts:5`, `profils.notifications` |
| Pas encore allumé : `CLAIRIERE_RAPPELS=on` attend le test de Matteo | `rappels.ts:4` |
| Plafond 150 rappels par jour, pour laisser la moitié des 300 e-mails gratuits de Brevo aux codes de connexion | `reglages.ts:18`, `rappels.ts:86-88` |
| **Garantie écrite : aucun contenu de conversation dans un rappel**, ni le prénom | `rappels.ts:7` |

Correction : la v1 de ce fichier citait `rappels-dates.ts:140`, `145-216`, `121-122` et `148`. Ces lignes n'existent pas (le
fichier en a 105). Le fond ne change pas ; références corrigées ci-dessus.

## 2. Le lien dans l'e-mail (côté site)

- Le bouton « Demander à Claire » devient « **Faire le point avec Claire** ». Le reste de l'e-mail ne change pas.
- Le lien porte l'identifiant du rappel, jamais un texte : `<site>/?rappel=parcoursup-voeux-fin-2027`. Le site ouvre une
  conversation neuve avec une question écrite d'avance dans la barre ; **c'est l'élève qui l'envoie**, ou la change. La question
  vient d'une liste fermée dans le site, une par rappel (8, textes dans `TEXTES-ELEVE-SITE.md`). Un identifiant inconnu : la barre
  reste vide.
- Ce qui ne change pas : la garantie de `rappels.ts:7` (rien de la mémoire ne part chez Brevo), le nombre d'e-mails, le plafond, la
  case Notifications. Le lien ne connecte personne : sans session, l'accueil s'ouvre comme aujourd'hui.
- Dépend de l'allumage des rappels (`CLAIRIERE_RAPPELS=on`, test de Matteo), hors de ce chantier.
- Coût : environ 2 heures avec le test (supposé). Lot 7 de `PLAN-SITE.md`.

## 3. Le bloc `echeances` envoyé au moteur (côté site)

- Mémoire allumée seulement, comme les autres blocs du compte (CONTRAT 3.1).
- Au plus 3 échéances dans les 21 jours (fenêtre supposée), tirées des `RAPPELS` pour la classe du compte : donc la Terminale
  seule, comme l'e-mail (QS-7 réduite). Forme et bornes : CONTRAT 3.3.
- Une fonction pure et son test, environ 1 heure. Lot 4 de `PLAN-SITE.md`.
- Aucune fenêtre n'ouvre avant le 18/01/2027 (`rappels-dates.ts:32`), après la cible du 17/12 : se vérifie hors prod avec
  `CLAIRIERE_RAPPELS_JOUR` (`rappels.ts:23-28`) côté site et la date forcée côté moteur.

## 4. Partie moteur (écrite par Claudette 2, fusionnée ici par Claudette 1)

Source : `RELANCES-partie-moteur.md` (Claudette 2, ordre 2026-11-14-1645), repris sans changement de fond. Le moteur n'a pas de
dates à lui (sa fiche de repères dit encore que le calendrier 2027 n'est pas publié, `data/procedures/sections.jsonl`,
`clairiere-reperes-01`, écart noté B405 côté moteur) ; il a besoin que le site lui donne l'échéance ; il en parle une fois par
conversation.

- **R1, retenue (15376). Claire en parle dans sa réponse.** Le site met dans `memoire` les échéances proches qui concernent
  l'élève : `echeances: [{ id, date, libelle, source }]`, au plus 3, dans les 21 jours. Le code du moteur les place après la
  consigne, à côté de la note de date. Claire la mentionne en une phrase, à la fin, **une fois par conversation** (tenu par le
  code), et seulement si la question touche à l'orientation de l'élève. Coût : vers 60 jetons par appel, moins de 0,0005 USD par
  tour (supposé). La date part comme valeur adossée, sinon le vérificateur compte « 11 » et « 2027 » non adossés
  (`verificateur.py:287`). Limite : ne joue que si l'élève vient parler, d'où le lien de l'e-mail. Lot M5 de PLAN-MOTEUR (B408).
- R2, écartée (15376). Une relance écrite par Claire, affichée par le site, par un usage `relance` de `/v2/court`.
- R3, écartée. Claire ouvre la conversation : c'est la phrase d'accueil que la décision 4 refuse.
