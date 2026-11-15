# Relecture du CONTRAT v1.2, côté site (Claudette 1, 14/11/2026, soir)

Ordre 2026-11-14-1830. `CONTRAT.md` v1.2 de Claudette 2 lu en entier (670 lignes), non modifié. Code lu dans une copie jetable :
site `origin/main` 3e24542 (revérifié le 14/11 au soir : `origin/main` n'a pas bougé), moteur `origin/main` f33b71b8 pour
l'heure de l'avis. Décisions : `CADRAGE.md`, « Réponses de Matteo » (15372, 15376, 15378). Mon plan aligné : `PLAN-SITE.md` v3.

En bref : **le v1.2 est bon pour figer sous deux corrections** (D1 et D2 ci-dessous) **et trois ajouts de forme** (D3 à D5).
Trois défauts sont côté site et je les prends dans mon plan sans rien demander au contrat (S1 à S3).

## 1. Ce que j'accepte tel quel

| Section ou vecteur | En une ligne |
|---|---|
| 3.1, `compte`, `profil`, `liste`, `resumes`, `echeances` non envoyés mémoire éteinte, `reprise` envoyée | accepté, sauf la phrase sur la liste au rallumage (D4) |
| 3.3, bornes, 3 propositions, ordre de coupe, reprise jamais coupée | accepté ; la mesure 5 814 avec 3 propositions (`mesures/reprise_max_v12.txt`) me suffit |
| 4, « une liste donnée à l'outil ajoute » | accepté. Rien ne change côté site : je reçois déjà une entrée de `changements` par élément |
| 4.1, règles 1 à 4 | accepté pour le moteur ; la livraison des corrections au moteur a un trou, voir D1 |
| 4.3, 4.4 | acceptés, inchangés depuis la v1.1 |
| 5.1, 5.2 | acceptés ; un champ à ajouter (D1) |
| 5.3 | accepté ; un champ à ajouter (D3) |
| 5.4, réception | accepté ; les points que j'y ajoute sont dans mon plan (section 6) |
| 5.4, mémoire éteinte : la reprise se range, `changements` et `liste` ignorés | **accepté, mon plan v2 avait tort** (sa réception, point 4, refusait tout l'envoi). Aligné en v3 |
| 5.5.1 à 5.5.3 | acceptés (moteur) |
| 5.5.4, points 1 à 6 | acceptés, avec trois précisions de forme (section 3) |
| 5.5.5, Ma liste sans proposition | accepté ; il manque le retrait dans `done` (D3) |
| 7, santé et détresse | accepté |
| M-PR12 | accepté, avec un code de refus final distinct de 409 (section 3, point 2) |
| M-PR13 | accepté |
| M-PR14 | accepté ; tient en règles 1 et 2, pas en règle 3 (D2) |
| M-PR15 | accepté ; **il rougirait aujourd'hui** sans code neuf du site (S1) |
| M-PR16 | accepté ; tient avec la forme rangée de mon plan v3 (section 6) |
| M-PR18 | accepté ; « dernier tour » défini sur la table des tours (section 3, point 3) |
| M-E4 | accepté (v1.2) |

## 2. Désaccords et ajouts au contrat

### D1. Une correction de l'élève peut ne jamais atteindre une conversation en cours (4.1 règle 3, 4.2)

4.2 dit : le site applique à la reprise « tout élément d'origine `eleve` daté après `reprise.le` ». 4.1, règle 3, dit qu'une
correction faite pendant que l'envoi du dernier tour n'est pas arrivé « arrive au tour suivant (un tour de retard, au pire) ».
**Ce n'est pas vrai**, et le défaut dure tant que la conversation dure. Cas pas à pas :

1. Tour N servi ; son envoi signé est perdu après les essais (`memoire_perdue`, 5.1 : le contrat l'accepte).
2. L'élève corrige sa ville dans Mon compte à l'heure `d` (Lyon devient Paris), puis pose la question N+1 à `t1 > d`.
3. Le site envoie la reprise de N-1 (la plus récente qu'il a), corrigée Paris, car `d` est après le `le` de N-1. Mais N-1 n'est
   pas le dernier tour servi : le moteur suit la règle 3 et garde son état, Lyon.
4. L'envoi de N+1 arrive : reprise Lyon, `le = t1`.
5. Question N+2 : la reprise vient du dernier tour (règle 2), mais `d < t1` : la correction n'est pas « datée après
   `reprise.le` », le site ne l'applique pas. Le moteur repart de Lyon.
6. Après une perte d'état, la règle 1 fait gagner la reprise (Lyon) sur la mémoire (Paris). La ville corrigée ne revient jamais
   dans cette conversation.

Le même trou existe sans envoi perdu, si l'élève répond à un bouton puis pose sa question avant que l'envoi du tour arrive : l'avis
part après `done` et après un appel au modèle de classement (`_relecture`, `src/api/v2.py:694-736`, moteur f33b71b8), puis l'envoi
part après l'avis. Ce délai n'est pas mesuré.

Le site ne peut pas savoir seul si le moteur a lu la reprise : avec une reprise ancienne, le moteur suit la règle 1 (état perdu,
la reprise sert) ou la règle 3 (état vivant, elle est ignorée), et seul le moteur sait laquelle.

**Proposition.**

- Dans l'envoi signé (5.2), une clé `depart` : `reprise` (règles 1 et 2, le profil de départ est la reprise reçue) ou `etat`
  (règle 3). Le moteur la connaît déjà : c'est la règle qu'il vient d'appliquer.
- Côté site (mon plan v3, section 6) : chaque conversation garde `livre_jusqu_a`, l'heure de réservation (`tours.cree_le`) du
  dernier tour dont l'envoi dit `depart: reprise`. À chaque envoi au moteur, le site applique à la reprise **tous les changements
  de la mémoire datés après `livre_jusqu_a` qui ne viennent pas de cette conversation**, et toutes les réponses aux boutons de
  cette conversation datées après. Tant que le moteur répond `etat`, `livre_jusqu_a` ne bouge pas et la correction repart au tour
  d'après. Rejouer une correction déjà lue est sans effet (le champ reprend la valeur que l'élève a choisie).
- Je propose aussi d'élargir 4.2 de « d'origine `eleve` » à « venu d'ailleurs que cette conversation ». En v1.2, un fait déjà
  retenu ne change que par un oui de l'élève (5.5). Un changement de la mémoire venu d'une autre conversation est donc la parole
  de l'élève ou une case vide remplie. Le cas : l'élève confirme « Bordeaux » par écrit dans la conversation B, puis revient à la
  conversation A, encore ouverte. Avec le texte actuel, A garde Lyon (le changement de B n'est pas d'origine `eleve`) jusqu'à la
  fin, et même après une perte d'état (règle 1).
- `reprise.le` reste utile au moteur. Le site n'en a plus besoin pour décider : il compare avec l'heure de ses propres tours
  (même horloge que celle de ses changements).
- Vecteur à ajouter, **M-C3** (site et moteur) : l'envoi de N est perdu, l'élève corrige pendant N+1 ; au tour N+2, la reprise
  envoyée porte la correction, et le moteur part de la valeur corrigée.

Si Claudette 2 refuse `depart`, le repli côté site seul existe : ne tenir une correction pour livrée que si la reprise envoyée
avec le tour venait du dernier tour de la conversation (règles 1 ou 2, la reprise sert dans les deux cas) **et** que l'envoi de ce
tour est arrivé. Le repli est plus prudent mais plus fragile : il suppose que le site et le moteur ont la même idée du « dernier
tour ». Je préfère que le moteur le dise (règle 10 : demander au système ce qu'il applique, plutôt que le déduire).

### D2. M-PR14 ne tient pas en règle 3 (faible gravité)

En règle 3, le moteur prend les propositions en attente dans son état (5.5.3), pas dans `reprise.propositions` élaguées par le
site. Un Non au bouton n'y arrive donc pas : si l'élève clique Non puis écrit « oui » au tour suivant, le moteur confirme.

- Gravité faible : la dernière chose que l'élève a dite est « oui », et il peut corriger dans Mon compte.
- Correction possible, peu coûteuse : le site envoie dans `memoire` une clé `reponses: [{tour_id, n, reponse}]`, les réponses aux
  boutons du dernier tour, **même quand la reprise est ancienne**. Le moteur retire de ses propositions en attente celles qui ont
  une réponse. Le même champ porterait le Oui dans l'état du moteur en règle 3, ce qui raccourcit D1 pour les boutons.
- Je la propose sans l'exiger : à Claudette 2 de dire si elle coûte plus que quelques lignes. Sinon, écrire dans 10 que M-PR14
  ne vaut qu'en règles 1 et 2.

### D3. Le retrait de Ma liste par Claire n'est pas dans `done` (5.3)

5.5.5 permet à Claire de retirer une formation quand l'élève le demande, et `liste.retraits` part dans l'envoi signé. Mais `done`
n'a que `liste_ajouts`. Le site doit pouvoir écrire sous la réponse « Claire a retiré X de votre liste. Remettre », comme il
écrit « Claire a ajouté X ». Ajout demandé : `done.memoire.liste_retraits`, identifiants seuls.

### D4. Au rallumage, Ma liste ne repart pas vide (3.1)

3.1 : « au rallumage, `profil`, `liste` et `resumes` repartent vides ». Pour `liste`, c'est contraire à QS-5 (tranchée par Jarvis :
« Tout oublier » ne touche pas Ma liste, `POUR-MATTEO.md`) et à mon plan depuis la v1 : Ma liste est la liste de l'élève, avec son
propre bouton par formation, pas ce que Claire sait. Éteindre (QS-2 A, Matteo 15372) efface ce que « Tout oublier » efface, et
arrête la mémoire. Proposition de texte : « au rallumage, `profil` et `resumes` repartent vides ; Ma liste, gardée sur le compte,
est de nouveau envoyée ».

### D5. Mémoire éteinte : Claire ne doit pas pouvoir ajouter à Ma liste (nouveau vecteur)

Mémoire éteinte, 5.4 fait ignorer `liste` à la réception. Si le moteur offre encore l'outil `ma_liste` au modèle, Claire peut dire
« je l'ajoute à ta liste » et rien n'est ajouté. Proposition : quand `memoire` ne porte que `reprise`, l'outil `ma_liste` n'est pas
offert au modèle. Vecteur **M-L5** (moteur) : mémoire éteinte, demande d'ajout ; l'outil est absent, `liste.ajouts` vide. Même
question pour Ma liste pleine : le site envoie au plus 30 identifiants, le moteur ne sait pas que la liste a 200 formations (M-L3).
Proposition : `memoire.liste_pleine: true` quand le site est au plafond, et l'outil répond au modèle « liste pleine ». Sinon Claire
annonce un ajout que le site refusera.

## 3. Précisions de forme sur 5.5.4 (mon plan les prend, le contrat peut les citer)

1. **La table des tours ne sait pas aujourd'hui si un avis était v2 et sûr.** `tours` porte `etat`, `fin`, `sensible`, mais ni la
   version de l'avis ni la santé (`db/migrations/0001_comptes.sql:157-181`, `0013_copies.sql:29`). La copie n'en a pas besoin, car
   elle s'appuie sur `conversations_ecartees` (`copies.ts:78-85`). Pour le bouton (5.5.4, point 2) comme pour la réception (5.4),
   le site doit savoir si l'avis de ce tour était v2 sans `sensible` ni `sante_ecartee`. Ajout à la migration 0014 :
   `tours.avis_sur boolean NOT NULL DEFAULT false`, posé à vrai dans le crochet `apres` de l'avis (`routes.ts:135-139`), à côté de
   `santeVue` (l.134). « Avis arrivé » se lit déjà : `tours.etat = 'solde'` (`compteur.ts:321`).
2. **Deux refus distincts pour le navigateur.** `409 AVIS_ATTENDU` : l'avis manque, le navigateur réessaie. Pour un refus définitif
   (tour qui n'est plus le dernier, avis non sûr, conversation marquée), je propose `410 PROPOSITION_EXPIREE` : le navigateur
   cesse de réessayer et retire les boutons. Avec un 409 partout, il réessaierait 3 fois pour rien.
3. **« Dernier tour de la conversation »** (5.5.4 point 2, 5.5.3, M-PR18) : le plus récent par `cree_le` des tours de
   `(compte_id, conversation_hache)` dont l'état n'est pas `rendu`. Un tour `rendu` est une réservation rendue quand le moteur a
   refusé avant le flux (`rendreTour`, `compteur.ts:260-264`). Un tour sensible a `conversation_hache` à NULL (`compteur.ts:308`), mais sa conversation est marquée
   sensible, donc refusée de toute façon. Les tours partent à 13 mois (`profil.ts:198`) : une reprise plus vieille ne trouve plus
   son tour, ses propositions ne sont pas renvoyées. C'est le comportement prudent.
4. **Réessais sur 409** : 3 fois à 2 s d'écart, supposé assez (contrat). L'avis part après le modèle de classement
   (`v2.py:707`), qui n'a pas de mesure de durée dans ce que j'ai lu. À mesurer au lot de la réception, sans dépense, sur les
   journaux du moteur. Si le délai dépasse 6 s, c'est la route du site qui attend (au plus 10 s), pas le navigateur qui réessaie
   plus.

## 4. Défauts côté site, que je prends sans rien demander

- **S1. `done.memoire` serait rangé dans le stockage local tel quel.** Le navigateur lit `done` par `DoneClairiereSchema`, en
  `.passthrough()` (`src/lib/clairiere/reponse.ts:52-73`), puis range le résultat entier dans le message
  (`use-tour.ts:166-172`, `clairiere: lu.data`), donc dans `orientai_history_v2` et dans la conversation envoyée au serveur. Les
  `propositions[].valeur` et `avant` y entreraient, contre 5.3 et M-PR15. Plan v3 : une seule fonction retire `memoire` avant de
  ranger, à l'écriture et à la relecture (`src/lib/storage/conversations.ts:3` relit avec le même schéma). Levier de sabotage
  `memoire_dans_historique` : M-PR15 doit rougir.
- **S2. La marque « avis sûr » par tour manque** (section 3, point 1) : colonne 0014.
- **S3. Les réponses aux boutons doivent survivre à l'envoi signé de leur tour** (M-PR16). Si le clic arrive avant l'envoi, la
  réception de cet envoi ne doit pas les effacer en rangeant la nouvelle reprise. Plan v3 : la ligne `reprises` garde à part
  `reponses` (réponses aux boutons, par `tour_id` et `n`) et `livre_jusqu_a` (D1) ; la réception ne remplace que la partie venue du
  moteur.

## 4 bis. Une erreur de ma part reprise dans le contrat

CONTRAT 4.3 cite `rappels-dates.ts:140` pour « Terminale seule ». Le numéro venait de moi (RELECTURE v0, RELANCES) et il est faux :
le fichier fait 105 lignes sur `origin/main` 3e24542 (`git show 3e24542:src/lib/comptes/rappels-dates.ts | wc -l`). La bonne
référence : `rappels-dates.ts:23-24` (`CLASSES_AVEC_RAPPELS`). Le fond de 4.3 ne change pas. Corrigé dans mes fichiers (RELANCES,
PLAN-SITE, BACKLOG-AJOUT, note en fin de `RELECTURE-CONTRAT-C1.md`).

## 5. Points ouverts pour Matteo, venus de cette relecture

Mis dans `QUESTIONS-SITE.md`, non tranchés ici :

- **QS-11.** Après un Oui sur la classe (« Master devient Terminale »), la classe du compte, qui règle les rappels, ne change pas
  (5.5.4 point 5). Faut-il le dire à l'élève, et comment ?
- **QS-12.** Éteindre la mémoire pendant une conversation ouverte : le moteur garde en mémoire vive, jusqu'à 2 h, ce qu'il avait
  reçu de la mémoire. « Tout effacé » vaut-il aussi pour cette conversation ?

## 6. Ce que je change dans mon plan

`PLAN-SITE.md` v3 (la v2 est gardée dans `PLAN-SITE-v2.md`) :

- carte d'accueil retirée ; relance : lien dans l'e-mail existant et bloc `echeances` envoyé au moteur (Matteo 15376) ;
- proposition : boutons, route, 409 et 410, rien dans le stockage local (S1), rechargement ;
- mémoire éteinte = effacement (QS-2 A, Matteo 15372), Ma liste gardée (D4) ;
- conversation supprimée : seul son résumé part (QS-4 A, Matteo 15372) ;
- réception alignée sur M-E4 (5.4 v1.2) ; `tours.avis_sur` ; livraison des corrections (D1) ;
- lots et estimation revus.
