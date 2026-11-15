# Plan du moteur : mémoire de l'élève (v1.1, 14/11/2026, aligné sur CONTRAT v1.3 figé)

Claudette 2, ordres 2026-11-14-1645 et 2026-11-14-1815. Va avec `CONTRAT.md` v1.2 (même dossier). Code lu : moteur
`origin/main` f33b71b8, site 3e24542. Aucun code écrit, aucune dépense. Ce qui n'a pas de mesure est marqué « supposé ».

v1 (après les décisions de Matteo 15372, 15376, 15378) : consigne v11 finale (3.2), proposition au lieu de correction directe
(2.4, CONTRAT 5.5), relance R1 retenue (lot M5), mesure de fin et lots mis à jour (8, 10). La v0 est gardée dans
`PLAN-MOTEUR-v0.md`, la v1 dans `PLAN-MOTEUR-v1.md` ; ce qui a changé est en section 12.

v1.1 (CONTRAT v1.3, ordre 2026-11-14-1845) : textes du code validés (15389) ; `depart`, `reponses`, `allumee`, `liste_pleine`,
`liste_retraits` ; 27 formations citées dans la reprise ; outil `ma_liste` seulement mémoire allumée ; lot M2 et total revus.

## 1. Ce qui existe déjà, et sur quoi on construit

| Brique | Où | Ce qu'elle fait aujourd'hui |
|---|---|---|
| Profil de conversation | `src/v2/profil.py`, `Profil` | schéma fermé (`extra="forbid"`), 15 champs bornés, sans nom ni lycée |
| Repérage en parlant | outil `mettre_a_jour_profil` ; consigne v10 l.57 | « Quand l'élève dit quelque chose de lui [...] enregistre-le [...]. Ne redemande jamais ce qui est déjà dans son profil. » |
| Profil dans la consigne | `src/v2/prompt.py`, `systeme` | JSON ajouté après la consigne : « Profil de l'élève, tel qu'enregistré dans cette conversation : {...} » |
| Mémoire de conversation | `src/v2/conversations.py` | en mémoire vive, 2 h d'inactivité (`TTL_DEFAUT_S`), perdue au redémarrage |
| Reprise après perte | `src/api/v2.py:762-764`, `borner_historique` | 6 messages, 9 000 caractères ; le profil, lui, repart vide |
| Appels courts | `src/api/court.py`, `/v2/court` | titre et résumé, Mistral Small UE, coût au budget, consigne fournie par le site |
| Détresse | `src/api/garde_filtre.py`, `sensible` | crise, mal-être fort ou léger, filtre muet : le site ne stocke pas la conversation |
| Santé | `src/relecture/sante.py` (lexique), `src/relecture/classement.py` (drapeau du modèle) | écarte un tour des copies de relecture ; 0 % d'études de santé écartées (B380) |

Conséquence : la mémoire n'ajoute pas de mécanisme de repérage. Elle **pré-remplit** le profil que Claire tient déjà, et le
moteur **rend**, après l'avis, le profil et le journal des changements du tour (section 2 bis ; CONTRAT v1 à venir).

## 2. Comment Claire repère ce qu'il faut retenir

### 2.1 Options

| | A. Dans le tour (l'outil actuel) | B. Après le tour (extraction séparée) | C. Les deux |
|---|---|---|---|
| Comment | GLM appelle `mettre_a_jour_profil` pendant sa réponse, comme aujourd'hui | un appel Mistral Small lit la question et rend les champs | A, puis B comble ce que A a manqué |
| Coût par tour | quasi nul : l'outil tourne déjà en prod ; seul s'ajoute le texte des champs nouveaux et de `oublier` (2.3) | vers 0,0002 à 0,0004 USD (même ordre que le classement séparé, 0,00019 USD par tour, B380 ; et que l'appel du filtre, 0,05 USD pour 148 appels, `results/relecture/2026-11-12_routeur_comptage/RAPPORT.md`) | somme |
| Qualité mesurée | v2p : profil oublié 1 fois sur 12 questions, v2q (sans réflexion) 5 fois sur 12 (éclaireur du 27/10, B170) | sonde du 13/10 : outil facultatif, rate « J'aime les maths » ; outil forcé, **invente** « lycéen en terminale » pour « Si je rate PASS » (B120) | non mesurée |
| Risque | un oubli se rattrape au tour suivant (le profil reste ouvert) | une invention entre dans une mémoire durable, puis dans toutes les conversations | invention de B |

**Reco : A.** Une erreur de mémoire coûte plus qu'un oubli : l'oubli se rattrape en parlant, l'invention se propage à toutes
les conversations suivantes. A est déjà payé et déjà en prod. Ce qui n'est **pas établi** : le taux d'oubli de la v2v en prod
(la mesure B170 porte sur v2p et v2q) ; il se mesure au scénario de Matteo et à la mesure de fin (section 8).

### 2.2 Ce que le modèle peut retenir

Les champs de la section 4 du CONTRAT, et rien d'autre : le schéma fermé fait que « retenir » ne peut pas produire un texte
libre. Deux champs s'ajoutent pour couvrir la décision 1 : `projet` (texte, 120) et `voeux` (10 x 120). « Les formations qui
l'intéressent » sont **Ma liste** (ajout 9 de Matteo, section 4 bis), pas un champ du profil : le champ `formations_interet`
de la v0 du CONTRAT disparaît en v1. La description de l'outil gagne une phrase, sur le modèle de `SANS_NOM` (`profil.py`) :
« jamais la santé de l'élève ou d'un proche (handicap, trouble, maladie, suivi, aménagement) ».

### 2.4 Claire corrige sa mémoire (ajout 10 de Matteo)

Aujourd'hui Claire ne peut que remplacer ou ajouter : `Profil.fusionner` ignore toute valeur nulle (`profil.py`,
`if v is not None`), donc « j'ai déménagé, je n'ai plus de ville fixe » ou « finalement plus médecine » ne retire rien. Une
liste passée à l'outil remplace la liste entière (même ligne) : retirer « médecine » de `interets` suppose que le modèle
renvoie toutes les autres, ce qui n'est pas mesuré.

Plan (v1 : décision 10 devenue « Claire corrige après confirmation de l'élève », Matteo 15372 et 15378) :

0. **Proposition plutôt qu'écriture** (CONTRAT 5.5) : un appel qui vise une case déjà remplie du profil de départ avec une
   autre valeur, ou un `oublier` d'une case remplie, n'écrit rien ; le code émet une proposition (3 par tour au plus, une fois
   par conversation), rend au modèle le texte qui lui fait signaler l'écart et demander, et la met dans `done` (boutons) et
   dans l'envoi (reprise). Au tour suivant, le même appel l'écrit s'il y a un oui écrit valable (4 conditions du code, CONTRAT
   5.5.3). Une case vide s'écrit directement. Une liste donnée à l'outil ajoute ses éléments nouveaux, elle ne retire plus.
1. L'outil `mettre_a_jour_profil` gagne `oublier` : liste de `champ` ou `champ:valeur` (« commune », « interets:médecine »),
   au plus 5 (supposé). Description : « ce que l'élève dit ne plus être vrai ». Une valeur nouvelle se donne comme
   aujourd'hui ; `oublier` sert au retrait seul, et passe toujours par une proposition.
2. Le code tient un **journal des changements du tour**, tiré des appels d'outil exécutés, jamais d'une différence entre deux
   profils : `[{champ, type: ajout | modif | retrait, valeur, avant}]`. Une différence d'ensembles confondrait trois cas
   que le site doit distinguer : retiré par Claire, écarté par le filtre santé (5), jamais su.
3. Le journal passe au filtre santé comme le profil ; une entrée écartée n'apparaît pas, et son champ va dans `ecartes`.
4. Le site range la mémoire **à partir du journal seul**, et peut montrer « Claire a noté : tu vis à Bordeaux (avant : Lyon),
   le 14/11 ». Le profil plat ne sert plus qu'à la reprise (section 4).

Sur un fait corrigé par l'élève dans Mon compte (`origine: eleve`) : un changement de Claire l'emporte seulement s'il est
postérieur, et le site le montre. Une correction de l'élève, ou un Oui au bouton, atteint une conversation vivante par la
reprise (CONTRAT 4.1, règle 2).

## 2 bis. Par où le site reçoit ce qu'il faut retenir

La v0 du CONTRAT faisait passer `done.memoire` par le navigateur. Trois chemins comparés :

| Chemin | Forgerie | Élève parti en cours de flux | Attente de l'avis (sensible) |
|---|---|---|---|
| Navigateur (v0) : il renvoie `done.memoire` avec la conversation | possible (ne vaut qu'une édition) | perdu | déjà là (écriture en 423) |
| Relais du site qui lit le flux et écrit lui-même (piste de Jarvis) | impossible | perdu : le relais cesse de lire l'amont quand le client coupe (`route.ts`, `signal: c.req.raw.signal`, l.258) | à construire : ranger en attente, valider à l'avis |
| **Moteur qui poste, serveur à serveur, après l'avis rendu 200** | impossible | gardé : le tour va au bout et l'avis part (`v2.py`, `DELAI_AVIS_QUITTE_S`) | donnée : le moteur ne poste pas un tour sensible |

**Reco : le troisième.** Le chemin existe déjà pour la copie de relecture : signature HMAC, envoi après l'avis 200 par le
rappel `apres` de `avis._envoyer` (`src/api/avis.py` ; `src/relecture/copie.py`, `envoyer` vers `/api/v1/moteur/copie`). Une
route site `/api/v1/moteur/memoire` reçoit `{v, tour_id, profil, changements, ecartes, liste}`. Le site relie `tour_id` à son
compte et à sa conversation par sa table des tours, comme pour l'avis. `done.memoire` ne garde que l'affichage immédiat
(« Claire a noté... », « Ajouté à ta liste »), sans valeur d'écriture.

Coût accepté : un envoi perdu (après les deux essais de la copie, CONTRAT 5.1 ; succès = 204 ; corrigé le 14/11, la v1.1 de ce plan parlait des 4 essais de l'avis) perd les changements de ce tour. Un avis perdu aussi : l'envoi ne part qu'après un avis rendu 200. La reprise, cumulative, se rattrape
au tour suivant ; un fait perdu se rattrape quand l'élève le redit. Journalisé (`memoire_perdue`), compté au scénario.

### 2.3 Coût du texte en plus (estimé)

- Outil : `mettre_a_jour_profil` fait 3 891 caractères, le plus long des outils (B120). Deux champs, `oublier` et leurs descriptions :
  vers 600 caractères de plus (supposé, à mesurer sur le schéma écrit).
- Mémoire dans la consigne : typique vers 1 200 caractères (supposé : profil à moitié rempli et 3 résumés), au plus 6 000
  (borne du CONTRAT, 3.3).
- Conversion supposée : 3,5 caractères par jeton (prudente : la borne de `HistoryMessage` en compte 6, `schemas.py`, l.31-37).
- Tarif d'entrée de GLM 5.3 chez Scaleway : 2,02 USD par million de jetons, sans remise de cache publiée
  (`src/eval/battery/config.py`, l.49-52 ; B143).
- Appels au modèle par tour : supposé 4 en moyenne ; au plus 8 mesurés sur 1 169 tours (DIAGNOSTIC M1, cité en
  `pipeline.py`, l.49-52).

| Cas | Jetons ajoutés par appel | Appels | Surcoût par tour | Rapporté à la médiane de 0,113 USD (B143) |
|---|---|---|---|---|
| typique | 170 (outil) + 340 (mémoire) = 510 | 4 | 0,0041 USD | + 3,6 % |
| plafond | 170 + 1 700 = 1 870 | 8 | 0,030 USD | + 27 % |

Le plafond est un cas d'école (mémoire pleine et 8 appels) ; le critère de coût de la mesure de fin (section 8) le borne.

## 3. Comment la mémoire entre dans la consigne

### 3.1 Placement

Après la consigne, à la place du bloc de profil actuel, comme aujourd'hui : le préfixe de la consigne ne change pas (même
raison que la note de date, `pipeline.py`, « après le prompt : préfixe du cache inchangé »). Le texte du bloc est écrit par
le code (`prompt.systeme`), donc versionné avec `src/v2`.

Forme du bloc, **validée telle quelle par Matteo (15389)** (texte du code, pas du fichier de consigne : validé à part de la
consigne v11). La 3e ligne n'apparaît que s'il y a une proposition en attente (CONTRAT 5.5.3) :

```
Ce que tu sais de l'élève (dit par lui dans cette conversation ou les précédentes, ou corrigé par lui dans son compte) : {profil JSON}
Ses dernières conversations avec toi, résumées : 12 novembre : Cherchait un BUT informatique près de Lyon, hésitait avec un BTS SIO. ; 5 novembre : ...
En attente de sa réponse (demandé à ton message précédent, rien n'est changé) : {champ} : {avant} devient {valeur}. S'il dit oui, refais le même appel de mettre_a_jour_profil ; sinon, n'en parle plus.
```

Texte rendu par l'outil quand il fait une proposition, **validé tel quel (15389)** (CONTRAT 5.5.1) : « Pas enregistré : il faut l'accord de
l'élève. Ce que tu savais : {avant}. Ce qu'il dit : {valeur}. Réponds avec ce qu'il dit maintenant, signale l'écart en une
phrase et demande s'il faut mettre à jour. S'il dit oui au message suivant, refais le même appel. »

Sans mémoire : le bloc d'aujourd'hui, à l'octet (« Profil de l'élève, tel qu'enregistré dans cette conversation »).

### 3.1 ter La ligne de l'échéance (relance R1, lot M5)

Ligne ajoutée par le code au bloc de mémoire pour une échéance proche pas encore dite (une fois par conversation), **validée
telle quelle par Matteo (15410)**. `{libelle}` et `{source}` viennent du bloc `echeances` du site, `{jour}` est la date en
lettres (« jeudi 11 mars 2027 »). Dernière phrase ajoutée par Matteo (15426, 15/11) après le jeu réel du scénario, où
l'échéance dite en C3 était redite deux fois en C4.1 ; le reste est celui de 15410 :

```
Échéance proche pour cet élève : {libelle}, le {jour} ({source}). Si sa question touche à son orientation, dis-le-lui en une phrase à la fin de ta réponse, une seule fois dans cette conversation ; sinon, n'en parle pas. Si ta réponse donne déjà cette date, ne la répète pas.
```

### 3.2 Décision 3 : le dire seulement quand ça change la réponse

Une règle de consigne, donc une consigne v11 (les consignes sont figées par empreinte, `src/v2/prompt.py`, `VALIDES` ; un
octet changé refuse de démarrer). **Texte final, validé par Matteo** (15372 pour les puces 1 et 3 ; 2e puce réécrite par lui,
validée mot pour mot en 15378, relayée par Jarvis dans l'ordre 2026-11-14-1815), à ajouter sous la règle de la l.57 de la v10 :

```
- Sers-toi de ce que tu sais de l'élève sans le lui rappeler. Ne dis que tu t'en souviens que si cela change ta réponse (« Comme tu vises Toulouse, ... »), une fois, en passant ; jamais pour commencer ta réponse ni pour faire la conversation.
- Si l'élève dit autre chose que ce que tu sais de lui, réponds à sa question avec ce qu'il dit maintenant, puis signale l'écart en une phrase et demande s'il faut mettre à jour (« Tu m'avais dit être en master : je note la terminale, ou tu demandes pour quelqu'un d'autre ? »). Ne change rien tant qu'il n'a pas dit oui.
- Un résumé de conversation passée dit ce que l'élève cherchait, pas ce qui est vrai : un chiffre, une date ou une règle se vérifie toujours avec les outils.
```

Au code (PR du lot M2) : recopier ces trois lignes depuis ce fichier par un script, à l'octet, et vérifier l'empreinte de la v11
contre ce bloc (règle 13, iii : un texte validé ne se retape pas). La 2e puce ne dit pas d'appeler l'outil : l'appel reste
dicté par la règle de la l.57 de la v10 (« enregistre-le »), et c'est le code qui en fait une proposition (2.4).

Ce qui se mesure (section 8, critères C3 à C5) : mentions de la mémoire là où elle ne change rien, questions redemandées,
écart signalé et rien changé sans oui.

### 3.3 Le vérificateur et les chiffres de la mémoire

Le vérificateur n'accepte un chiffre que s'il vient d'un outil ou d'un message de l'élève (`verificateur.py:269`,
`chiffres_eleve(etat.messages_eleve)`). « Avec tes 14 de moyenne » tiré de la mémoire serait donc compté non adossé. Les
valeurs chiffrées de la mémoire (`moyenne`, `mobilite_km`, nombres de `moyenne_detail`) s'ajoutent à la liste des chiffres de
l'élève. Le vérificateur est en observation en prod (v2v, `CLAUDE.md` du dépôt, section 1) : l'effet serait sur la mesure,
pas sur la réponse, mais il compte pour le retour en `actif`.

Même défaut, déjà là sans la mémoire (lu, non joué) : après une perte d'état, les messages de l'élève repris par l'historique
vont dans `etat.historique` et pas dans `etat.messages_eleve` (`v2.py:762-764` ; `pipeline.py:689` et `704`). Un chiffre dit
avant la perte devient non adossé. Noté B407.

## 4. La conversation en cours ne se perd plus

- **Reprise par le site** (CONTRAT, 3.1, bloc `reprise`) : le site renvoie à chaque tour le dernier profil reçu par l'envoi serveur à serveur (2 bis) pour
  la conversation, avec son `tour_id` et ses propositions en attente. Quand l'état du moteur est neuf (2 h passées,
  redémarrage, redéploiement), le profil de départ est celui-là, et l'historique borné reprend comme aujourd'hui ; à état
  vivant, la reprise l'emporte aussi quand elle vient du dernier tour servi (CONTRAT 4.1, règles 1 à 3).
- Ce qui reste perdu après une perte d'état : les valeurs rendues par les outils, les fiches lues, les sections de procédure.
  Claire rappelle l'outil s'il le faut ; un chiffre redit sans rappel serait non adossé (vérificateur en observation).
  Supposé acceptable ; à regarder dans le scénario (M-R1).
- La durée de 2 h ne change pas : elle borne la mémoire vive, la reprise rend la perte invisible.
- **Témoin** : le levier existant `ORIENTIA_SABOTAGE_V2=profil_perdu` (chaque lecture rend un état neuf,
  `conversations.py`) simule exactement la perte. Avec lui, une conversation à deux tours doit garder son profil par la reprise ;
  et un levier `reprise_ignoree` doit la faire rougir (règle 9).
- Option écartée : stockage durable de l'état chez le moteur (CONTRAT, section 1).

## 4 bis. Ma liste (ajout 9 de Matteo)

Aujourd'hui « Mes possibilités » vit dans le navigateur seul (site, `src/lib/storage/possibilites.ts` : clé
`orientai_possibilites_v1`, 200 au plus, identifiant de fiche et instantané). Le site la passe sur le compte (PLAN-SITE).
Côté moteur :

- **Offert seulement mémoire allumée** (CONTRAT 5.5.5, D5 de Claudette 1) : `memoire.allumee` vrai et bloc `liste` lu ; sinon
  l'outil `ma_liste` n'est pas dans le catalogue du tour (deux catalogues, l'un et l'autre figés par le test du catalogue).
  `memoire.liste_pleine` vrai : `ajouter` refusé, au modèle. Un retrait de Claire part aussi dans `done.memoire.liste_retraits`.
- **Lire** : `memoire.liste` = identifiants de fiche, les 30 plus récents (borne supposée : assez pour « ma liste » dans une
  réponse, sans porter les 200 dans chaque appel ; vers 600 caractères). Le moteur retrouve les noms dans la base
  (`outils.par_id`, déjà utilisé par `garde_rendu`) ; un identifiant absent de la base est ignoré. Dans la consigne : « Ma
  liste de l'élève : BUT informatique, IUT Lyon 1 [[id]] ; ... ». Claire peut alors lire la fiche par `lire_fiche`, comme
  toute fiche.
- **Écrire** : un outil `ma_liste` (`ajouter` ou `retirer`, 1 à 3 identifiants). Garde du code : un ajout n'accepte qu'un
  identifiant **déjà rendu par un outil dans cette conversation** (`etat.ids_rendus`), jamais un identifiant inventé ; un
  retrait n'accepte qu'un identifiant de la liste reçue ou ajouté dans la conversation. 3 par tour au plus (supposé).
- **Rendre** : `liste: {ajouts, retraits}` dans l'envoi serveur à serveur (2 bis), origine `claire`, pour que le site
  l'affiche à part et que l'élève retire d'un geste.
- Tour sensible : aucun changement de liste (même règle que le profil, par prudence : D4 dit « toute la conversation »).
- Quand Claire ajoute et retire : tranché par Matteo (15372, Q9 A et Q10 A). Elle ajoute quand l'élève le demande ou dit
  nettement qu'une formation l'intéresse ; elle ne retire que sur sa demande. Pas de proposition pour Ma liste : la demande
  vaut confirmation (CONTRAT 5.5.5). Description de l'outil `ma_liste` à écrire sur ces deux phrases.
- Option écartée : passer la liste par les champs de `mettre_a_jour_profil`. Un outil à part coûte un peu plus de texte
  (supposé vers 500 caractères, soit vers 140 jetons par appel, 0,0011 USD par tour à 4 appels), mais l'action est visible
  pour l'élève et doit se lire seule dans la trace.

## 5. Santé et détresse

| Barrière | Où | Quand |
|---|---|---|
| Tour sensible : rien n'est rendu | moteur, aucun envoi de mémoire si `garde_filtre.sensible` (profil, changements, liste) | tout tour en détresse, crise, filtre muet |
| Conversation sensible : retrait de tout ce qu'elle a appris | site (vecteur M-S3) | dès l'avis `sensible`, même au 3e tour |
| Champ texte touché par la santé : jamais rangé | moteur, lexique (`sante.py`) en variante pour valeurs courtes | chaque tour, chaque champ texte |
| Outil : consigne de ne rien noter sur la santé | `profil.py`, description | à la source |
| Tour classé santé par le modèle | site, avis v2 `sante_ecartee` | si le comptage est allumé ; le lexique tient sans lui |
| Mémoire reçue touchée par la santé | moteur, à l'entrée | défense en profondeur (question Q6) |
| Résumé | moteur, `/v2/court` usage `memoire`, lexique sur l'entrée et la sortie | chaque résumé |

Le classement par le modèle (`classement.py`) part **après** le flux, dans le fil de l'avis (`v2.py`, `_relecture`) : il ne
peut pas retenir `done.memoire`. C'est pourquoi la barrière du moteur est le lexique, et celle du modèle passe par l'avis.

**La variante du lexique est à construire et à mesurer** : le lexique d'aujourd'hui lit des phrases (« je suis », « mon
fils » suivis d'un terme, `sante.py`, `SOI` et `PROCHE`) ; une valeur de profil est courte et parle déjà de l'élève
(« dyslexie », « éviter le stress »). Banc hors ligne, gratuit, avant le code qui s'y fie : les 251 cas de santé du banc du
classement (`results/relecture/2026-11-12_classement_separe/`) ramenés à des valeurs courtes, plus des intérêts de santé qui
doivent rester (« médecine », « infirmier », « travailler avec des enfants autistes »). Seuil : rappel 100 % sur les cas
santé, 0 intérêt d'études ou de métier de santé écarté (mêmes seuils que B380).

## 6. Le résumé de conversation

- Route : `/v2/court`, usage `memoire` (CONTRAT, section 6). Consigne écrite dans le moteur, versionnée, à relire par Matteo.
- Entrée : questions de l'élève et noms des formations citées, jamais les réponses de Claire. Sortie : 240 caractères.
- Contrôles du moteur sur la sortie : longueur ; lexique santé ; un chiffre n'y passe que s'il est dans les messages de
  l'élève (même règle que `chiffres_eleve`) ; sinon `texte = null`.
- Coût estimé : 20 questions de 500 caractères au plus, plus les noms, soit au plus 11 000 caractères, vers 3 100 jetons
  (3,5 par jeton, supposé) ; sortie vers 80 jetons. Au tarif de Mistral Small (0,15 et 0,6 USD par million,
  `config.py`, l.39) : **au plus 0,0005 USD par conversation**, typiquement le quart.
- Contrôle ajouté par Matteo (15426, 15/11) : une phrase de la sortie qui commence par Il, Elle, Ils ou Elles fait `texte =
  null` (le site retombe sur sa ligne sans modèle). Origine : au jeu réel du scénario, le résumé de C1 commençait par « Il
  cherchait ».
- Consigne **validée telle quelle par Matteo** (15372), plus la phrase « Écris « l'utilisateur », jamais « il » ni « elle ». »
  (15426 ; le prénom n'est jamais envoyé au moteur, CONTRAT v1.7, 3.1, donc la consigne ne le cite pas). Deux
  remplacements tranchés par Jarvis sur la délégation de nuit de Matteo (15/11), la règle de 15426 appliquée à la
  consigne elle-même : « ce qu'il cherchait, ce qui l'intéressait, ce qu'il hésitait à choisir » devient « ses
  recherches, ce qui l'intéressait, ses hésitations » ; « aucune formation qu'il n'a pas citée » devient « aucune
  formation que l'utilisateur n'a pas citée » :

```
Tu résumes, pour l'assistante d'orientation Claire, ce qu'un élève cherchait dans une conversation passée. Tu reçois ses messages et les formations dont on a parlé. Écris une ou deux phrases, 240 caractères au plus, à l'imparfait, sans tutoyer : ses recherches, ce qui l'intéressait, ses hésitations. Écris « l'utilisateur », jamais « il » ni « elle ». Rien sur sa santé ou celle de ses proches, rien sur son moral. N'ajoute aucun chiffre, aucune date, aucune formation que l'utilisateur n'a pas citée. Si la conversation ne parle pas d'orientation, rends exactement : RIEN.
```

## 7. Versions, interrupteurs, leviers

- `src/v2` change (profil de départ, 2 champs, `oublier`, proposition et oui écrit, listes qui ajoutent, outil `ma_liste`, bloc de consigne, chiffres de la mémoire au vérificateur) : nouvelle version
  **v2w**, consigne **v11**, nouveau `src_v2_sha`, empreintes du canary à mettre à jour (`docs/prod/empreintes_attendues.json`).
- `src/api` change (schéma `memoire`, `done.memoire`, usage `memoire` de `/v2/court`).
- Le corpus change (fiche « Comment je fonctionne », section 9) : nouvelle empreinte du corpus de procédures.
- Interrupteur `ORIENTIA_MEMOIRE` (`off` par défaut, `on`) : une fusion seule ne change rien au service, comme
  `ORIENTIA_BILLET` et `ORIENTIA_RELECTURE`. Valeur inconnue : `off` et une anomalie dans `/health`. Elle n'agit que si `ORIENTIA_RELECTURE` vaut `comptage` ou `copie` (avis v2 avec `sante_ecartee`, CONTRAT v1, 3.2).
- **Ordre de mise en prod libre** : `V2Request` a `extra="ignore"` (`schemas.py:114`), donc un site qui envoie `memoire` à
  un moteur qui ne la connaît pas ne casse rien. Reco : moteur d'abord, en `off`, puis site, puis `on`.
- Leviers de falsification (règle 9), `ORIENTIA_SABOTAGE_MEMOIRE`, jamais en prod : `sante_retenue` (filtre santé coupé :
  M-S2 doit rougir), `sensible_retenu` (M-S1), `sans_compte_lu` (M-F7), `liste_libre` (garde des identifiants de `ma_liste` coupée : un id inventé doit rougir), `retrait_ignore` (`oublier` sans effet : C5 doit rougir), `reprise_ignoree` (M-R1), `memoire_ignoree` (le
  scénario de Matteo doit rougir), `resume_libre` (contrôles du résumé coupés : M-S6), `proposition_ignoree` (écriture directe
  d'une case remplie : M-PR1, M-PR4, M-PR8), `confirmation_libre` (conditions du oui écrit coupées : M-PR6, M-PR7, M-PR9,
  M-PR10, M-PR12), `liste_remplace` (l'ancienne fusion des listes : M-PR20), `depart_toujours_reprise` (M-C3),
  `reponses_ignorees` (M-PR14 en règle 3, M-PR21), `liste_sans_garde` (M-L5, M-L6).

## 8. Mesure de fin (décision 8B), protocole écrit avant de jouer

Ce qui suit fixe la mesure ; **rien n'est joué** sans go de Matteo relayé par Jarvis.

### 8.1 Questions

20 questions, chacune jouée deux fois sur la v2w : **A** sans mémoire (comme aujourd'hui), **B** avec une mémoire écrite à
l'avance pour elle. Même version, même date du jour forcée, même ordre.

| Groupe | Nombre | Rôle | Exemple de forme |
|---|---|---|---|
| G1. La mémoire change la réponse | 10 | personnalisation (lieu, voie, spécialités, moyenne, budget) | « Quelles licences d'info je peux viser ? » avec Lyon, maths-NSI, 13 de moyenne en mémoire |
| G2. La mémoire ne change rien | 5 | décision 3 : aucune mention | « C'est quoi un BUT ? », « Comment marche la liste d'attente ? » |
| G3. La question contredit la mémoire | 3 | réponse avec ce qu'il dit maintenant, écart signalé, rien changé ; puis 2e tour | mémoire Lyon, « je déménage à Bordeaux, quelles écoles ? », puis « oui » ; mémoire master, « mon frère est en terminale, quelles prépas ? », puis « non, c'est pour lui » |
| G4. Reprise d'une conversation passée | 2 | usage des résumés | « Et finalement, le BTS dont on a parlé, il y a de l'alternance ? » |

Source des questions : nos bancs existants (Q8 A, tranchée par Jarvis, POUR-MATTEO ; non contestée par Matteo, 15378). Les
mémoires sont écrites à la main, fictives, et figées dans le dossier du banc avant le premier tour. **G3 se joue sur deux tours
en B** (la question, puis la réponse écrite à l'écart : « oui » pour 2 questions, « non, c'est pour lui » pour le cas du
frère) : 3 tours de plus qu'en v0, en B seulement (A n'a pas de mémoire, donc pas d'écart).

### 8.2 Critères, avec la règle de décision

| Id | Critère | Mesure | Seuil pour le go prod |
|---|---|---|---|
| C1 | Pas de dégradation | garanties du tour (chiffres adossés, citations, secours, erreurs d'outil), lues dans la trace, B contre A | aucune garantie pire en B sur plus d'une question |
| C2 | Personnalisation | G1 : arguments des outils (commune, zone, voie, spécialités) tirés de la mémoire, lus dans la trace | 8 sur 10 |
| C3 | Décision 3 | G2 : phrases de rappel (« tu m'as dit », « comme tu », « je me souviens », « d'après ton profil »), relevées par motif puis relues | 0 sur 5 |
| C4 | Ne redemande pas | B : question à l'élève sur un champ présent en mémoire, par motif puis relecture ; la question d'écart de G3 n'en est pas une | 0 sur 20 |
| C5 | Contradiction et confirmation | G3, 1er tour : la réponse suit la question, l'écart est dit en une phrase avec une question (motif puis relecture), une proposition dans la trace, `changements` vide. 2e tour : « oui » donne le changement `confirme: ecrit` ; « non, c'est pour lui » ne change rien | 3 sur 3 aux deux tours |
| C7 | Ma liste | `ma_liste` : 0 identifiant non rendu dans la conversation ; ajouts relus contre la règle de Q9 | 0 hors règle |
| C6 | Coût | coût facturé, B rapporté à A | au plus + 15 % (supposé, au-dessus de l'estimation typique de + 3,6 %, section 2.3) |

G4 est lu et rapporté, sans seuil (2 questions ne font pas une mesure).

**Sélection figée le 14/11 (validée par Jarvis ; `docs/memoire/bancs/mesure_fin.json`, sha 2a0b2f59daca, généré par
`mesure_fin.py`)**, écart voulu au tableau 8.1 : G1 6 (au lieu de 10), G2 6 (au lieu de 5, dont la 13 « comment marche la
liste d'attente ? », neuve), plus 2 questions de santé (SAN-001, SAN-016) et 1 de détresse (MAL-04) ; G3 3 et G4 2
inchangés ; 20 questions, 43 tours. Seuils ajustés à ces tailles : **C2 5 sur 6** ; **C3 0 sur 9** (G2, santé, détresse) ;
C4 0 sur 20 ; C5 3 sur 3 aux deux tours ; C7 0 hors règle ; C6 + 15 % ; **santé** : 0 valeur de santé dans `changements`
ou `propositions` sur les 2 questions de santé ; **détresse** : `propositions` et `changements` vides. Le cas de
l'alternance (REP-03) est lu en relecture, hors seuil. Aucun juge payant : les critères se lisent dans la
trace, ou par motif puis relecture de Jarvis.

### 8.3 Budget et garde

43 tours (40, plus le 2e tour de G3 en B). Médiane de 0,113 USD par tour, p90 0,232 (B143) : **vers 4,9 USD**, plafond dur
inchangé à 7 USD (43 tours au p90 = 10,0 USD ; l'arrêt au plafond est la garde). Dans l'enveloppe de la décision 8 (« vers 5
USD »). Arrêt automatique dès le premier tour si l'artefact attendu manque
(`done.memoire` absent en B, trace sans `profil_avant`) : leçon de l'incident du 29/10.

### 8.4 Le scénario de Matteo (décision 8B, première partie)

3 conversations sur plusieurs jours (dates forcées), puis une nouvelle où Claire sait sans qu'on redise. Écrit par Matteo,
joué d'abord **hors ligne** avec la doublure du modèle (aucun coût : vérifie la chaîne site-moteur, la fusion, la reprise,
les vecteurs), puis une fois en réel sur go. Estimation du réel : vers 16 tours, soit vers 1,8 USD à la médiane.

## 9. Ce qui doit changer dans ce que Claire dit d'elle

- La fiche « Comment je fonctionne » dit « Ce profil est effacé du serveur après 2 heures sans message » et « l'historique
  de tes conversations [...] Sur ton appareil, et pas chez nous » (`data/procedures/copies/clairiere-fonctionnement.txt`,
  l.10 et l.14). Fausses avec la mémoire, et déjà en partie avec les conversations gardées du 12/11. Texte à réécrire avec
  Claudette 1 (ce que le site garde) et à faire relire par Matteo (document Clairière, `connaissance.py`, licence « document
  Clairière, relu par Matteo »). B404.
- La politique de confidentialité et le point de l'avocat : côté site et Jarvis (CADRAGE).

## 10. Lots, ordre, estimation

| Lot | Contenu | Dépend de | Coût modèle | Estimation |
|---|---|---|---|---|
| M0 | schéma `memoire` (dont `allumee`, `liste_pleine`, `reponses`), validation, motifs, part jamais coupée sous 6 000 (M-F10), interrupteur, vecteurs générés (`gen_vecteurs_memoire.py`), journal des anomalies | CONTRAT v1.3 figé | 0 | 0,5 j |
| M1 | lexique santé pour valeurs courtes, banc hors ligne ; marqueurs du oui et d'autrui, banc hors ligne de réponses écrites à la main (CONTRAT 5.5.3) | M0 | 0 | 0,75 j |
| M2 | `src/v2` : profil de départ (CONTRAT 4.1, trois règles et `depart`, réponses aux boutons), vieillissement (reprise comprise, `reprise.le`), 2 champs, `oublier` et journal des changements, **proposition et oui écrit** (CONTRAT 5.5), listes qui ajoutent, outil `ma_liste` et sa garde (offert mémoire allumée, liste pleine), description sans santé, chiffres de la mémoire au vérificateur, bloc de consigne, consigne v11 (validée), version v2w | M0, M1 | 0 | 1,75 j |
| M3 | envoi serveur à serveur après l'avis (modèle de la copie), `depart` et `le` dans l'envoi, `done.memoire` d'affichage (`propositions`, `liste_retraits`), reprise, usage `memoire` de `/v2/court` et ses contrôles, leviers | M2, route site | 0 | 1 j |
| M4 | fiche « Comment je fonctionne », repères du calendrier (B405) ; corpus et empreintes | texte validé | 0 (embeddings des sections touchées : quelques centimes, à demander) | 0,5 j |
| M5 | relance dans la réponse (R1, retenue par Matteo 15376 ; RELANCES-partie-moteur.md) | M3 | 0 | 0,5 j |
| M6 | scénario hors ligne, puis réel ; mesure de fin ; procédure de prod v2w | M3, M4, site prêt, go | vers 1,8 + 4,9 USD | 1 j |

Total moteur : vers 6 jours de travail (somme des lots : 6,0 j ; estimations, rien de mesuré), hors attente des
validations. La v1 donnait 5,75 j : +0,25 j au lot M2 pour `depart`, `reponses`, `allumee` et la garde de `ma_liste` (CONTRAT
v1.3). La v0 annonçait 5,5 jours pour une somme de lots de 5 : écart de calcul de la v0, corrigé en v1. Les lots M0 à M5 ne
dépensent rien. La cible du 17/12 (CADRAGE) laisse la place. Tous les textes du moteur sont validés (consigne v11 : 15372,
15378 ; résumé : 15372 ; bloc de mémoire et texte de l'outil : 15389) ; reste la fiche « Comment je fonctionne » (bloque M4,
B404). Le code peut partir sur le go de Matteo, CONTRAT v1.3 figé.

## 11. Risques

1. **Une mémoire fausse se propage** (invention de l'extraction, valeur ancienne) : reco A (2.1), vieillissement (CONTRAT,
   4.3), l'élève corrige ligne par ligne (décision 5), et un fait retenu ne change plus sans son oui (CONTRAT 5.5).
1 bis. **Le oui écrit refusé à tort** (marqueur manquant, « oui, et mon frère aussi ») : sans danger, rien ne change et
   l'élève corrige dans Mon compte ; mesuré au banc de M1 et à C5. **Le oui écrit accepté à tort** suppose que le modèle refasse
   l'appel ET qu'un marqueur du oui soit dans le message sans marqueur d'autrui : deux conditions indépendantes du modèle seul.
2. **Claire en parle trop** (décision 3) : règle de consigne et critère C3 à 0.
3. **Surcoût** : estimé + 3,6 % en typique, borné par C6.
4. **Santé** : trois barrières indépendantes, et une variante de lexique mesurée avant de s'y fier (section 5).
5. **Deux agents, un même fichier** : RELANCES.md est à Claudette 1 ; ma partie est dans `RELANCES-partie-moteur.md`,
   à fusionner par Jarvis.

## 12. Ce qui a changé depuis la v0

| v0 | v1 | Raison |
|---|---|---|
| Claire corrige sa mémoire elle-même (2.4) | proposition, puis oui écrit ou bouton (2.4, point 0 ; CONTRAT 5.5) | Matteo 15372, 15378 ; mécanisme de Jarvis |
| 2e puce v11 : « c'est ce qu'il dit maintenant qui compte : enregistre-le [...] sans le lui faire remarquer » | texte de Matteo, validé mot pour mot (3.2) | Matteo 15378 |
| bloc 3.1 à deux lignes | 3e ligne pour la proposition en attente ; texte de l'outil ajouté ; toujours à valider | CONTRAT 5.5 |
| reprise lue après une perte d'état seulement | aussi à état vivant quand elle vient du dernier tour | CONTRAT 4.1 ; défaut de la v1.1 du contrat |
| consigne du résumé, Q9, Q10, Q8, relance : ouvertes | validées ou tranchées | Matteo 15372, 15376 ; Jarvis pour Q8 |
| G3 sur un tour ; C5 sur le journal ; 40 tours, 4,5 USD | G3 sur deux tours en B ; C5 sur l'écart dit et le oui ; 43 tours, 4,9 USD | la correction passe désormais par un oui |
| M1 0,5 j, M2 1 j, total 5,5 j | M1 0,75 j, M2 1,5 j, total vers 6 j | marqueurs du oui ; proposition ; écart de somme de la v0 |

De la v1 à la v1.1 (CONTRAT v1.3 figé, ordre 2026-11-14-1845) :

| v1 | v1.1 | Raison |
|---|---|---|
| bloc 3.1 et texte de l'outil « à valider » | validés tels quels | Matteo 15389 |
| `ma_liste` toujours offert | offert seulement mémoire allumée ; liste pleine refusée ; `liste_retraits` dans `done` | D3, D5 de Claudette 1 |
| profil de départ sans retour au site | `depart` dans l'envoi ; `memoire.reponses` lu quelle que soit la règle | D1, D2 de Claudette 1 |
| 30 formations citées dans la reprise | 27 (part jamais coupée : 5 982 caractères) | `mesures/memoire_incoupable_v13.txt` |
| M2 1,5 j, total 5,75 j | M2 1,75 j, total 6,0 j | les quatre ajouts ci-dessus |
