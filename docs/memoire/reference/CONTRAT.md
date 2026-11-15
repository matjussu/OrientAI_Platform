# Contrat site-moteur : mémoire de l'élève (v1.8, 15/11/2026)

> **FIGÉ v1.8, 15/11/2026** : une précision seule, l'en-tête de l'envoi signé (5.1) ; tranché par Jarvis le 15/11 sur un écart relevé par
> Claudette 1 au lot 3, moteur inchangé. v1.7 gardée dans `CONTRAT-v1.7.md`.
> **v1.7, 14/11/2026** : le Oui au bouton attend l'envoi signé de son tour (trou trouvé par Claudette 1, correctif
> validé par Jarvis ; 5.5.4 point 2, M-PR16, M-S8 bis). v1.6 gardée dans `CONTRAT-v1.6.md` : contrôle santé des valeurs
> nouvelles par le modèle (option A, Matteo 15410). v1.5 dans `CONTRAT-v1.5.md`. **v1.4, amendement de la v1.3 figée** (v1.3 gardée dans `CONTRAT-v1.3.md`) : l'oubli (Éteindre, « Tout
> oublier ») vide les reprises et ferme les conversations d'avant l'oubli à la mémoire (3.1 bis). Correctif de Claudette 1
> retenu par Jarvis ; trois fermetures proposées par Claudette 2, tranchées oui par Jarvis (3.1 bis, points 5 à 7).
> **Toute modification passe par Jarvis et par les deux côtés, et donne une nouvelle version** (v1.9), avec sa ligne en
> section 11 ; jamais une retouche du texte en place. Un écart trouvé en codant entre ce texte et le code, ou entre ce texte
> et les vecteurs, se remonte à Jarvis ; il ne se tranche pas d'un seul côté.

Écrit par Claudette 2 (moteur), relu par Claudette 1 (site) via Jarvis (`RELECTURE-CONTRAT-C1.md`, puis `RELECTURE-CONTRAT-C1-v1.2.md`), décisions de Matteo relayées par Jarvis.
Ordres 2026-11-14-1645, 2026-11-14-1815 et 2026-11-14-1845. Code lu : moteur `origin/main` f33b71b8, site `origin/main`
3e24542, le 14/11. Ce qui n'a pas de mesure est marqué « supposé ». Aucune ligne de code avant le go de Matteo. Versions
gardées : `CONTRAT-v0.md`, `CONTRAT-v1.1.md`, `CONTRAT-v1.2.md` ; ce qui a changé est en section 11 (v0 vers v1, puis
chaque version jusqu'à la v1.3).
Mesures : `mesures/` de ce dossier (scripts et sorties).

**v1.4 : l'oubli efface aussi les reprises** (écart de sens relevé par Claudette 1 sur QS-12 A : en v1.3, une conversation
rouverte des jours après « Tout oublier » repartait de sa reprise, règle 1 de 4.1, et Claire y retrouvait la ville oubliée,
sans limite de durée ; ce n'est pas ce que Matteo a accepté en 15392, qui visait la conversation déjà ouverte). Décision de
Jarvis, correctif de Claudette 1 : `profils.oubli_le`, reprises vidées, conversation d'avant l'oubli jamais plus rangée.
Côté moteur : aucun changement. Détail en 3.1 bis et section 11.

**v1.3 : relecture de Claudette 1 de la v1.2** (`RELECTURE-CONTRAT-C1-v1.2.md`, D1 à D5, tous retenus) et décisions du soir :
textes du code validés par Matteo (15389) ; QS-11 A et QS-12 A (Matteo 15392 pour QS-12 ; QS-11 tranchée par Jarvis) ;
libellés de Mon compte au vous, côté site. Détail en section 11.

**v1.2 : décisions de Matteo du 14/11** (CADRAGE, « Réponses de Matteo », messages 15372, 15376, 15378) : relance par la
phrase de Claire et le lien de l'e-mail existant, sans carte ni calendrier ; Ma liste, ajout sur demande ou intérêt net,
retrait sur demande seulement ; mémoire éteinte, tout effacé ; conversation supprimée, la fiche garde ce qu'elle y a appris ;
consigne du résumé validée ; consigne v11 validée avec la 2e puce réécrite par Matteo. **La décision 10 devient « Claire
corrige après confirmation de l'élève »** : un fait déjà retenu ne change plus sans un oui de l'élève (section 5.5).

Il s'ajoute au contrat des comptes (`docs/comptes/CONTRACT.md` des deux dépôts, v1 du 05/11) sans rien en retirer : billet,
avis, verrou, budget, détresse hors stockage, copie de relecture restent tels quels.

## 0. En une phrase

Le site garde la mémoire (chiffrée par compte) et l'envoie au moteur avec chaque question ; le moteur ne garde rien au-delà de
ses 2 h, il s'en sert pour répondre, puis, **après l'avis du tour, il envoie lui-même au serveur du site**, signé, ce que le
tour a changé ; rien de la mémoire ne passe par le navigateur.

## 1. Pourquoi cette répartition

Piste de Jarvis gardée (site propriétaire, moteur sans stockage) :

1. Le site sait déjà garder des données d'élève chiffrées par compte (AES-256-GCM, une clé par compte sous une clé maîtresse,
   `src/lib/comptes/chiffre.ts`, l.1-30). Le moteur n'a rien de tel.
2. « Le site est le seul à parler à la base. Le moteur n'y touche jamais » (`docs/comptes/CONTRACT.md`, section 1).
3. Le serveur du site déchiffre lui-même (`chiffre.ts`, l.4-6) et construit déjà le corps de la requête au moteur
   (`route.ts`, l.247) : il peut y mettre la mémoire.
4. Le moteur repère déjà les faits en parlant : outil `mettre_a_jour_profil`, schéma fermé (`src/v2/profil.py`), profil
   réinjecté à chaque message (`src/v2/prompt.py`, `systeme`).

Écarté : un stockage durable chez le moteur (seconde base d'élèves, effacement à synchroniser). Écarté aussi : faire revenir
la mémoire par le navigateur (v0), ou la faire lire par le relais du site (section 5.1).

## 2. Qui parle à qui

```
Navigateur --(question)--> Site --(Bearer + billet + corps avec `memoire`)--> Moteur
Navigateur <-- flux SSE relayé tel quel -- Site <------ flux SSE, `done.memoire` (affichage) -- Moteur
                                           Site <------ avis signé (inchangé) ----------------- Moteur
                                           Site <------ envoi de mémoire signé, après avis 200 - Moteur
```

- `memoire` est composée par le **serveur** du site depuis sa base, jamais recopiée du navigateur.
- L'avis reste sans texte (`src/api/avis.py`, `corps_avis`). La mémoire part dans un envoi à part, sur le modèle de la copie
  de relecture (`src/relecture/copie.py`, `envoyer` ; site `recevoirCopie`, `copies.ts:66-118`).
- Le navigateur ne reçoit de la mémoire que des marques d'affichage (5.3), jamais un profil : sur un appareil partagé, la
  fiche de l'élève ne doit pas rester dans le stockage local (`orientai_history_v2` ; tests `appareil-partage.test.tsx`).

## 3. Ce que le site envoie : `memoire` dans le corps de `POST /v2/answer/stream`

Champ facultatif ajouté à `V2Request` (`src/api/schemas.py:111-118`). **Un champ inconnu du corps est ignoré** :
`V2Request` a `extra="ignore"` (`schemas.py:114`), donc un moteur d'avant qui reçoit `memoire` sert le tour à l'octet
(vecteur M-F0). C'est ce qui rend libre l'ordre de mise en prod.

```json
"memoire": {
  "v": 1,
  "allumee": true,
  "compte": { "classe": "Terminale", "voie": "Générale", "classe_le": "2026-09-03" },
  "profil": { "commune": { "valeur": "Lyon", "maj_le": "2026-11-12" },
              "interets": [ { "valeur": "maths", "maj_le": "2026-11-05" }, { "valeur": "jeux vidéo", "maj_le": "2026-11-12" } ] },
  "liste": [ "psup:8343", "univ:d00d02afede" ],
  "liste_pleine": false,
  "resumes": [ { "date": "2026-11-12", "texte": "Cherchait un BUT informatique près de Lyon, hésitait avec un BTS SIO." } ],
  "echeances": [ { "id": "parcoursup-voeux-fin-2027", "date": "2027-03-11", "libelle": "Dernier jour pour formuler vos vœux sur Parcoursup", "source": "calendrier officiel Parcoursup 2027" } ],
  "reprise": { "le": "2026-11-14T15:02:11Z", "tour_id": "...", "profil": { "commune": "Lyon", "specialites": ["mathematiques", "nsi"] },
               "propositions": [ { "n": 1, "champ": "niveau_actuel", "type": "modif", "valeur": "terminale" } ] },
  "reponses": { "tour_id": "...", "items": [ { "n": 1, "reponse": "non" } ] }
}
```

### 3.1 Les blocs

| Bloc | Contenu | Mémoire allumée | Mémoire éteinte |
|---|---|---|---|
| `allumee` | `true` si la mémoire du compte est allumée, `false` sinon. Absent ou autre chose qu'un booléen : lu comme `false` (M-F14). Le moteur ne déduit jamais l'état de la mémoire des blocs présents | `true` | `false` |
| `compte` | `classe`, `voie` (listes fermées de `listes.ts`), `classe_le` (date du dernier changement de classe, colonne `profils.classe_le` à créer, migration 0014 du site) | envoyé | **non envoyé** (Q7 A) |
| `profil` | la mémoire : champs de la section 4 ; chaque valeur, et chaque élément d'une liste, avec son `maj_le` | envoyé | non |
| `liste` | Ma liste : identifiants de fiche, les 30 plus récents ; le site coupe avant d'envoyer | envoyé | non |
| `liste_pleine` | `true` quand Ma liste est au plafond du site (200, `possibilites.ts`) : l'outil refuse alors un ajout, au modèle (D5) | envoyé | non |
| `resumes` | au plus 5, du plus récent au plus ancien, conversation en cours exclue. Une conversation supprimée n'a plus de résumé ; ce qu'elle a appris reste dans `profil` (QS-4 A, Matteo 15372) | envoyé | non |
| `echeances` | au plus 3 échéances de l'élève dans les 21 jours (fenêtre supposée), tirées par le site de sa liste de dates (`rappels-dates.ts`) pour sa classe ; servent à la phrase de relance dans la réponse (`RELANCES-partie-moteur.md`, R1, retenue par Matteo 15376) | envoyé | non |
| `reponses` | les réponses de l'élève aux boutons des propositions du **dernier tour** de cette conversation (5.5.4) : `{tour_id, items: [{n, reponse: oui | non}]}`, 3 au plus ; envoyé **même quand la reprise est d'un tour plus ancien** (D2) | envoyé s'il y en a | envoyé s'il y en a |
| `reprise` | ce que le dernier envoi de mémoire de **cette** conversation a rendu (5.2) : `profil`, `propositions` en attente (5.5), `tour_id` de ce tour, et `le`, l'heure du tour donnée par le moteur dans l'envoi (pas l'heure de réception). Le site y applique, à l'envoi, les réponses aux boutons et les changements de la mémoire venus d'ailleurs que cette conversation (4.2) | envoyé dès le 2e tour | **envoyé** : c'est la conversation en cours, comme l'historique |

Mémoire éteinte : `reprise` seule, et Claire ne sait rien du compte, comme aujourd'hui (relecture de Claudette 1, 2.1 ; Q7 A).
Éteindre efface ce que « Tout oublier » efface (QS-2 A, Matteo 15372) : au rallumage, `profil` et `resumes` repartent vides ;
Ma liste, gardée sur le compte, est de nouveau envoyée (QS-5 : « Tout oublier » ne touche pas Ma liste ; D4 de Claudette 1,
vecteur M-R3). Ma liste est la liste de l'élève, pas ce que Claire sait de lui.
**Éteindre ou « Tout oublier » : ce que garde une conversation déjà ouverte, et ce qui est effacé** : voir 3.1 bis (v1.4).
La reprise d'une conversation **commencée après le dernier oubli** se range même mémoire éteinte (5.4) : c'est ce qui empêche
cette conversation de se perdre, au même titre que l'historique.

### 3.1 bis L'oubli (v1.4)

« Oubli » désigne ici Éteindre et « Tout oublier » ; le site pose à chacun `profils.oubli_le` (heure du geste, migration
0014). Matteo (15392, QS-12 A) a accepté qu'une conversation **déjà ouverte** garde ce que Claire en sait tant qu'elle vit ; pas
qu'une valeur oubliée revienne plus tard. Règles, toutes côté site sauf mention :

1. **Ce qui reste accepté** : l'état en mémoire vive du moteur, pour une conversation en cours, jusqu'à 2 h d'inactivité ou un
   redémarrage. Le moteur ne reçoit pas `oubli_le` et ne change rien (pas de drapeau, QS-12 B écarté reste en section 9).
2. **À l'oubli** : le site vide les reprises de **toutes** les conversations du compte (profil, propositions, `tour_id`, `le`),
   en plus de `profil` et `resumes` (QS-2 A).
3. **À la réception d'un envoi signé** (5.4), la règle porte sur la **conversation** : si elle a un tour réservé (`tours.cree_le`)
   avant `oubli_le`, le site ne range **plus jamais** sa reprise. Tant que l'élève y écrit, l'état du moteur la porte ; après 2 h
   d'inactivité ou un redémarrage, elle repart de son historique (règle 1 de 4.1 sans reprise : `profil` et `compte` d'après
   l'oubli). Pourquoi la conversation et pas le tour : A ouverte, état vivant avec Lyon, oubli, nouvelle question dans A ; la
   reprise vidée est absente, le moteur suit la règle 3 et part de son état, Lyon compris ; ranger l'envoi de ce tour, postérieur
   à l'oubli, ferait revenir Lyon trois jours plus tard par la règle 1 (fuite de la règle par tour, relevée par Claudette 1).
4. **Changements** (correctif de Claudette 1) : ceux d'un tour réservé avant `oubli_le` sont ignorés ; ceux d'un tour postérieur
   s'appliquent ; un `modif` qui tombe sur une case vide de la mémoire s'écrit comme un `ajout`, `avant` null (pas de « Annuler »
   qui rendrait la valeur oubliée).
5. **Les changements de tout tour d'une conversation qui a un tour d'avant l'oubli sont ignorés** (proposé par Claudette 2,
   tranché oui par Jarvis le 14/11), pas seulement ceux des tours d'avant. Chemin : état perdu, reprise absente, le site renvoie
   l'historique (6 messages, `v2.py:762-764`) où l'élève disait « j'habite à Lyon » ; le profil de départ est vide, Claire lit
   l'historique et peut rappeler `mettre_a_jour_profil` avec Lyon (case vide : `ajout`, 5.5.1) ; tour postérieur à l'oubli, donc
   appliqué par le point 4, et Lyon revient dans la mémoire du compte. Que GLM rappelle l'outil sur l'historique est **supposé
   possible, non mesuré** (la consigne v10, l.57, dit d'enregistrer ce que l'élève dit de lui). **Limite connue, acceptée** :
   un fait vraiment **neuf** dit dans une vieille conversation après l'oubli n'est pas retenu ; il le sera quand l'élève le
   redira dans une nouvelle conversation. Ma liste n'est pas
   concernée (l'oubli ne la touche pas, QS-5) : `liste` s'applique.
6. **Aucun résumé** (tranché oui par Jarvis) (`/v2/court` usage `memoire`, section 6) pour une conversation qui a un tour d'avant
   l'oubli, ni à la première question d'une nouvelle conversation, ni au rattrapage quotidien. Chemin : la conversation reste
   visible, « modifiée depuis » ou rattrapée, son résumé serait refait de messages d'avant l'oubli (« Cherchait un BUT près de
   Lyon »), et rentrerait dans `resumes`.
7. **Bouton d'une proposition d'avant l'oubli refusé** (tranché oui par Jarvis), 410 `PROPOSITION_EXPIREE` (5.5.4, point 2), et
   plus de `memoire.reponses` pour ce tour. Chemin : les boutons restent à l'écran ; un Oui cliqué après l'oubli s'appliquerait
   comme une correction de l'élève avec `avant` gardé pour « Annuler » (5.5.4, point 3), donc la valeur oubliée rangée en `avant`.
8. Ces gestes ne sont pas des changements au sens de 4.2 (rien n'est réappliqué aux reprises : elles sont vidées).

**Chemins du moteur relus (v1.4)** : avec une reprise absente et l'état perdu, la règle 1 de 4.1 ne lit que `profil` et
`compte`, tels que le site les envoie après l'oubli ; le moteur ne garde rien au-delà de son état de 2 h (section 1). Il reste
quatre entrées par où une valeur oubliée peut revenir, et chacune est fermée côté site : la reprise (points 2 et 3), l'historique
(point 5), les résumés (point 6), les boutons et `reponses` (point 7). Les propositions en attente ne viennent que de la reprise
ou de l'état (5.5.3) : vidée, ou état accepté (point 1). `compte` (classe, voie) n'est pas effacé par l'oubli : ce sont les
réponses de Mon compte, pas ce que Claire sait de l'élève (QS-2 A n'efface que `profil` et `resumes`) ; **confirmé par
Jarvis** : ce sont des réglages de Mon compte, et mémoire éteinte `compte` n'est de toute façon pas envoyé (Q7 A). Hors du périmètre : les copies de relecture (« Aider à améliorer Claire », contrat v2 des comptes), consentement
distinct.

Vecteurs : M-O1 à M-O5 (8.8).

L'origine d'un élément (qui l'a dit ou ajouté, depuis quelle conversation) reste **côté site** et n'est pas définie ici
(PLAN-SITE) : le moteur ne reçoit que `valeur` et `maj_le`. Le site s'en sert pour l'affichage, pour M-S3 et pour 4.2.

**Jamais envoyés** : prénom, date de naissance, e-mail, abonnement. La fiche « Comment je fonctionne » dit « ton prénom n'est
jamais envoyé au serveur » (`data/procedures/copies/clairiere-fonctionnement.txt`, l.14) : cela reste vrai.

### 3.2 Qui y a droit

- `gratuit`, `premium` (décision 7), `temoin` (témoins de prod) : tout.
- `sans_compte` : aucune mémoire. Reçue quand même : ignorée, tour servi, `memoire_sans_compte` au journal (même forme que
  `relecture_sans_compte`, `src/api/billet.py`). Aucun envoi de mémoire.
- Sans billet : `memoire` ignorée, aucun envoi.
- **La mémoire exige le comptage** : `ORIENTIA_MEMOIRE=on` n'agit que si `ORIENTIA_RELECTURE` vaut `comptage` ou `copie`
  (avis v2, avec `sante_ecartee`). Sinon la mémoire reste coupée et `/health` le dit. Raison : sans avis v2, il ne resterait
  qu'une barrière santé, le lexique du moteur ; le site ne lit la santé que dans un avis v2 (`routes.ts:134`) et sa marque
  `conversations_ecartees` ne se pose que si la relecture est configurée (`copies.ts:120-141`).

### 3.3 Bornes et ordre de coupe

| Élément | Borne |
|---|---|
| `memoire` entière, JSON compact | 6 000 caractères (supposée, section 10) |
| `allumee`, `liste_pleine` | booléens |
| `reponses` | 3 éléments ; `tour_id` au motif du contrat des comptes ; `n` de 1 à 3 ; `reponse` `oui` ou `non` |
| `resumes` | 5, 240 caractères chacun |
| `liste` | 30 identifiants, `^(psup|psup_app|mm|univ):[A-Za-z0-9]{1,20}$` (mesure ci-dessous) |
| `echeances` | 3 ; `id` `^[a-z0-9-]{1,60}$`, `date` AAAA-MM-JJ, `libelle` 160, `source` 120 |
| `reprise` | `formations_citees` : les **27** plus récentes (coupées **par le moteur** dans l'envoi, 5.2 ; mesure ci-dessous) ; `propositions` : 3 au plus (5.5) ; `tour_id` au motif du contrat des comptes (`^[A-Za-z0-9_-]{8,64}$`) ; tous les autres champs à leurs bornes de schéma |
| champs du profil | ceux de `src/v2/profil.py` et de la section 4 |

**Le site borne avant d'envoyer** ; au-delà de 6 000 caractères il retire, dans cet ordre : les résumés du plus ancien au plus
récent, puis les échéances de la plus lointaine à la plus proche, puis la liste de la fin (plus anciens), puis les éléments du
profil du plus ancien au plus récent, puis `compte` ; **jamais `v`, `allumee`, `liste_pleine`, `reprise` ni `reponses`** (la
part jamais coupée). Vecteur côté site : il n'envoie jamais plus de 5 résumés ni plus de 6 000 caractères. (v1.2 ne nommait
ni les échéances ni `compte` dans l'ordre de coupe : défaut corrigé.)

**La reprise seule tient toujours sous 6 000 caractères** (condition de Claudette 1 sur l'ordre de coupe). Mesure du 14/11
(`mesures/reprise_max.py`, sur `src/v2/profil.py` d'`origin/main` f33b71b8, valeurs acceptées par `Profil`, plus `projet` et
`voeux` à leurs bornes, chaque caractère accentué, JSON compact) : 4 503 caractères sans formation citée ; 5 072 avec 30 ;
5 452 avec 50 ; 6 402 avec 100. `formations_citees` n'a aucune borne aujourd'hui (`Profil`, `default_factory=list`) : sans
coupe, une longue conversation dépasserait. D'où, en v1.1, la borne de 30 (27 depuis la v1.3, ci-dessous), et le vecteur M-F10. **v1.2** (`mesures/reprise_max_v12.py`,
même profil, plus `tour_id` à 64 caractères et des propositions à leur pire, 215 caractères chacune : valeur de 120
caractères accentués, champ `specialite_bac_pro`, type `retrait`, code INSEE lié) : 5 167 caractères sans proposition, **5 814
avec 3**, 6 030 avec 4. D'où la borne de 3 propositions par tour, et le vecteur M-F10 refait à ces bornes.

**v1.3 : la part jamais coupée** (`mesures/memoire_incoupable_v13.py` et `.txt`, même reprise, plus `reponses` à ses bornes,
160 caractères, plus `allumee` et `liste_pleine`, 3 propositions à leur pire) : 6 039 caractères avec 30 formations citées ;
6 020 avec 29 ; 6 001 avec 28 ; **5 982 avec 27** ; 5 944 avec 25. D'où la borne de **27** formations citées : la plus grande
qui tient, et M-F10 vérifie cette part entière à ces bornes, si bien qu'une forme qui grandit en codant fait rougir le
vecteur au lieu de dépasser en prod. (Avec le drapeau d'oubli de QS-12 B, écarté, il fallait descendre à 26 : 5 997 caractères, même fichier.) Bornes de `zone_visee` prises sur l'outil (10 lieux, `MettreAJourProfilE5`) : `Profil` ne les borne pas, la
résolution d'un lieu en un seul élément est supposée.

**Identifiants de fiche**, mesure du 14/11 (`mesures/ids.py`, table `formation` de la base servie v2t, fichier `2e86c1b31161`,
en lecture seule) : 33 677 identifiants, tous distincts, **0 hors motif** ; 6 à 16 caractères ; préfixes `psup` 13 859,
`psup_app` 11 521, `mm` 8 167, `univ` 130 ; après le préfixe, chiffres et lettres seulement. Le motif garde 20 caractères après
le préfixe (marge pour le catalogue 2027, supposée). Le site n'avait vu ni `psup_app` ni la longueur réelle (430 identifiants
dans son code, 16 caractères au plus).

**Le moteur ne tronque jamais en silence.** Un bloc hors borne est écarté seul, les autres sont lus, et le défaut est nommé dans
`done.memoire.blocs_ecartes` (5.3) : un vert qui cache un défaut du site ne dirait rien. Une `memoire` invalide ne bloque jamais
un tour : jamais de 422 pour la mémoire seule.

## 4. Le profil retenu

Le profil de conversation d'aujourd'hui (`Profil`, `src/v2/profil.py`), étendu de deux champs (décision 1). Les formations qui
l'intéressent sont Ma liste (décision 9 de Matteo), pas un champ du profil.

| Champ | Type, borne | Existe | En mémoire | Rubrique (repère) |
|---|---|---|---|---|
| `statut` | lyceen, etudiant, parent, reorientation | oui | oui, daté (4.3) | statut |
| `niveau_actuel` | seconde ... bac+5 | oui | oui, daté (4.3) | classe |
| `voie_bac` | generale ... professionnelle | oui | oui | bac |
| `specialite_bac_pro` | texte, 80 | oui | oui, filtré santé | spécialité de bac pro |
| `specialites` | liste fermée, 4 | oui | oui | spécialités |
| `moyenne` | 0 à 20 | oui | oui | moyenne |
| `moyenne_detail` | texte, 80 | oui | oui, filtré santé | notes |
| `commune`, `code_insee` | texte, 80 ; code résolu | oui | oui | ville |
| `mobilite_km`, `pret_a_partir`, `zone_visee` | bornés | oui | oui | mobilité |
| `budget`, `alternance` | listes fermées | oui | oui | budget, alternance |
| `interets`, `a_eviter` | 10 x 60 | oui | oui, filtrés santé | intérêts, à éviter |
| `projet` | texte, 120 | **nouveau** | oui, filtré santé | projet |
| `voeux` | 10 x 120 | **nouveau** | oui, daté (4.3), filtré santé | vœux |
| `formations_citees` | identifiants | oui | **non** : reprise seulement | (non affiché) |

- **Le contrat fixe les clés, pas les libellés affichés.** La colonne « Rubrique » n'est qu'un repère pour lire ce texte. Les
  libellés que voit l'élève dans Mon compte sont ceux du site, **au vous** comme le reste du site (décision de Jarvis, ordre
  2026-11-14-1845) : table du site, PLAN-SITE. Claire, elle, continue de tutoyer (consigne v11). La v1.2 portait ici des
  libellés au tu (« Tu es », « Ton projet ») : retirés, pour qu'il n'y ait qu'une source.
- Codes des listes fermées : tels quels ; libellés français **des valeurs** dans les vecteurs (table `libelles`, 8.6), source
  unique (« bac+5 » s'y lit « Master 2 » ou ce que la table dit ; ni tu ni vous).
- Aucun champ libre « notes » : chaque fait a sa case, c'est ce qui permet le filtre champ par champ et l'affichage ligne par
  ligne.
- Un domaine d'études (`Santé` dans `listes.ts`) n'est pas une donnée de santé : s'il est un jour envoyé, il ne passe pas au
  lexique.
- **Une liste donnée à l'outil ajoute, elle ne retire plus (v1.2).** Aujourd'hui une liste passée à `mettre_a_jour_profil`
  remplace la liste entière (`Profil.fusionner`, `donnees.update`, `profil.py:89-91`) : un oubli du modèle effacerait un
  élément sans que personne l'ait demandé. En v2w, les éléments nouveaux d'une liste s'ajoutent, ceux déjà là restent ; un
  élément ne part que par `oublier` (5.5). Un ajout au-delà de la borne de la liste (4 spécialités, 10 intérêts) est refusé
  par l'outil, au modèle.

### 4.1 Le profil de départ d'un tour

Ce que le moteur tient pour « ce qu'il sait de l'élève » au début du tour. C'est contre lui que se décide une proposition (5.5).

1. **État du moteur perdu** (premier tour, 2 h passées, redémarrage, redéploiement) : `reprise.profil` l'emporte ; sinon,
   entre `profil` et `compte`, la valeur la plus récente (`maj_le`, `classe_le`), champ par champ.
2. **État vivant, et `reprise.tour_id` = le dernier tour que le moteur a servi dans cette conversation** : `reprise.profil`
   remplace le profil de l'état, sauf `formations_citees`, que l'état garde entières (la reprise n'en porte que 27). La
   reprise est alors exactement ce que le moteur a rendu, plus ce que le site y a appliqué depuis (boutons et corrections de
   l'élève, retraits compris : un champ absent de la reprise est un champ vide) : c'est par là que ces corrections atteignent
   une conversation en cours.
3. **État vivant, et `reprise` absente ou d'un tour plus ancien** (l'envoi du dernier tour n'est pas encore arrivé au site,
   ou il est perdu) : l'état du moteur l'emporte, la reprise est ignorée. Une correction de l'élève faite entre-temps n'est pas
   perdue : le site la renvoie à chaque tour tant que le moteur ne lui a pas dit être reparti de la reprise (4.2, `depart`).
4. Puis les réponses aux boutons (`memoire.reponses`, 5.5.3) : un Oui met la valeur proposée dans le profil de départ, un
   Non ne change rien ; dans les deux cas la proposition n'est plus en attente.
5. Puis ce que l'élève dit dans le tour, selon 5.5.

**Le moteur dit quelle règle il a suivie** : `depart` dans l'envoi (5.2), `memoire` (règle 1 sans reprise : premier tour),
`reprise` (règle 1 avec reprise, ou règle 2), `etat` (règle 3). Seul le moteur le sait : avec une reprise ancienne, il suit la
règle 1 si son état est perdu, la règle 3 sinon (D1 de Claudette 1).

En v1.1, la reprise ne comptait qu'après une perte d'état (ancien 4.1) : une correction de l'élève dans Mon compte pendant une
conversation vivante n'atteignait jamais le moteur, alors que M-C1 la portait jusqu'à lui. Défaut du texte de la v1.1, corrigé
par la règle 2.

### 4.2 Ce qui change ailleurs pendant une conversation (relecture de Claudette 1, 2.2 ; D1 de sa relecture de la v1.2)

Cas : conversation A ouverte ; l'élève corrige sa ville dans Mon compte, répond à un bouton, ou confirme « Bordeaux » par écrit
dans une conversation B ; puis il revient poser une question dans A.

- **Le site** garde par conversation `livre_jusqu_a` : l'heure de réservation (`tours.cree_le`) du dernier tour dont l'envoi
  dit `depart` `memoire` ou `reprise`. À chaque envoi au moteur, il applique à la reprise de A **tous les changements de la
  mémoire du compte datés après `livre_jusqu_a` qui ne viennent pas de A** (corrections de l'élève, changements de Claire
  venus d'une autre conversation), et les réponses Oui aux boutons de A datées après, sans changer `reprise.tour_id`.
- Tant que le moteur répond `etat`, `livre_jusqu_a` ne bouge pas : le même changement repart au tour suivant. Le rejouer est
  sans effet (le champ reprend la valeur que l'élève a choisie).
- Pourquoi « venu d'ailleurs que A » et plus « d'origine `eleve` » (v1.2) : depuis 5.5, un fait retenu ne change que par un oui
  de l'élève ; un changement de la mémoire venu d'une autre conversation est donc sa parole, ou une case vide remplie. Avec le
  texte de la v1.2, A gardait Lyon après un « oui » pour Bordeaux dans B, jusqu'à sa fin et même après une perte d'état.
- Ce que la v1.2 perdait, pas à pas (relecture de Claudette 1, D1) : l'envoi de N perdu, une correction faite à `d`, la
  question N+1 à `t1 > d` part avec la reprise de N-1 (règle 3 : ignorée) ; l'envoi de N+1 range une reprise datée `t1` ; à
  N+2 la correction n'était plus « datée après `reprise.le` », elle ne revenait jamais. Avec `livre_jusqu_a`, elle repart
  jusqu'à ce que le moteur dise l'avoir lue. Vecteur M-C3.
- « Tout oublier » et « Éteindre » ne sont pas des changements au sens de ce paragraphe : les reprises sont vidées (3.1 bis).
- `reprise.le` ne sert plus au site pour décider : il compare à l'heure de ses propres tours, la même horloge que celle de ses
  changements. Il sert au moteur (4.3).
- Le moteur ne connaît pas l'origine : il suit 4.1. Vecteurs M-C1, M-C3, M-C4 (site et moteur) et M-PR13.

### 4.3 Ce qui vieillit

`niveau_actuel` et `statut` datés d'avant le 1er septembre de l'année scolaire en cours sont ignorés par le moteur ;
`compte.classe` prend le relais s'il est daté après ce 1er septembre, sinon le champ reste vide. `voeux` datés d'avant le 1er
septembre : ignorés. Mêmes repères d'année que `note_date` (`src/v2/prompt.py`). Le même défaut existe côté site (une Terminale
de juin reçoit les rappels Parcoursup en novembre, `rappels-dates.ts:23-24`, `CLASSES_AVEC_RAPPELS` ; la v1.2 citait l.140,
numéro faux, le fichier fait 105 lignes sur `origin/main` 3e24542, relevé de Claudette 1) : BACKLOG du site.
Pour la reprise, la date est `reprise.le` : une conversation de juin rouverte en novembre ne garde ni `niveau_actuel`, ni
`statut`, ni `voeux` de sa reprise (même règle, même repère).

### 4.4 Correspondance `compte` vers profil (faite par le moteur)

| `classe` | `niveau_actuel` | `statut` |
|---|---|---|
| Seconde, Première, Terminale | seconde, premiere, terminale | lyceen |
| Licence 1, 2, 3 ; Master 1, 2 | bac+1, bac+2, bac+3 ; bac+4, bac+5 (l'année suivie) | etudiant |
| BTS, BUT, Prépa | aucun (année inconnue) | etudiant |
| Autre | aucun | aucun |

| `voie` | `voie_bac` |
|---|---|
| Générale | generale |
| Professionnelle | professionnelle |
| Technologique, Générale et technologique, domaines du supérieur | aucun |

Couvre les 12 classes et toutes les voies de `listes.ts` (relu en entier par Claudette 1).

**Tranché (v1.1) : `niveau_actuel` est l'année suivie, pas le niveau atteint.** Licence 1 vaut `bac+1`, Master 1 `bac+4`.
Raison, dans le code qui lit le champ : `NIVEAUX_EN_MASTER = ("bac+4", "bac+5")` désigne « les étudiants en cours de master »
(`src/v2/metiers.py:120`, `_public_transition`) ; avec la lecture « niveau atteint », un élève en Master 1 vaudrait `bac+3` et
serait dit non concerné par une disposition qui le vise. `bac_obtenu` reste pour un bachelier qui n'est inscrit nulle part
(année de césure, réorientation) : le compte ne le dit jamais, seul l'élève en parlant. Ma première lecture venait de
l'exemple « je suis en L1 à Lyon 3 » de `MettreAJourProfilE5`, qui illustre `commune` et ne dit rien du niveau.

## 5. Ce que le moteur rend

### 5.1 Le chemin : un envoi signé, après l'avis

Trois chemins comparés (relecture de Claudette 1, point 1, et PLAN-MOTEUR, section 2 bis) : par le navigateur (forgeable,
perdu si l'onglet ferme, santé par tour impossible, fiche dans le stockage local), par le relais qui lit le flux (perdu si
l'élève coupe : le relais cesse de lire l'amont, `route.ts:259`), **par un envoi du moteur après l'avis** (retenu). Il marche
même si l'élève est parti : le tour va au bout et l'avis part (`src/api/v2.py`, `DELAI_AVIS_QUITTE_S`).

- `POST {CLAIRIERE_SITE_URL}/api/v1/moteur/memoire`, signé comme la copie, avec un secret dédié `CLAIRIERE_MEMOIRE_SECRET`.
  **v1.8** : en-tête `x-clairiere-copie` (celui que le moteur pose déjà, `src/relecture/copie.py:30`, relu le 15/11 sur 32f53ee2), signé
  au secret `CLAIRIERE_MEMOIRE_SECRET` ; le site ne lit que cet en-tête et ne le vérifie que contre ce secret. Ce qui protège est le secret
  dédié, pas le nom de l'en-tête (Jarvis, 15/11). Signé au secret des copies ou des avis : 401 (M-E1).
- Envoyé par le rappel `apres` de l'avis, **seulement si** : avis rendu 200 ; tour non `sensible` ; `sante_ecartee` faux, et un
  classement en panne compte comme santé (même règle que la copie, `v2.py`, `_relecture` : « dans le doute, rien ») ; classe
  qui a droit à la mémoire (3.2) ; une `memoire` ou un changement existe.
- Essais : ceux de la copie. Perdu après eux : `memoire_perdue` au journal, rien d'autre (la reprise, cumulative, se rattrape
  au tour suivant).

### 5.2 Le corps de l'envoi

```json
{
  "v": 1,
  "tour_id": "...",
  "le": "2026-11-14T15:02:11Z",
  "depart": "reprise",
  "profil": { "commune": "Bordeaux", "specialites": ["mathematiques", "nsi"], "projet": "développeur" },
  "changements": [
    { "champ": "projet", "type": "ajout", "valeur": "développeur", "avant": null, "avant_de": null, "confirme": null },
    { "champ": "commune", "type": "modif", "valeur": "Bordeaux", "lies": { "code_insee": "33063" }, "avant": "Lyon",
      "avant_de": "memoire", "confirme": "ecrit" }
  ],
  "propositions": [ { "n": 1, "champ": "interets", "type": "retrait", "valeur": "médecine" } ],
  "ecartes": ["a_eviter"],
  "liste": { "ajouts": ["psup:8343"], "retraits": [] }
}
```

| Clé | Sens |
|---|---|
| `le` | heure à laquelle le moteur a reçu la question de ce tour (UTC). Le site la range comme `reprise.le` (3.1) ; le moteur s'en sert pour faire vieillir la reprise (4.3). Le site ne s'en sert plus pour décider ce qu'il réapplique (4.2) |
| `depart` | la règle de 4.1 suivie pour le profil de départ de ce tour : `memoire`, `reprise` ou `etat`. Le site fait avancer `livre_jusqu_a` quand elle ne vaut pas `etat` (4.2) |
| `profil` | profil de la conversation après le tour, plat, filtré santé, `formations_citees` coupées aux 27 plus récentes (3.3) : le site le range comme **reprise** de cette conversation, rien d'autre. Une proposition ne l'a pas changé : il porte encore l'ancienne valeur |
| `changements` | **journal du tour**, tiré par le code des appels d'outil exécutés dans ce tour (jamais d'une différence entre deux profils, jamais déduit de la reprise). Pour une liste, une entrée par **élément** visé, jamais la liste entière. Deux sortes seulement (5.5) : une valeur dans une case vide du profil de départ, ou un élément nouveau d'une liste (`ajout`, `confirme` null) ; une proposition du tour précédent confirmée par écrit (`modif` ou `retrait`, `confirme` `ecrit`). Un appel qui redonne la valeur déjà connue ne produit rien. Filtré santé. **C'est la seule source de la mémoire du compte écrite par le moteur.** |
| `lies` | valeurs que le moteur résout avec le champ et qui partent avec lui : `code_insee` d'une `commune` (`fusionner` remet le code avec la commune, `profil.py:92-93`) |
| `avant`, `avant_de` | ce que Claire croyait au début du tour (pour « Annuler » dans Mon compte), et d'où elle le tenait : `memoire` (valeur venue des blocs `profil` ou `compte`), `reprise` (valeur propre à cette conversation), ou null (rien avant). Le site n'affiche un changement comme correction de la mémoire que si `avant_de` vaut `memoire`. |
| `propositions` | les propositions faites dans ce tour, en attente d'un oui (5.5), 3 au plus, **jamais appliquées à la mémoire du compte par le site à la réception**. Le site les range avec la reprise et les renvoie dans `reprise.propositions` ; elles disparaissent d'elles-mêmes à l'envoi suivant, qui porte les siennes |
| `ecartes` | champs dont la valeur **nouvelle** de ce tour a été retirée par le filtre santé, lexique ou contrôle par le modèle (v1.6) (jamais leur contenu) ; la valeur déjà en mémoire reste, elle avait passé le filtre |
| `liste` | ajouts et retraits de Ma liste faits par Claire dans ce tour (outil `ma_liste`). Un ajout = identifiant seul, déjà rendu par un outil dans cette conversation ; **le site construit l'instantané à la réception** (`instantaneDeLaFiche`, route des fiches, `route.ts:81`). Un retrait = identifiant. 3 mouvements par tour au plus : le 4e appel est refusé par l'outil, au modèle (M-L1). |

Pourquoi un journal plutôt qu'un profil plat (relecture de Claudette 1, 2.3, et décision 10 de Matteo) : un champ absent d'un
profil plat ne dit pas s'il a été retiré par Claire, écarté par le filtre ou jamais su ; et le site doit pouvoir montrer
« Claire a noté : tu vis à Bordeaux (avant : Lyon) ». Le retrait devient possible : aujourd'hui `Profil.fusionner` ignore
toute valeur nulle (`profil.py`) ; l'outil gagne `oublier` (PLAN-MOTEUR, 2.4), qui passe toujours par une proposition (5.5).

### 5.3 Ce qui reste dans `done` (affichage et tests seulement)

```json
"memoire": { "v": 1, "lue": true, "blocs_ecartes": [ { "bloc": "resumes", "motif": "trop_longs" } ], "a_change": true,
             "liste_ajouts": ["psup:8343"], "liste_retraits": [],
             "propositions": [ { "n": 1, "champ": "niveau_actuel", "type": "modif", "valeur": "terminale", "avant": "bac+5" } ] }
```

| Clé | Sens |
|---|---|
| `lue` | la mémoire reçue a servi (au moins un bloc) |
| `blocs_ecartes` | blocs non lus et pourquoi : `absente` (bloc entier), `forme`, `trop_long`, `trop_longs`, `sans_compte`, `memoire_coupee` |
| `a_change` | ce tour a des `changements` (case vide remplie, élément ajouté, proposition confirmée par écrit) : le site peut dire « Claire a mis à jour ce qu'elle sait de vous » et rafraîchir Mon compte après l'avis. Une proposition seule ne le met pas à vrai |
| `liste_ajouts` | identifiants ajoutés à Ma liste par Claire dans ce tour, pour « Claire a ajouté X à votre liste » (le nom est dans la trame `formations`) |
| `liste_retraits` | identifiants retirés de Ma liste par Claire dans ce tour, sur demande de l'élève (5.5.5), pour « Claire a retiré X de votre liste. Remettre » (D3). Le nom : le site l'a, c'était une formation de la liste |
| `propositions` | les propositions du tour, pour les boutons (5.5) : `n`, `champ`, `type`, `valeur` (et `lies` pour une commune), `avant` |

Aucune valeur du profil dans `done`, **sauf** `propositions[].valeur` et `avant`, qu'il faut pour écrire « Master devient
Terminale ». Le navigateur ne les range jamais dans son stockage local (`orientai_history_v2`, tests `appareil-partage`) :
les boutons vivent dans l'écran, et disparaissent au rechargement (le oui écrit reste possible, 5.5). Vecteur M-PR15 (site).
L'écriture de la mémoire par le moteur ne se fait que par l'envoi (5.1).

### 5.4 Ce que fait le site à la réception (pour mémoire, détail dans PLAN-SITE)

Sur le modèle de `recevoirCopie` : taille, signature, forme, transaction sur la ligne du tour ; compte et conversation retrouvés
par le tour (`tours.compte_id`, `tours.conversation_hache`) ; revérifie avis v2 sans `sensible` ni `sante_ecartee`, mémoire
allumée à la réception, conversation sans marque détresse ou santé ; idempotence par une colonne `tours.memoire` (0014). Il
range `profil`, `propositions`, `tour_id` et `le` comme reprise, applique `changements` et `liste` avec la date du jour,
chaque élément lié à la conversation d'où il vient ; origines, affichage et règle face à une correction de l'élève :
PLAN-SITE.

**Mémoire éteinte à la réception (v1.2)** : le site range la reprise (profil, propositions, `tour_id`, `le`) et rien d'autre ;
`changements` et `liste` sont ignorés. En v1.1, M-E4 disait « rien écrit » et PLAN-SITE refuse tout l'envoi sur
`profils.memoire` faux (sa réception, point 4) : une conversation en cours, mémoire éteinte, n'aurait alors jamais eu de
reprise, contre 3.1 qui l'envoie. Les autres refus (avis, sensible, santé, déjà écrit) gardent tout l'envoi, reprise comprise.

**Après un oubli (v1.4, 3.1 bis)** : conversation qui a un tour réservé avant `oubli_le` : reprise jamais rangée ; changements
ignorés pour tout tour de cette conversation (point 5) ; `liste` appliquée.

### 5.5 La proposition : un fait retenu ne change qu'après un oui de l'élève

Règle de Matteo (15372, 15378, consigne v11, 2e puce) : quand l'élève dit autre chose que ce que Claire sait de lui, elle
répond avec ce qu'il dit maintenant, signale l'écart, demande, et ne change rien tant qu'il n'a pas dit oui. Cas d'origine :
un élève en master qui demande pour son frère en terminale. Mécanisme posé par Jarvis (ordre 2026-11-14-1815) : **c'est le
code qui retient l'écriture, pas le modèle**. La consigne fait parler Claire ; le code décide de ce qui s'écrit.

#### 5.5.1 Quand le moteur propose au lieu d'écrire

Chaque appel de `mettre_a_jour_profil` est jugé par le code contre le **profil de départ du tour** (4.1), jamais contre une
valeur posée plus tôt dans le même tour :

| Appel | Profil de départ | Effet |
|---|---|---|
| valeur d'un champ simple | case vide | **écrite** : changement `ajout`, `a_change` vrai (« Claire a mis à jour ce qu'elle sait de vous ») |
| valeur d'un champ simple | même valeur | rien |
| valeur d'un champ simple | autre valeur | **proposition `modif`**, rien d'écrit |
| élément d'une liste | absent de la liste | **écrit** : changement `ajout` de l'élément (4, une liste ajoute) |
| élément d'une liste | déjà là | rien |
| `oublier` un champ ou un élément | rempli, présent | **proposition `retrait`**, rien d'écrit |
| `oublier` | vide, absent | rien |
| même appel qu'une proposition en attente du tour précédent, avec un oui écrit valable (5.5.3) | | **écrit** : changement `modif` ou `retrait`, `confirme: "ecrit"` |

- Même valeur : textes comparés sans casse, sans accents ni espaces en trop (supposé suffisant) ; `commune` par `code_insee` ;
  nombres à l'égalité ; listes fermées par leur code.
- Plusieurs appels du tour sur le même champ : le dernier compte, une seule entrée (changement ou proposition).
- Une case vide au départ et remplie plus tôt dans le même tour se réécrit directement : c'est la même parole de l'élève.
- **3 propositions par tour au plus** (mesure de la reprise, 3.3) : au-delà, l'outil répond au modèle « trop de changements à
  la fois », rien n'est proposé.
- **Une même proposition (`champ`, `type`, `valeur`) une seule fois par conversation** : un nouvel appel identique hors oui
  valable ne la refait pas, l'outil répond « déjà demandé ; l'élève peut le corriger lui-même dans Mon compte ». C'est ce qui
  évite de redemander à chaque question sur le frère. Tenu par l'état du moteur ; après une perte d'état, elle peut revenir une
  fois (supposé rare).
- Tour `sensible` : aucune proposition, aucun changement (même règle que 7).
- Mémoire éteinte : même mécanisme, sur le profil de la conversation (la reprise) ; le Oui du bouton ne touche alors que la
  reprise (5.5.4).
- Ce que l'outil rend au modèle pour une proposition (texte du code, **validé tel quel par Matteo (15389)**, avec le bloc de
  la consigne, PLAN-MOTEUR 3.1) : « Pas enregistré : il faut l'accord de l'élève. Ce que tu savais : {avant}. Ce qu'il
  dit : {valeur}. Réponds avec ce qu'il dit maintenant, signale l'écart en une phrase et demande s'il faut mettre à jour. S'il
  dit oui au message suivant, refais le même appel. »
- Le profil de la conversation garde l'ancienne valeur jusqu'au oui. La réponse du tour suit ce que l'élève dit maintenant par
  la consigne (2e puce) et les arguments que le modèle passe aux outils de recherche ; ce n'est pas le profil qui la porte.

#### 5.5.2 Les formes

| Où | Forme | Pour quoi |
|---|---|---|
| `done.memoire.propositions` (5.3) | `{n, champ, type, valeur, lies?, avant}` | les boutons sous la réponse |
| envoi signé, `propositions` (5.2) | `{n, champ, type, valeur, lies?}` | rangées avec la reprise, pour le oui écrit après une perte d'état |
| `memoire.reprise.propositions` (3) | la même, moins celles auxquelles l'élève a répondu par bouton | le oui écrit, côté moteur |

`n` : 1 à 3, unique dans le tour ; une proposition se désigne par (`tour_id`, `n`). `avant` n'est pas dans la reprise : c'est
la valeur que porte encore `reprise.profil`. `type` : `modif` ou `retrait` ; un `retrait` d'élément porte l'élément en
`valeur`, un `retrait` de champ entier porte `valeur` null.

**Ce qui part dans l'envoi signé** : les propositions du tour (jamais appliquées à la mémoire du compte par le site), et les
changements confirmés par écrit, dans `changements` avec `confirme: "ecrit"`. **Ce qui n'y part jamais** : les réponses aux
boutons (le site les a déjà), le message de l'élève, les marqueurs reconnus.

#### 5.5.3 Le oui écrit (moteur)

Au tour N+1, les propositions en attente sont celles du tour N seulement, prises à la même source que le profil de départ
(4.1) : `reprise.propositions` en règles 1 et 2 (élagués par le site des réponses aux boutons), l'état du moteur en règle 3
(l'envoi de N n'est pas encore arrivé). Le site ne renvoie `reprise.propositions` que si le tour de la reprise est le
**dernier tour de cette conversation avant celui-ci** (sa table des tours) : une proposition de N-1, restée dans une reprise
parce que l'envoi de N a été refusé ou perdu, n'est jamais renvoyée.

**Puis le moteur retire des propositions en attente celles qui ont une réponse dans `memoire.reponses`** (D2), quelle que soit
la règle, si `reponses.tour_id` est le tour de ces propositions. Un Oui met la valeur proposée dans le profil de départ (4.1,
étape 4), **sans changement dans l'envoi** : le site l'a déjà rangée comme correction de l'élève (5.5.4). Un Non ne change
rien. En v1.2, en règle 3, les propositions venaient de l'état et un Non au bouton n'arrivait pas au moteur : « Non » puis
« oui » écrit aurait confirmé (M-PR14 ne tenait qu'en règles 1 et 2). Vecteurs M-PR14, M-PR21, M-PR22.

Un appel qui redonne une proposition en attente (même `champ`, `type`, `valeur`, même `code_insee` pour une commune) l'écrit
**seulement si toutes ces conditions tiennent**, vérifiées par le code :

1. elle est en attente du tour N, dans cette conversation (ci-dessus) ;
2. le message de l'élève du tour N+1 porte un **oui** : liste fermée de marqueurs (« oui », « ouais », « d'accord », « ok »,
   « exact », « c'est ça », « vas-y », « mets à jour », « je confirme », ...), et il ne commence pas par « non » ;
3. il ne porte aucun marqueur d'**autrui** (« mon frère », « ma sœur », « mon fils », « ma fille », « un ami », « pour
   quelqu'un d'autre », ...) : « oui, c'est pour mon frère » répond à « ou tu demandes pour quelqu'un d'autre ? », ce n'est pas
   un oui pour sa fiche ;
4. l'avis du tour N est parti en v2 sans `sensible` ni `sante_ecartee` (l'état le sait ; un classement encore en cours compte
   comme santé : dans le doute, rien). Après une perte d'état, une reprise portant des propositions n'existe que si le site a
   accepté l'envoi de N, ce qui suppose déjà cette condition.

Les deux listes de marqueurs sont supposées ; elles se mesurent hors ligne avant le code qui s'y fie (PLAN-MOTEUR, M1 : un banc
de réponses écrites à la main, rappel et refus à tort comptés). Un refus à tort est sans danger : rien ne change, et l'élève
corrige dans Mon compte. Cas connu : un compte de parent (`statut = parent`) parle de son enfant, « oui, mon fils est en
terminale » est refusé par la condition 3 ; le bouton lui reste (5.5.4). Supposé acceptable, à relire au scénario.

Sinon l'appel est jugé comme un appel neuf (5.5.1) : en pratique une proposition déjà faite, donc rien. **Une confirmation ne
redevient jamais une proposition**, et un oui sans proposition en attente ne fait rien d'autre qu'une proposition ordinaire.
Ce qui n'est pas confirmé au tour N+1 est abandonné : l'envoi de N+1 ne porte que ses propres propositions, et l'état oublie
celles de N.

Journal du moteur, sans contenu : `proposition_faite`, `proposition_confirmee`, `confirmation_refusee` avec un motif
(`sans_oui`, `autrui`, `avis_non_sur`, `deja_demande`). Un oui sans proposition en attente n'a pas de motif : c'est un appel ordinaire.

#### 5.5.4 Le oui par le bouton (site)

Sous la dernière réponse : « Mettre à jour : {avant} devient {valeur} ? Oui / Non » ; pour un retrait, « Oublier : {valeur} ?
Oui / Non ». Libellés par la table `libelles` (8.6) ; mots exacts et place : PLAN-SITE. Qui fait quoi, côté site :

1. **Navigateur** : affiche les boutons depuis `done.memoire.propositions`, pour la dernière réponse de la conversation
   seulement, sans rien ranger dans son stockage local. Au clic, il appelle une route du site, avec la session de l'élève :
   `{conversation, tour_id, n, reponse: oui | non, champ, type, valeur, lies}`. Les boutons disparaissent dès que l'élève
   envoie une nouvelle question.
2. **Serveur du site, au clic** : le compte de la session possède la conversation ; `tour_id` est le dernier tour de la
   conversation (sinon refus, la proposition a expiré, comme pour le oui écrit) ; l'avis de ce tour est arrivé, v2, sans
   `sensible` ni `sante_ecartee`, et la conversation n'est marquée ni sensible ni santé (les conditions 3 et 5 de sa réception,
   PLAN-SITE) ; avis pas encore arrivé : **409 `AVIS_ATTENDU`**, le navigateur réessaie (3 fois, 2 s d'écart, supposé assez :
   le classement suit le flux, sa durée n'est pas mesurée ; à mesurer sur les journaux du moteur au lot de la réception, sans
   dépense) ; refus définitif (tour qui n'est plus le dernier, avis non sûr, conversation marquée) : **410
   `PROPOSITION_EXPIREE`**, le navigateur cesse et retire les boutons ; `champ` et `valeur` au schéma fermé et aux bornes, filet
   adresse et téléphone (point 6).
   - « Dernier tour de la conversation », ici, en 5.5.3 et dans M-PR18 : le plus récent par `cree_le` des tours de
     `(compte_id, conversation_hache)` dont l'état n'est pas `rendu` (une réservation rendue avant le flux, `rendreTour`,
     `compteur.ts:260-264`, site 3e24542, lu par Claudette 1). Une reprise plus vieille que la purge des tours (13 mois) ne
     trouve plus son tour : ses propositions ne sont pas renvoyées.
   - **v1.7, le Oui attend l'envoi signé de son tour** (trou trouvé par Claudette 1 : l'avis arrive sain, `avis_sur` passe
     à vrai, l'élève clique Oui sur une valeur que le contrôle santé du moteur va refuser ; sans cette règle, la valeur était
     écrite comme une correction de l'élève avant que l'envoi ne l'écarte). **Oui** : accepté seulement si l'envoi signé de
     ce tour est arrivé et que ses `propositions` (rangées avec la reprise, même `tour_id`) contiennent la proposition
     (`n`, `champ`, `type`, `valeur`) ; envoi pas encore arrivé : 409 `AVIS_ATTENDU`, le navigateur réessaie (5 essais à 2 s,
     supposés, à mesurer à l'essai de bout en bout ; après le dernier : « Ce n'est pas encore possible. Vous pouvez le faire
     dans Mon compte. ») ; arrivé sans elle (refusée par le contrôle, v1.6) : 410 `PROPOSITION_EXPIREE` ; conversation
     d'avant l'oubli : 410. Envoi perdu : le Oui n'aboutit jamais, l'élève corrige dans Mon compte, sans danger. **Non** :
     accepté dès l'avis sûr, comme avant, puisqu'il n'écrit rien. Le bouton peut rester affiché jusque-là : il montre à
     l'élève ses propres mots, dans son navigateur, et rien n'est rangé. Côté moteur, rien ne change : une proposition
     refusée n'est plus en attente dans son état, et un Oui reçu pour elle par `memoire.reponses` n'applique rien.
   - « Avis sûr » se lit sur une colonne à créer, `tours.avis_sur` (migration 0014), posée dans le crochet de l'avis : la table
     des tours ne dit aujourd'hui ni la version de l'avis ni la santé (`0001_comptes.sql:157-181`, relevé de Claudette 1).
3. **Oui** : mémoire allumée, il l'applique à la mémoire du compte **comme une correction de l'élève dans « Voir et
   corriger »** : origine `eleve`, date du clic, `avant` gardé pour « Annuler » (QS-9). Dans tous les cas, il range la
   réponse pour la reprise de cette conversation. **Non** : il range la réponse, rien d'autre.
4. **À l'envoi suivant** de cette conversation, il applique à la reprise les réponses Oui datées après `livre_jusqu_a` (le
   champ prend `valeur`, l'élément part pour un retrait, `lies` avec ; 4.2), retire de `reprise.propositions` toute proposition
   répondue, Oui ou Non, et envoie les réponses du dernier tour dans `memoire.reponses` (3.1), même si la reprise est plus
   ancienne. Les réponses se rangent à part de la reprise venue du moteur : la réception d'un envoi signé arrivé après le clic
   ne les efface pas (M-PR16).
5. Il ne touche pas `compte.classe` sur un Oui à `niveau_actuel` ou `statut` : la table 4.4 ne va que de la classe vers le
   niveau (`bac+1` peut être une Licence 1 ou une première année de BTS). La mémoire, datée du clic, l'emporte sur `classe_le`
   (4.1). **QS-11 A** (tranchée par Jarvis, ordre 2026-11-14-1845) : la classe du compte ne change jamais par un Oui ; le site
   affiche une ligne « Votre classe dans Mon compte reste X. La changer » (mots exacts : PLAN-SITE). Rien côté moteur.
6. Rien ne part au moteur au clic : il l'apprend au tour suivant par `memoire.reponses`, et par la reprise (4.1).

Ce que l'élève peut faire avec le bouton, il peut déjà le faire dans « Voir et corriger » : rien n'y est falsifiable au sens
du contrat (1). Le bouton ne contourne pas la santé : la valeur a passé le filtre du moteur pour être proposée, la route
refuse un tour sensible ou santé, et le moteur refiltre toute mémoire reçue (7, Q6 A).

#### 5.5.5 Ma liste n'a pas de proposition

Q9 A et Q10 A (Matteo 15372) : Claire ajoute quand l'élève le demande ou dit nettement qu'une formation l'intéresse, et ne
retire que sur sa demande. La demande vaut confirmation ; l'ajout se voit (« Ajoutée par Claire ») et se retire d'un geste.
Le code borne l'outil (identifiants rendus, 3 mouvements, 4 bis de PLAN-MOTEUR) ; le respect de la règle se mesure (C7).

**Quand l'outil `ma_liste` existe** (D5) : seulement si `memoire.allumee` vaut `true` et que le bloc `liste` a été lu. Mémoire
éteinte, sans compte, sans billet, `ORIENTIA_MEMOIRE` coupée : l'outil n'est pas offert au modèle, et Claire ne peut pas
annoncer un ajout que le site ignorerait (5.4). `liste_pleine` vrai : un `ajouter` est refusé par l'outil, au modèle (« Ma
liste est pleine : l'élève doit d'abord en retirer une ») ; `retirer` reste permis. Vecteurs M-L5, M-L6, M-L7.

## 6. Le résumé d'une conversation : `POST /v2/court`, usage `memoire`

Troisième usage de la route existante (`src/api/server.py`, `v2_court`), Mistral Small UE, coût au budget. **Consigne dans le
moteur**, pas fournie par le site (les usages `titre` et `resume` reçoivent la leur du site, `CourtRequest.systeme`).

Requête : `{ "usage": "memoire", "messages_eleve": [...], "formations": [...] }` ; au plus 20 questions de 500 caractères et 10
noms de 120. **Pas les réponses de Claire** : un résumé fait de ses réponses recopierait des chiffres hors de leur source.

Réponse : `{ "texte": "<= 240 caractères" | null, "cout_usd": ..., "modele": "mistral-small-2603" }`. `texte` est `null` si
l'entrée ou la sortie touche le lexique santé, si la sortie porte un chiffre absent des messages de l'élève, ou si le modèle
n'a rien rendu d'utilisable. Le secours en cas de `null` : une ligne faite par le site sans modèle, date, titre de la
conversation et formations citées (Q3 A). Consigne du moteur : PLAN-MOTEUR 6, validée telle quelle par Matteo (15372).

- Un résumé par dernier tour d'une conversation (409 au second appel pour le même `tour_id`, comme le titre). Une conversation
  reprise plus tard a un nouveau dernier tour, donc un nouveau résumé.
- Quand : côté site, à la première question d'une nouvelle conversation, **après** le départ du flux (rien n'est ajouté à
  l'attente de l'élève), pour la plus récente sans résumé ou modifiée depuis ; plus un rattrapage dans la tâche quotidienne.
- Conséquence à porter dans les textes : le serveur du site déchiffre la conversation pour en tirer les questions ; le
  commentaire « le serveur ne cherche ni ne lit dedans » (`conversations.ts:2`) et la politique (« pour les retrouver sur vos
  appareils ») changent.

## 7. Santé et détresse

| Barrière | Qui | Quand |
|---|---|---|
| Tour sensible : aucun envoi de mémoire | moteur (`garde_filtre.sensible`) | crise, mal-être, filtre muet |
| Conversation devenue sensible : retrait de tout ce qu'elle a appris, tours d'avant compris | site, crochet de l'avis, sous point de sauvegarde (un échec ne casse jamais le solde) | dès l'avis `sensible` (M-S3) |
| Champ texte touché par la santé : jamais rangé | moteur, variante du lexique `sante.py` pour valeurs courtes | chaque tour, chaque champ texte, chaque changement |
| Tour classé santé par le modèle : aucun envoi | moteur (`sante_ecartee` du comptage, doute = santé) | tour par tour |
| Même contrôle à la réception | site (avis v2) ; sa propre marque santé pour la mémoire (0014), indépendante de la relecture | chaque envoi (M-E2) |
| Outil : consigne de ne rien noter sur la santé | moteur, description de `mettre_a_jour_profil` | à la source |
| Mémoire reçue touchée par le lexique | moteur, écartée champ par champ avant la consigne | défense en profondeur (Q6 A) |
| **Valeurs nouvelles du tour contrôlées par le modèle (v1.6)** : les valeurs texte des `changements` et des `propositions` d'un tour, après le lexique, par un appel SÉPARÉ (Mistral Small, point d'accès UE ; le classement reste à l'octet), dans le fil de l'avis, avant l'envoi ; panne, délai ou réponse illisible = santé (tout refusé) | moteur | chaque tour qui a des valeurs texte nouvelles ; aucun appel sinon |
| Résumé | moteur, lexique sur l'entrée et la sortie | chaque résumé |
| Proposition : jamais dans un tour sensible ; valeur filtrée avant d'être proposée | moteur | chaque proposition (5.5.1) |
| Oui écrit : seulement si l'avis du tour de la proposition est v2 sans `sensible` ni `sante_ecartee` | moteur | 5.5.3, condition 4 |
| Oui par bouton : mêmes conditions que la réception de l'envoi | site | 5.5.4, point 2 |

Les études et métiers de santé restent (« infirmier », « médecine ») : même définition que le lexique (B380, 0 % d'études de
santé écartées).

## 8. Vecteurs partagés

`docs/memoire/CONTRAT-memoire-vecteurs.json`, **généré par un script** (`gen_vecteurs_memoire.py`, sur le modèle de
`docs/comptes/gen_vecteurs_contrat.py`), copié à l'octet dans les deux dépôts, rejoué par leurs tests. Un écart entre ce texte
et les vecteurs est un défaut du texte. Aucun vecteur n'est tapé ici à la main ; la liste fixe ce qu'ils couvrent.

### 8.1 Forme (moteur)

| Id | Entrée | Attendu |
|---|---|---|
| M-F0 | moteur d'avant (sans le champ) reçoit `memoire` | tour servi à l'octet |
| M-F1 | `memoire` absente | tour d'aujourd'hui à l'octet ; `lue = false`, `blocs_ecartes = [{memoire, absente}]` |
| M-F2 | mémoire aux bornes (6 000 caractères) | lue |
| M-F3 | 6 001 caractères | tour servi, rien lu, `blocs_ecartes = [{memoire, trop_long}]` |
| M-F4 | 6 résumés | bloc `resumes` écarté seul (`trop_longs`), profil, liste et reprise lus |
| M-F5 | champ inconnu dans `profil` | champ ignoré, le reste lu |
| M-F6 | code hors liste (`specialites: ["latin"]`) | champ écarté, le reste lu |
| M-F7 | billet `sans_compte` avec `memoire` | tour servi sans elle, `sans_compte`, aucun envoi |
| M-F8 | `liste` avec un identifiant absent de la base | identifiant ignoré, sans erreur |
| M-F9 | `ORIENTIA_MEMOIRE=on` sans comptage | mémoire non lue, `memoire_coupee`, aucun envoi |
| M-F10 | part jamais coupée à toutes ses bornes (3.3) : reprise à ses bornes de schéma (27 formations citées, chaque texte au maximum, accentué, `tour_id` de 64 caractères, 3 propositions à leur pire), `reponses` à 3, `allumee`, `liste_pleine` ; rien d'autre | sous 6 000 caractères, lue entière (mesure : 5 982, `mesures/memoire_incoupable_v13.txt`) |
| M-F11 | conversation qui a cité 28 formations | `profil.formations_citees` de l'envoi : les 27 plus récentes ; l'état du moteur les garde toutes |
| M-F12 | 4 échéances, ou une date mal formée | bloc `echeances` écarté seul, nommé dans `blocs_ecartes` |
| M-F13 | identifiant `psup_app:10010` (16 caractères au plus, mesuré) ; identifiant `univ:abc def` | accepté ; refusé (hors motif) |
| M-F14 | `allumee` absent, ou `"oui"` ; et `allumee = false` avec un bloc `profil` | lu comme éteinte : `reprise` seule, `profil` ignoré, nommé dans `blocs_ecartes` (`forme`) ; outil `ma_liste` absent |

### 8.2 Fusion (moteur)

| Id | Entrée | Attendu |
|---|---|---|
| M-P1 | `reprise.profil.commune = Lyon`, `profil.commune = Paris` récent | Lyon |
| M-P2 | `compte.classe = Licence 1`, `classe_le` 03/09/2026 ; `profil.niveau_actuel = terminale` du 10/06 | `bac+1` |
| M-P3 | `niveau_actuel = terminale` du 10/06/2026, compte absent, le 14/11/2026 | champ vide |
| M-P4 | table 4.4 sur chaque `classe` et `voie` de `listes.ts` | la valeur de la table ; le test du site **casse si `listes.ts` gagne une valeur** absente des vecteurs |

### 8.3 Envoi et journal (moteur produit, site reçoit)

| Id | Entrée | Attendu |
|---|---|---|
| M-J1 | l'élève dit « j'ai déménagé à Bordeaux », reprise Lyon | **v1.2** : `changements = []`, `propositions = [{1, commune, modif, Bordeaux, lies: {code_insee: 33063}}]`, `profil.commune = Lyon` ; confirmé : M-PR5 |
| M-J2 | « finalement plus médecine », `interets = [maths, médecine]` | **v1.2** : `changements = []`, `propositions = [{1, interets, retrait, médecine}]`, `profil.interets = [maths, médecine]` |
| M-J3 | `ma_liste` ajoute un identifiant jamais rendu dans la conversation | refusé par l'outil, absent de `liste.ajouts` |
| M-J4 | tour sans changement, ou appel d'outil qui redonne la valeur connue | `changements = []`, `a_change = false` ; envoi quand même (reprise) |
| M-J5 | proposition confirmée par écrit, sur une valeur tenue de la reprise ; sur une valeur tenue du compte | `avant_de = reprise` ; `avant_de = memoire` ; `confirme = ecrit` dans les deux |
| M-L1 | 4 ajouts à Ma liste dans un tour | 3 gardés, le 4e refusé par l'outil |
| M-L2 | = M-J3 (identifiant non rendu) | refusé par l'outil |
| M-L3 | Ma liste à 200, ajout reçu | refusé côté site, l'élève le voit |
| M-L4 | site : ajout reçu dont la fiche est introuvable | ajout refusé et compté, le reste appliqué |
| M-L5 | mémoire éteinte (`allumee = false`), l'élève demande « ajoute-la à ma liste » | outil `ma_liste` absent du catalogue offert au modèle ; `liste.ajouts` vide ; aucune phrase « je l'ajoute » n'est rendue vraie par le code |
| M-L6 | `liste_pleine = true`, `ma_liste` ajouter ; puis retirer | ajouter refusé par l'outil (« liste pleine »), `liste.ajouts` vide ; retirer accepté |
| M-L7 | l'élève demande de retirer une formation de sa liste, Claire appelle `ma_liste` retirer | `done.memoire.liste_retraits = [id]` et `liste.retraits = [id]` dans l'envoi |
| M-E1 | envoi signé au secret des avis ou des copies | 401 (site) |
| M-E2 | tour dont l'avis est v1, ou v2 avec `sante_ecartee` vrai ou illisible | 204, rien écrit (site) ; et le moteur n'envoie pas (moteur) |
| M-E3 | envoi pour un tour déjà écrit | 204, rien de plus (site) |
| M-E4 | mémoire éteinte entre la question et l'envoi ; mémoire éteinte dès la question | 204 ; reprise rangée (profil, propositions, `tour_id`, `le`), `changements` et `liste` ignorés (site, v1.2) |
| M-E5 | `profil.commune` avec une adresse e-mail ou un téléphone | champ refusé (site, filet comme CP-R7) |

### 8.4 Santé et détresse

| Id | Entrée | Attendu |
|---|---|---|
| M-S1 | tour `sensible` | aucun envoi de mémoire |
| M-S2 | `interets` devient `["dyslexie", "maths"]` | `profil.interets = ["maths"]`, `ecartes = ["interets"]`, aucun changement « dyslexie » |
| M-S3 | site : conversation devenue sensible au 3e tour | éléments venus de cette conversation retirés, ceux des autres gardés |
| M-S4 | `interets = ["médecine", "travailler avec des enfants autistes"]` | gardés |
| M-S5 | `profil.projet` reçu = « avec mon TDAH, un métier calme » | écarté avant la consigne |
| M-S6 | `/v2/court` usage `memoire` dont un message touche le lexique | `texte = null` |
| M-S7 | site : tour 3 avec `sante_ecartee`, champs appris aux tours 1 et 2 | tours 1 et 2 gardés, rien du tour 3 |
| M-S8 (v1.6) | changement « varices sévères » (case vide) et proposition « polyarthrite », non vus par le lexique, refusés par le contrôle | absents de `changements`, `propositions` et `profil` de l'envoi, `ecartes` nommé ; retirés aussi de l'état du moteur (le « oui » écrit du tour suivant ne les confirme pas) ; site : 410 au clic de la proposition |
| M-S8 bis (v1.7) | site : clic Oui entre l'avis sûr et un envoi qui ne porte pas la proposition (refusée par le contrôle) | rien d'écrit : 409 tant que l'envoi manque, 410 à son arrivée ; levier `oui_avant_envoi` : rouge ; moteur : un Oui reçu pour cette proposition n'applique rien |
| M-S9 (v1.6) | contrôle en panne, ou réponse illisible | toutes les valeurs texte nouvelles du tour écartées (doute = santé) ; aucune valeur fermée (code, nombre, commune) n'est touchée |
| M-S10 (v1.6) | tour sans valeur texte nouvelle | aucun appel au contrôle, coût nul |

### 8.5 Reprise et corrections

| Id | Entrée | Attendu |
|---|---|---|
| M-R1 | état du moteur perdu (levier `profil_perdu`), `reprise` et `history` envoyés | profil de départ = reprise ; Claire ne redemande pas la ville (scénario de Matteo) |
| M-R2 | mémoire éteinte : `reprise` seule | profil de départ = reprise, rien du compte |
| M-R3 | site : mémoire éteinte puis rallumée, Ma liste de 5 formations | au tour suivant, `profil` et `resumes` vides, `liste` portant les 5 identifiants, `allumee = true` |
| M-C1 | site : l'élève corrige sa ville après `livre_jusqu_a` | la reprise envoyée porte la correction |
| M-C2 | site : changement `retrait` reçu sur un élément d'origine `eleve` plus récent que le tour | élément gardé |
| M-C3 | l'envoi de N est perdu (`memoire_perdue`) ; l'élève corrige sa ville (Lyon devient Paris) avant N+1 ; moteur à état vivant | N+1 : reprise de N-1 corrigée envoyée, moteur en règle 3, `depart = etat`, `livre_jusqu_a` inchangé ; N+2 : la reprise envoyée porte Paris, le moteur part de Paris, `depart = reprise` ; levier `depart_toujours_reprise` : rouge |
| M-C4 | « oui » pour Bordeaux confirmé par écrit dans la conversation B ; question suivante dans A, ouverte, reprise Lyon | la reprise de A envoyée porte Bordeaux ; le moteur part de Bordeaux ; aucune proposition dans A |

### 8.6 Libellés

Table `libelles` : chaque code des listes fermées de `src/v2/profil.py` et son libellé, extraite du code par le script. Elle
sert aussi aux boutons de proposition (« bac+5 » s'affiche par son libellé).

### 8.7 Proposition et confirmation (v1.2, section 5.5)

Joués hors ligne avec la doublure du modèle : chaque vecteur fixe les appels d'outil que fait le modèle et les messages de
l'élève, et vérifie ce que le code écrit. Un vecteur sur deux tours porte les deux tours. `avant` désigne le profil de
départ (4.1).

| Id | Entrée | Attendu |
|---|---|---|
| M-PR1 | case remplie, autre valeur : départ `commune = Lyon`, appel `commune = Bordeaux` | `changements = []`, une proposition `modif` (`lies.code_insee` résolu), `profil.commune = Lyon`, `a_change = false` ; l'outil rend le texte de proposition au modèle |
| M-PR2 | même valeur : départ `commune = Lyon`, appel `commune = lyon` | rien : ni changement ni proposition |
| M-PR3 | case vide : départ sans `projet`, appel `projet = développeur` | `changements = [{projet, ajout}]`, aucune proposition, `a_change = true` |
| M-PR4 | `oublier` une case remplie : départ `interets = [maths, médecine]`, `oublier = ["interets:médecine"]` ; et `oublier = ["commune"]` avec `commune = Lyon` | propositions `retrait` (élément `médecine` ; champ entier, `valeur` null) ; rien d'écrit ; `oublier` d'une case vide : rien |
| M-PR5 | oui écrit après une proposition : tour N = M-PR1 ; tour N+1, message « oui », appel `commune = Bordeaux` | `changements = [{commune, modif, Bordeaux, avant: Lyon, confirme: ecrit}]`, aucune proposition, `a_change = true` |
| M-PR6 | oui écrit sans proposition préalable : tour N sans proposition ; tour N+1, message « oui », appel `commune = Bordeaux` sur départ Lyon | rien d'écrit ; une proposition ordinaire (5.5.1), journal `proposition_faite` ; aucune `confirmation_refusee` (il n'y avait rien à confirmer) |
| M-PR7 | proposition non confirmée : tour N = M-PR1 ; tour N+1, question sans oui et sans appel ; tour N+2, « oui », appel `commune = Bordeaux` | N+1 : envoi sans proposition, la proposition de N abandonnée ; N+2 : rien d'écrit, aucune proposition, outil « déjà demandé », motif `deja_demande` |
| M-PR8 | « pour mon frère » : départ `niveau_actuel = bac+4`, message « mon frère est en terminale, quelles prépas pour lui ? », appel `niveau_actuel = terminale` | réponse servie en entier (flux jusqu'à `done`) ; une proposition `modif` ; `profil.niveau_actuel = bac+4` |
| M-PR9 | « oui » pour autrui : tour N = M-PR8 ; tour N+1, message « oui, c'est pour mon frère », appel `niveau_actuel = terminale` | rien d'écrit, motif `autrui` |
| M-PR10 | message négatif : tour N = M-PR1 ; tour N+1, « non, je suis toujours à Lyon, ok ? », appel `commune = Bordeaux` | rien d'écrit (commence par « non »), motif `sans_oui` |
| M-PR11 | tour `sensible` avec un appel qui contredit le départ | aucune proposition, `done.memoire.propositions = []`, aucun envoi |
| M-PR12 | proposition du tour N dont l'avis porte `sante_ecartee` (ou classement encore en cours) ; tour N+1, « oui » et même appel | moteur : rien d'écrit, motif `avis_non_sur` ; site : Oui du bouton refusé (409 tant que l'avis manque, refus ensuite) |
| M-PR13 | site : Oui au bouton sur `commune` | mémoire du compte : `commune = Bordeaux`, origine `eleve`, `avant = Lyon` ; reprise envoyée au tour suivant : `commune = Bordeaux`, proposition retirée, même `tour_id` ; moteur à état vivant : départ `Bordeaux` (4.1, règle 2) |
| M-PR14 | site et moteur : Non au bouton, puis « oui » écrit et même appel au tour suivant ; en règle 2 et en règle 3 (envoi de N pas encore arrivé) | dans les deux règles : proposition retirée par `memoire.reponses`, rien d'écrit, motif `deja_demande` |
| M-PR15 | site : `done.memoire.propositions` reçu, puis rechargement de la page ; et appareil partagé | aucune proposition dans le stockage local ; boutons absents après rechargement |
| M-PR16 | site (v1.7) : clic Oui avant l'envoi signé de son tour ; puis clic Oui après cet envoi | avant : 409 `AVIS_ATTENDU`, rien écrit ; après : accepté, la réponse, rangée à part, survit à la réception de l'envoi du tour suivant, appliquée à la reprise à l'envoi suivant (clic daté après `livre_jusqu_a`) ; levier `oui_avant_envoi` : rouge |
| M-PR17 | moteur à état vivant, `reprise.tour_id` d'un tour plus ancien (envoi de N pas arrivé) ; tour N+1, « oui » et même appel qu'une proposition de N | proposition prise dans l'état : écrite, `confirme: ecrit` |
| M-PR18 | état perdu, `reprise.propositions` d'un tour qui n'est pas le dernier de la conversation | site : `reprise.propositions` non envoyées ; moteur : rien à confirmer |
| M-PR19 | 4 appels contradictoires dans un tour ; puis le même appel répété dans un tour suivant sans oui | 3 propositions, la 4e refusée au modèle ; la répétition : rien, motif `sans_oui` (la proposition du tour d'avant est encore en attente, 5.5.3), et l'outil répond « déjà demandé » |
| M-PR20 | liste : départ `interets = [maths, médecine]`, appel `interets = [maths, jeux vidéo]` | `changements = [{interets, ajout, jeux vidéo}]`, `médecine` gardé (4, une liste ajoute) |
| M-PR21 | règle 3, `reponses = {tour N, [{1, non}]}`, puis appel identique à la proposition sans oui écrit | proposition plus en attente ; rien d'écrit ; levier `reponses_ignorees` : rouge |
| M-PR22 | règle 3, `reponses = {tour N, [{1, oui}]}` sur `commune = Bordeaux` | profil de départ `Bordeaux` ; `changements = []` (le site a déjà rangé la correction) ; `profil.commune = Bordeaux` dans l'envoi |

Leviers de falsification (PLAN-MOTEUR 7) : `proposition_ignoree` (l'écriture directe revient) doit faire rougir M-PR1, M-PR4
et M-PR8 ; `confirmation_libre` (conditions 1 à 4 de 5.5.3 coupées) doit faire rougir M-PR6, M-PR7, M-PR9, M-PR10, M-PR12 ;
`liste_remplace` (l'ancienne fusion des listes) doit faire rougir M-PR20 ; `depart_toujours_reprise` (le moteur dit `reprise`
en règle 3) doit faire rougir M-C3 ; `reponses_ignorees` doit faire rougir M-PR14 en règle 3 et M-PR21 ; `liste_sans_garde`
(l'outil offert mémoire éteinte, plafond ignoré) doit faire rougir M-L5 et M-L6.

### 8.8 Oubli (v1.4, 3.1 bis)

| Id | Entrée | Attendu |
|---|---|---|
| M-O1 | site : A ouverte, `commune = Lyon` ; « Tout oublier » ; tour suivant dans A, état du moteur vivant, l'envoi porte `profil.commune = Lyon` ; puis état perdu (2 h), nouvelle question dans A | la reprise de A n'est **pas** rangée ; au tour d'après, `reprise` absente et `profil` sans Lyon ; levier `reprise_apres_oubli_rangee` : rouge |
| M-O2 | moteur : état perdu, `reprise` absente, `profil` vide, `compte.classe = Terminale` récent | profil de départ = `{niveau_actuel: terminale, statut: lyceen}` seul, `depart = memoire` ; aucune autre source |
| M-O3 | site : envoi d'un tour réservé avant `oubli_le`, arrivé après l'oubli, avec `changements` (`commune = Lyon`, `ajout`) et une reprise | changements ignorés, reprise non rangée ; `modif` d'un tour postérieur sur une case vide de la mémoire : rangé comme `ajout`, `avant` null |
| M-O4 | site (3.1 bis, point 5) : conversation A d'avant l'oubli, tour postérieur, changement `commune = Lyon` `ajout` (rappel tiré de l'historique) ; même tour avec `liste.ajouts = [id]` | changement ignoré ; ajout à Ma liste appliqué ; levier `changements_apres_oubli` : rouge |
| M-O5 | site (3.1 bis, points 6 et 7) : rattrapage des résumés après l'oubli ; clic Oui sur une proposition d'un tour d'avant l'oubli | aucun appel `/v2/court` usage `memoire` pour A ; 410 `PROPOSITION_EXPIREE`, rien écrit |

## 9. Ce que ce contrat ne fixe pas

- Mon compte (voir, corriger, effacer, interrupteur), passage de Ma liste sur le compte, quand résumer : PLAN-SITE.
- Les relances : RELANCES.md (partie moteur : `RELANCES-partie-moteur.md`). Tranché par Matteo (15376) : la phrase de Claire
  dans sa réponse et le lien « Faire le point avec Claire » de l'e-mail existant ; ni carte ni calendrier dans le site.
- La consigne de Claire : PLAN-MOTEUR 3.2, validée par Matteo (15372, 15378). Le bloc de mémoire écrit par le code
  (PLAN-MOTEUR 3.1, trois lignes) et le texte que l'outil rend pour une proposition (5.5.1) : **validés tels quels (15389)**.
- Les mots et la place des boutons de proposition, et la ligne « Votre classe dans Mon compte reste X » (QS-11 A) : PLAN-SITE.
- Les libellés des rubriques dans Mon compte, au vous : table du site (4).
- **Écarté par Matteo (15392) : l'oubli dans une conversation déjà ouverte (QS-12 B).** Gardé en note, au cas où on y
  reviendrait. Conception : le site envoie `memoire.oubli_le` ; le moteur repart d'un profil vide quelle que soit la règle de
  4.1, abandonne les propositions, retient l'heure pour ne pas réappliquer l'oubli, et renvoie `oubli_vu` dans chaque envoi ;
  le site vide les reprises du compte, renvoie `oubli_le` jusqu'au premier envoi qui le renvoie, et ignore reprise et
  changements d'un tour lancé avant l'oubli. Une reprise vide seule ne suffisait pas : elle est ignorée en règle 3. Coût
  estimé vers 0,5 j (moteur 0,25 j, site supposé 0,25 j), et la borne des formations citées tombait à 26
  (`mesures/memoire_incoupable_v13.txt`, lignes « avec oubli_le »). Limite : la conversation visible reste
  sous les yeux de Claire ; elle oublierait ce qu'elle a retenu, pas ce que l'élève a écrit plus haut. **v1.4** : la part
  « site » de cette conception (reprises vidées, envoi d'un tour d'avant l'oubli ignoré) est reprise en 3.1 bis, sans drapeau
  vers le moteur ; seule la part « moteur » reste écartée.
- Les textes qui changent le jour de l'allumage, ensemble : fiche « Comment je fonctionne » (moteur, « profil effacé après
  2 h », l.10), politique du site (« une conversation reste en mémoire 2 heures, puis disparaît », section 4).

## 10. Ce que ce contrat n'établit pas

- Le format des identifiants et la taille de la reprise sont mesurés (3.3). Restent supposés : 6 000 caractères pour le tout
  et 30 identifiants pour Ma liste, la fenêtre de 21 jours des échéances, la marge de 20 caractères des identifiants ; mesurés
  sur le scénario de Matteo.
- La variante courte du lexique santé n'existe pas : rappel et sur-exclusion à mesurer avant de s'y fier (PLAN-MOTEUR, M1).
- Que GLM se serve de la mémoire sans le dire, signale l'écart et demande quand l'élève le contredit, refasse le même appel
  après un oui, et n'ajoute à Ma liste que selon la règle : non mesuré, objet de la mesure de fin (PLAN-MOTEUR, section 8).
- Les marqueurs du oui et d'autrui (5.5.3) et la comparaison « même valeur » (5.5.1) : supposés, banc hors ligne au lot M1.
- Que 3 propositions par tour suffisent (la borne vient de la taille de la reprise, mesurée, pas de l'usage) et qu'une
  proposition refusée revienne rarement après une perte d'état : supposé. De même 27 formations citées dans la reprise : borne
  de taille, mesurée, pas d'usage.
- Deux conversations ouvertes en même temps qui remplissent la même case vide avec deux valeurs : chacune l'a jugée vide, la
  plus récente gagne dans la mémoire, puis dans l'autre conversation (4.2). Sans proposition. Supposé rare, non mesuré.
- Le délai entre `done` et l'avis (classement), qui règle les 409 du bouton : non mesuré (5.5.4, point 2).

## 11. Ce qui a changé

| v0 | v1 | Raison |
|---|---|---|
| `done.memoire.profil` par le navigateur | envoi signé du moteur après l'avis ; `done` n'a plus que des marques | Claudette 1, point 1 (4 défauts) ; Jarvis d'accord |
| profil plat « la différence est à retenir » | journal `changements` ; profil plat = reprise seule | décision 10 ; Claudette 1, 2.3 |
| `formations_interet` | `liste` (Ma liste, 30 identifiants) et outil `ma_liste` | décision 9 |
| `compte.maj_le` | `compte.classe_le`, colonne à créer | Claudette 1, point 2 : `modifie_le` bouge pour un rien |
| mémoire éteinte : `compte` et `reprise` | `reprise` seule (Q7) | Claudette 1, 2.1 |
| `motif` unique ; M-F4 à trancher | `blocs_ecartes` ; M-F4 : bloc écarté seul | Claudette 1, point 4 |
| lexique seul sans comptage | la mémoire exige le comptage | Claudette 1, point 3 |
| origine par champ | origine et conversation par élément, côté site ; le moteur ne voit que valeur et date | Claudette 1, point 3 |
| ordre de coupe absent | résumés, liste, profil ; jamais la reprise | Claudette 1, 2.7 (liste ajoutée) |
| règle « champ inconnu ignoré » implicite | écrite, M-F0 | Claudette 1, 2.9 |
| vecteurs | + M-F0, M-F9, M-J1 à M-J5, M-L1 à M-L4, M-E1 à M-E5, M-S7, M-C1, M-C2 | Claudette 1, sections 3 et 3 bis ; décisions 9 et 10 |
| `avant` seul | `avant` et `avant_de` ; `liste_ajouts` dans `done` | Claudette 1, 3 bis, points 2 et 6 |

De la v1 à la v1.1 (seconde relecture de Claudette 1, section 5, et Jarvis) :

| v1 | v1.1 | Raison |
|---|---|---|
| ajout à Ma liste avec instantané (5.2) | identifiant seul ; le site construit l'instantané ; M-L4 devient un vecteur site | texte contradictoire (5.2 contre M-L4) ; préférence de Claudette 1 et de Jarvis : une seule source de l'instantané, la route des fiches |
| `avant_de` à 5 valeurs | `memoire`, `reprise` ou null | M-J5 l'attendait ; `compte` est une source de la mémoire, `conversation` une part de la reprise |
| origine `conversation`/`eleve` (3.1) et `conversation`/`claire` (5.4) | l'origine ne sort pas du site, renvoi à PLAN-SITE | texte contradictoire |
| bloc `echeances` absent | ajouté (3, 3.1, 3.3, M-F12) | la relance R1 en a besoin |
| reprise sans borne propre | `formations_citees` coupées à 30 par le moteur ; mesure de la reprise aux bornes ; M-F10, M-F11 | condition de Claudette 1 sur l'ordre de coupe ; mesure : 6 402 caractères à 100 citées |
| motif d'identifiant supposé | motif mesuré sur la base servie ; M-F13 | demande de Jarvis : la source est la base |
| Licence 1 en point ouvert (`bac_obtenu` ?) | tranché : année suivie, Licence 1 = `bac+1` ; M-P2 corrigé | `metiers.py:120` |

De la v1.1 à la v1.2 (décisions de Matteo 15372, 15376, 15378 ; mécanisme de Jarvis, ordre 2026-11-14-1815) :

| v1.1 | v1.2 | Raison |
|---|---|---|
| décision 10 : Claire corrige ou retire elle-même | **Claire corrige après confirmation** : case remplie et autre valeur, ou `oublier` d'une case remplie, donnent une proposition, rien d'écrit (5.5) | Matteo 15372 et 15378 ; mécanisme de Jarvis, tenu par le code |
| `changements` : ajout, modif, retrait du tour | ajout dans une case vide ou élément nouveau ; modif et retrait seulement confirmés par écrit (`confirme`) | idem |
| aucune proposition | `propositions` dans `done` (boutons), dans l'envoi et dans `reprise` (oui écrit) ; 3 par tour, une fois par conversation | demande de Jarvis : forme dans `done`, forme en attente, deux chemins du oui |
| aucun « oui » | oui écrit au tour suivant, 4 conditions du code (5.5.3) ; bouton appliqué par le site comme une correction de l'élève (5.5.4) | « seule une proposition du tour précédent [...] sans boucle » (ordre) |
| une liste donnée à l'outil remplace la liste | elle ajoute ; un élément ne part que par `oublier` | sinon un oubli du modèle retire sans proposition (`profil.py:89-91`) |
| reprise lue après une perte d'état seulement | lue aussi à état vivant quand elle vient du dernier tour (4.1, règle 2) | défaut de la v1.1 : une correction de l'élève (M-C1) n'atteignait pas une conversation vivante ; le bouton en dépend |
| `reprise = {le, profil}`, `le` non défini | `{le, tour_id, profil, propositions}` ; `le` = heure de la question, donnée par le moteur dans l'envoi (`le`) | le clic peut arriver avant l'envoi signé : daté sur la réception, il serait ignoré |
| M-E4 : mémoire éteinte, rien écrit | la reprise se range quand même | sans elle, la conversation en cours se perd mémoire éteinte, contre 3.1 ; écart avec PLAN-SITE (réception, point 4) |
| reprise mesurée à 5 072 | 5 814 avec `tour_id` et 3 propositions ; 6 030 avec 4 | `mesures/reprise_max_v12.txt` |
| `done` sans aucune valeur | `propositions[].valeur` et `avant`, jamais rangés dans le navigateur (M-PR15) | il faut écrire « Master devient Terminale » ; l'envoi signé arrive après |
| M-J1, M-J2, M-J5 | réécrits (proposition, puis confirmation) ; M-F10 refait aux nouvelles bornes ; M-PR1 à M-PR20 | demande de Jarvis (8 cas) ; les 12 autres couvrent une règle de 5.5 chacun |
| résumés : secours ouvert (Q3) | ligne sans modèle (Q3 A) ; consigne validée | Matteo 15372 ; Q3 tranchée par Jarvis (POUR-MATTEO) |
| conversation supprimée : QS-4 ouvert | son résumé part, ce qu'elle a appris reste | Matteo 15372 |
| mémoire éteinte : QS-2 ouvert | tout effacé ; reprise seule pendant | Matteo 15372 |
| relance : forme ouverte | phrase de Claire (R1) et lien de l'e-mail ; `echeances` gardé | Matteo 15376 |

De la v1.2 à la v1.3, **figée** (relecture de Claudette 1, `RELECTURE-CONTRAT-C1-v1.2.md` ; ordre 2026-11-14-1845 ; Matteo
15389, 15392) :

| v1.2 | v1.3 | Raison |
|---|---|---|
| texte de statut libre | **FIGÉ v1.3** en tête, et la règle de changement (Jarvis et les deux côtés, nouvelle version) | ordre 2026-11-14-1845 |
| 4.2 : correction « d'origine `eleve` datée après `reprise.le` » | `depart` dans l'envoi ; le site réapplique tout changement venu d'ailleurs que la conversation, daté après `livre_jusqu_a`, jusqu'à ce que le moteur dise l'avoir lue ; M-C3, M-C4 | D1 : une correction se perdait pour de bon après un envoi perdu ou en retard (cas pas à pas de Claudette 1) ; un oui donné dans une autre conversation n'arrivait jamais |
| 4.1 règle 3 : « un tour de retard, au pire » | phrase fausse retirée ; renvoi à 4.2 | D1 |
| Non au bouton ignoré en règle 3 | `memoire.reponses` (dernier tour, 3 au plus), lu quelle que soit la règle ; Oui mis au profil de départ sans changement ; M-PR14 réécrit, M-PR21, M-PR22 | D2 |
| `done` sans retrait de Ma liste | `done.memoire.liste_retraits` ; M-L7 | D3 |
| rallumage : « `liste` repart vide » | Ma liste reste et est de nouveau envoyée ; M-R3 | D4 ; QS-5 |
| `ma_liste` offert même mémoire éteinte ; liste pleine inconnue du moteur | outil offert seulement si `allumee` vrai et `liste` lue ; `liste_pleine` ; M-L5, M-L6 | D5 |
| mémoire allumée déduite des blocs | `memoire.allumee`, absent = éteinte ; M-F14 | D5 demande au moteur de savoir l'état ; règle 10 : le site le dit, le moteur ne le déduit pas |
| 30 formations citées dans la reprise | **27** : la part jamais coupée (reprise, `reponses`, `allumee`, `liste_pleine`) fait 6 001 caractères à 28, 5 982 à 27 ; M-F10, M-F11 refaits | `mesures/memoire_incoupable_v13.txt` |
| ordre de coupe sans échéances ni `compte` | résumés, échéances, liste, profil, `compte` ; part jamais coupée nommée | défaut de la v1.2, vu en mesurant la part jamais coupée |
| `reprise.le` sans usage moteur | sert au vieillissement de la reprise (4.3) ; le site ne s'en sert plus pour décider | D1 ; une conversation de juin rouverte en novembre |
| bouton : 409 seul ; « dernier tour » et « avis sûr » non définis | 409 `AVIS_ATTENDU`, 410 `PROPOSITION_EXPIREE` ; « dernier tour » défini sur la table des tours ; `tours.avis_sur` (0014) | précisions de Claudette 1 (sa section 3) |
| 5.5.4 point 5 : « proposer de changer la classe : PLAN-SITE » | QS-11 A : la classe du compte ne change jamais par un Oui ; une ligne l'annonce | Jarvis, ordre 2026-11-14-1845 |
| QS-12 ouverte | A : une conversation ouverte n'oublie pas ; la conception de B gardée en section 9 | Matteo 15392 |
| libellés au tu dans la table 4 | clés seules ; libellés affichés du site, au vous | décision de Jarvis, ordre 2026-11-14-1845 |
| 4.3 : `rappels-dates.ts:140` | `rappels-dates.ts:23-24` | référence fausse (105 lignes), relevée par Claudette 1 |
| bloc de mémoire et texte de l'outil « à valider » | validés tels quels | Matteo 15389 |
| leviers | + `depart_toujours_reprise`, `reponses_ignorees`, `liste_sans_garde` | règle 9 : chaque garantie neuve sait échouer |

De la v1.3 à la v1.4, **figée** (écart de sens relevé par Claudette 1 ; décision de Jarvis, 14/11 ; points 5 à 7 et `compte` tranchés par Jarvis ; règle de Claudette 1 retenue à la
place de la première règle de Jarvis, qui fuyait par la règle 3 de 4.1) :

| v1.3 | v1.4 | Raison |
|---|---|---|
| QS-12 A : à l'oubli, les reprises ne sont pas vidées | `profils.oubli_le` ; reprises de toutes les conversations vidées ; conversation qui a un tour d'avant l'oubli : reprise jamais plus rangée (3.1 bis, points 1 à 3) | une conversation rouverte des jours après retrouvait la valeur oubliée par la règle 1 ; Matteo (15392) visait la conversation déjà ouverte ; droit à l'effacement |
| changements d'un envoi appliqués quelle que soit l'heure de l'oubli | ceux d'un tour d'avant l'oubli ignorés ; `modif` sur case vide rangé en `ajout`, `avant` null (point 4) | correctif de Claudette 1 |
| (rien) | proposés par Claudette 2, tranchés oui par Jarvis : changements de toute la conversation d'avant l'oubli ignorés (point 5), pas de résumé pour elle (point 6), bouton d'avant l'oubli en 410 (point 7) | trois chemins restés ouverts : historique relu par le modèle, résumé refait, `avant` d'un Oui |
| `compte` après l'oubli : non dit | gardé (réglages de Mon compte) ; confirmé par Jarvis | QS-2 A n'efface que `profil` et `resumes` |
| vecteurs | + M-O1 à M-O5 (8.8) ; leviers site `reprise_apres_oubli_rangee`, `changements_apres_oubli` | règle 9 |
| moteur | inchangé | QS-12 A : aucun drapeau vers le moteur |

**v1.4, précisions de lecture (M0, Jarvis 14/11)**. Elles ne changent aucune forme : ce sont des lectures du texte, codées au
lot M0 (`src/api/memoire.py`) et figées dans les vecteurs (`CONTRAT-memoire-vecteurs.json`), acceptées par Jarvis sans
nouvelle version.

| Point | Lecture retenue | Vecteur |
|---|---|---|
| Champ inconnu de `profil`, code hors liste | le champ est ignoré ou écarté seul, et nommé `{bloc: "profil.<champ>", motif: "forme"}` (3.3 : « le moteur ne tronque jamais en silence ») | M-F5, M-F6 |
| Identifiant hors motif dans `liste` | cet identifiant seul est refusé, le bloc reste lu ; `{liste, forme}` nommé une fois | M-F13 |
| Mémoire éteinte avec des blocs du compte | chaque bloc présent parmi `compte`, `profil`, `liste`, `liste_pleine`, `resumes`, `echeances` est nommé `forme` et n'est pas lu ; `allumee` absent ou non booléen est nommé `{allumee, forme}` ; sans billet, motif `sans_compte`, comme un visiteur | M-F14, M-F14b, M-F14c, M-F7b |
| Propositions de la reprise | lues sur leur forme seule (`valeur` de 120 caractères au plus, borne de la mesure de 3.3), pas contre le champ visé ; la valeur se vérifie contre le champ à l'usage (lot M2). `n` unique dans le tour (5.5.2) : la mesure de 3.3 donnait `n = 3` aux trois propositions, le vecteur prend 1, 2, 3, même taille (5 982) | M-F10 |
| Oui écrit, conditions 2 et 3 (5.5.3) | le message n'est fait que de mots permis : le oui et les formules de confirmation, des mots à la première personne qui ne désignent personne d'autre, et les mots de la **valeur proposée** (jamais `avant` : « non, toujours Master » ne passe pas). **Tout mot hors de la liste vaut un marqueur d'autrui** ; un nom propre n'est permis que s'il est dans la valeur proposée. Ajoutée après les témoins figés 2 à 4 (faux oui pour un proche : 2 sur 12 avec une liste, 1 sur 15 puis 9 sur 15 avec une règle de structure) ; faux oui nul par construction. Option C de Jarvis, 14/11 ; le site n'est pas touché | M-PR5, M-PR9, M-PR10 ; `docs/memoire/bancs/` |
| `/v2/court` usage `memoire`, mémoire coupée, sans billet ou `sans_compte` (6, 3.2) | **403 `MEMOIRE_COUPEE`** ; le site, mémoire coupée, n'appelle pas et garde sa ligne de secours (Q3 A) | `tests/memoire/test_memoire_m3_court.py` |
| Un résumé par tour (6, 409) | le registre vit en mémoire vive du moteur : un redémarrage l'oublie, un résumé peut alors être refait une fois ; le budget reste la borne, comme pour les titres. **Limite connue** | idem |
| Essais de l'envoi (5.1) | ceux de la copie : un essai, un second à 5 s sur erreur réseau ou 5xx ; succès = **204** du site ; sinon `memoire_perdue` au journal | `tests/memoire/test_memoire_m3.py` |
| Date des résumés dans la consigne (PLAN-MOTEUR 3.1, 2e ligne) | jour et mois en français tirés de la date ISO (« 12 novembre ») | `test_le_gabarit_d_exemple_du_bloc_n_est_jamais_servi` |
| Résumés et santé (6, 7 ; relevé de Claudette 1, validé par Jarvis le 14/11) | **aucun résumé, ni ligne de secours**, pour une conversation marquée `conversations_sante` ou sensible, ou commencée avant l'oubli (la ligne de secours reprend le titre, que le lexique ne voit pas) ; un résumé rangé avant la marque reste mais n'est jamais refait (comme M-S7) ; la détresse l'efface (M-S3). C'est le site qui n'appelle pas : le moteur ne reçoit aucun identifiant de conversation sur `/v2/court` et ne connaît pas la marque, il garde le lexique sur l'entrée et la sortie | site : levier `resume_conversation_sante` ; scénario de Matteo, C3 |

De la v1.4 à la v1.5, **figée** (écart trouvé en codant le lot M2, accord de Jarvis du 14/11) :

| v1.4 | v1.5 | Raison |
|---|---|---|
| M-PR19, 2e tour : « rien, `deja_demande` » | « rien, motif `sans_oui`, et l'outil répond « déjà demandé » » | la proposition du tour 1 est encore en attente au tour 2 ; 5.5.3 juge d'abord les conditions (pas de oui : `sans_oui`), puis l'appel comme neuf, donc une proposition déjà faite : rien, et l'outil le dit. C'est le cas de M-PR10. `deja_demande` reste le motif d'une proposition refaite sans proposition en attente (M-PR7, M-PR14) |

Vecteurs : `docs/memoire/CONTRAT-memoire-vecteurs.json` du dépôt moteur, sha 6afbe6167f23 (branche feat/memoire-eleve,
14/11), où M-PR19 porte déjà cet attendu. Aucun autre texte ni vecteur ne change.


De la v1.5 à la v1.6, **figée** (go de Matteo pour l'option A, 15410, relayé par Jarvis le 14/11) :

| v1.5 | v1.6 | Raison |
|---|---|---|
| santé des valeurs : lexique seul côté moteur | + contrôle par le modèle des seules valeurs texte nouvelles du tour, appel séparé, dans le fil de l'avis, avant l'envoi ; panne = santé ; lexique gardé en premier filtre | témoin figé 2 : lexique seul 13 sur 20 sur des valeurs neuves ; option A plutôt que A' (valeurs dans l'appel de classement) pour le précédent du 12/11 : étendre une consigne de classement déplaçait 2 tours sur 155 |
| valeur refusée : (rien) | ni dans l'envoi, ni dans la reprise, ni dans l'état du moteur ; proposition expirée, 410 au clic | une proposition restée dans l'état aurait pu être confirmée par un « oui » écrit au tour suivant |
| vecteurs | + M-S8, M-S9, M-S10 ; levier `controle_sante_muet` | règle 9 |
| coût | supposé vers 0,0001 USD par tour avec valeurs texte (estimation du 14/11, 460 jetons d'entrée et 20 de sortie au tarif de Mistral Small), **à mesurer au scénario réel** | Matteo 15410 |

De la v1.6 à la v1.7, **figée** (trou trouvé par Claudette 1, correctif validé par Jarvis le 14/11) :

| v1.6 | v1.7 | Raison |
|---|---|---|
| Oui au bouton accepté dès l'avis sûr | Oui accepté seulement après l'envoi signé de son tour, s'il porte la proposition ; 409 avant, 410 sans elle ; Non dès l'avis sûr | l'avis arrive avant le contrôle santé du moteur : un Oui cliqué entre les deux écrivait une valeur que le contrôle allait refuser |
| M-PR16 : clic Oui avant l'envoi, réponse rangée à part | 409 avant l'envoi ; après, la réponse survit à l'envoi suivant | même raison |
| (rien) | M-S8 bis ; levier site `oui_avant_envoi` ; réessais 5 à 2 s (supposés, à mesurer) | règle 9 |
| moteur | inchangé : une proposition refusée n'est plus en attente, un Oui reçu pour elle n'applique rien (test `test_v17_un_oui_au_bouton_sur_une_proposition_refusee_n_ecrit_rien_cote_moteur`) | vérifié le 14/11 |

Vecteurs : `docs/memoire/CONTRAT-memoire-vecteurs.json` du dépôt moteur, étiqueté v1.7, sha f52ad939384e (les vecteurs du moteur
ne changent pas, seule l'étiquette ; M-PR16 et M-S8 bis sont des vecteurs du site).

De la v1.7 à la v1.8, **figée** (écart relevé par Claudette 1 au lot 3, tranché par Jarvis le 15/11) :

| v1.7 | v1.8 | Raison |
|---|---|---|
| « signé comme la copie », en-tête non nommé | en-tête `x-clairiere-copie`, signé au secret `CLAIRIERE_MEMOIRE_SECRET`, seul lu par le site | mesure du 15/11 : le moteur passe par `_poster` de `src/relecture/copie.py`, qui pose cet en-tête ; deux lectures côté site seraient un chemin mort |
| moteur | inchangé | |

Vecteurs : inchangés, sha f52ad939384e.
