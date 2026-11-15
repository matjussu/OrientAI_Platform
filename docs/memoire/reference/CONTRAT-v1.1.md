# Contrat site-moteur : mémoire de l'élève (v1.1, 14/11/2026)

Écrit par Claudette 2 (moteur), relu par Claudette 1 (site) via Jarvis (`RELECTURE-CONTRAT-C1.md`), à valider par Matteo.
Ordre 2026-11-14-1645. Code lu : moteur `origin/main` f33b71b8, site `origin/main` 3e24542, le 14/11. Ce qui n'a pas de
mesure est marqué « supposé ». Aucune ligne de code avant validation. La v0 est gardée dans `CONTRAT-v0.md` ; ce qui a
changé est en section 11 (v0 vers v1, puis v1 vers v1.1 après la seconde relecture de Claudette 1, section 5 de sa relecture).
Mesures de la v1.1 : `mesures/` de ce dossier (scripts et sorties).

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
  "compte": { "classe": "Terminale", "voie": "Générale", "classe_le": "2026-09-03" },
  "profil": { "commune": { "valeur": "Lyon", "maj_le": "2026-11-12" },
              "interets": [ { "valeur": "maths", "maj_le": "2026-11-05" }, { "valeur": "jeux vidéo", "maj_le": "2026-11-12" } ] },
  "liste": [ "psup:8343", "univ:d00d02afede" ],
  "resumes": [ { "date": "2026-11-12", "texte": "Cherchait un BUT informatique près de Lyon, hésitait avec un BTS SIO." } ],
  "echeances": [ { "id": "parcoursup-voeux-fin-2027", "date": "2027-03-11", "libelle": "Dernier jour pour formuler vos vœux sur Parcoursup", "source": "calendrier officiel Parcoursup 2027" } ],
  "reprise": { "le": "2026-11-14T15:02:11Z", "profil": { "commune": "Lyon", "specialites": ["mathematiques", "nsi"] } }
}
```

### 3.1 Les blocs

| Bloc | Contenu | Mémoire allumée | Mémoire éteinte |
|---|---|---|---|
| `compte` | `classe`, `voie` (listes fermées de `listes.ts`), `classe_le` (date du dernier changement de classe, colonne `profils.classe_le` à créer, migration 0014 du site) | envoyé | **non envoyé** (question Q7) |
| `profil` | la mémoire : champs de la section 4 ; chaque valeur, et chaque élément d'une liste, avec son `maj_le` | envoyé | non |
| `liste` | Ma liste : identifiants de fiche, les 30 plus récents ; le site coupe avant d'envoyer | envoyé | non |
| `resumes` | au plus 5, du plus récent au plus ancien, conversation en cours exclue | envoyé | non |
| `echeances` | au plus 3 échéances de l'élève dans les 21 jours (fenêtre supposée), tirées par le site de sa liste de dates (`rappels-dates.ts`) pour sa classe ; servent à la relance dans la réponse (`RELANCES-partie-moteur.md`, R1) | envoyé | non |
| `reprise` | le profil de **cette** conversation, reçu par le dernier envoi de mémoire (section 5), et sa date `le` | envoyé dès le 2e tour | **envoyé** : c'est la conversation en cours, comme l'historique |

Mémoire éteinte : `reprise` seule, et Claire ne sait rien du compte, comme aujourd'hui (relecture de Claudette 1, 2.1).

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
| `resumes` | 5, 240 caractères chacun |
| `liste` | 30 identifiants, `^(psup|psup_app|mm|univ):[A-Za-z0-9]{1,20}$` (mesure ci-dessous) |
| `echeances` | 3 ; `id` `^[a-z0-9-]{1,60}$`, `date` AAAA-MM-JJ, `libelle` 160, `source` 120 |
| `reprise` | `formations_citees` : les 30 plus récentes (coupées **par le moteur** dans l'envoi, 5.2) ; tous les autres champs à leurs bornes de schéma |
| champs du profil | ceux de `src/v2/profil.py` et de la section 4 |

**Le site borne avant d'envoyer** ; au-delà de 6 000 caractères il retire, dans cet ordre : les résumés du plus ancien au plus
récent, puis la liste de la fin (plus anciens), puis les éléments du profil du plus ancien au plus récent ; **jamais la
reprise**. Vecteur côté site : il n'envoie jamais plus de 5 résumés ni plus de 6 000 caractères.

**La reprise seule tient toujours sous 6 000 caractères** (condition de Claudette 1 sur l'ordre de coupe). Mesure du 14/11
(`mesures/reprise_max.py`, sur `src/v2/profil.py` d'`origin/main` f33b71b8, valeurs acceptées par `Profil`, plus `projet` et
`voeux` à leurs bornes, chaque caractère accentué, JSON compact) : 4 503 caractères sans formation citée ; 5 072 avec 30 ;
5 452 avec 50 ; 6 402 avec 100. `formations_citees` n'a aucune borne aujourd'hui (`Profil`, `default_factory=list`) : sans
coupe, une longue conversation dépasserait. D'où la borne de 30, qui laisse 928 caractères au reste au pire des cas, et le
vecteur M-F10. Bornes de `zone_visee` prises sur l'outil (10 lieux, `MettreAJourProfilE5`) : `Profil` ne les borne pas, la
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

| Champ | Type, borne | Existe | En mémoire | Libellé (Mon compte) |
|---|---|---|---|---|
| `statut` | lyceen, etudiant, parent, reorientation | oui | oui, daté (4.3) | « Tu es » |
| `niveau_actuel` | seconde ... bac+5 | oui | oui, daté (4.3) | « Classe » |
| `voie_bac` | generale ... professionnelle | oui | oui | « Bac » |
| `specialite_bac_pro` | texte, 80 | oui | oui, filtré santé | « Spécialité de bac pro » |
| `specialites` | liste fermée, 4 | oui | oui | « Spécialités » |
| `moyenne` | 0 à 20 | oui | oui | « Moyenne » |
| `moyenne_detail` | texte, 80 | oui | oui, filtré santé | « Notes » |
| `commune`, `code_insee` | texte, 80 ; code résolu | oui | oui | « Ville » |
| `mobilite_km`, `pret_a_partir`, `zone_visee` | bornés | oui | oui | « Jusqu'où tu peux aller » |
| `budget`, `alternance` | listes fermées | oui | oui | « Budget », « Alternance » |
| `interets`, `a_eviter` | 10 x 60 | oui | oui, filtrés santé | « Ce qui t'intéresse », « Ce que tu veux éviter » |
| `projet` | texte, 120 | **nouveau** | oui, filtré santé | « Ton projet » |
| `voeux` | 10 x 120 | **nouveau** | oui, daté (4.3), filtré santé | « Tes vœux » |
| `formations_citees` | identifiants | oui | **non** : reprise seulement | (non affiché) |

- Codes des listes fermées : tels quels ; libellés français dans les vecteurs (table `libelles`, 8.6), source unique.
- Aucun champ libre « notes » : chaque fait a sa case, c'est ce qui permet le filtre champ par champ et l'affichage ligne par
  ligne.
- Un domaine d'études (`Santé` dans `listes.ts`) n'est pas une donnée de santé : s'il est un jour envoyé, il ne passe pas au
  lexique.

### 4.1 Qui gagne

Au premier tour d'une conversation, ou après une perte d'état du moteur, le profil de départ se construit champ par champ :

1. `reprise.profil` l'emporte ;
2. sinon, entre `profil` et `compte`, la valeur la plus récente (`maj_le`, `classe_le`) ;
3. puis ce que l'élève dit dans le tour, comme aujourd'hui.

### 4.2 Une correction de l'élève pendant une conversation (relecture de Claudette 1, 2.2)

Cas : conversation en cours, l'élève corrige sa ville dans Mon compte, puis pose sa question. **Le site** applique la
correction à la reprise avant d'envoyer : tout élément d'origine `eleve` daté après `reprise.le` remplace la valeur de la
reprise. Le moteur garde une seule règle (la reprise gagne) et ne connaît pas l'origine. Vecteur M-C1 (site).

### 4.3 Ce qui vieillit

`niveau_actuel` et `statut` datés d'avant le 1er septembre de l'année scolaire en cours sont ignorés par le moteur ;
`compte.classe` prend le relais s'il est daté après ce 1er septembre, sinon le champ reste vide. `voeux` datés d'avant le 1er
septembre : ignorés. Mêmes repères d'année que `note_date` (`src/v2/prompt.py`). Le même défaut existe côté site (une Terminale
de juin reçoit les rappels Parcoursup en novembre, `rappels-dates.ts:140`) : BACKLOG du site.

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
  "profil": { "commune": "Bordeaux", "specialites": ["mathematiques", "nsi"], "projet": "développeur" },
  "changements": [
    { "champ": "commune", "type": "modif", "valeur": "Bordeaux", "avant": "Lyon", "avant_de": "memoire" },
    { "champ": "interets", "type": "retrait", "valeur": "médecine", "avant": "médecine", "avant_de": "reprise" }
  ],
  "ecartes": ["a_eviter"],
  "liste": { "ajouts": ["psup:8343"], "retraits": [] }
}
```

| Clé | Sens |
|---|---|
| `profil` | profil de la conversation après le tour, plat, filtré santé, `formations_citees` coupées aux 30 plus récentes (3.3) : le site le range comme **reprise** de cette conversation, rien d'autre |
| `changements` | **journal du tour**, tiré par le code des appels d'outil exécutés dans ce tour (jamais d'une différence entre deux profils, jamais déduit de la reprise). Pour une liste, une entrée par **élément** visé, jamais la liste entière : les autres éléments, dont ceux corrigés par l'élève, ne sont pas réécrits. `ajout`, `modif`, `retrait` (champ entier : `valeur` null ; élément : `valeur` = l'élément). Un appel qui redonne la valeur déjà connue ne produit rien. Filtré santé. **C'est la seule source de la mémoire du compte.** |
| `avant`, `avant_de` | ce que Claire croyait avant le tour (pour « Annuler » dans Mon compte), et d'où elle le tenait : `memoire` (valeur venue des blocs `profil` ou `compte`), `reprise` (valeur propre à cette conversation : reçue en reprise ou apprise plus tôt dans la conversation), ou null (rien avant). Le site n'affiche un changement comme correction de la mémoire que si `avant_de` vaut `memoire`. |
| `ecartes` | champs dont la valeur **nouvelle** de ce tour a été retirée par le filtre santé (jamais leur contenu) ; la valeur déjà en mémoire reste, elle avait passé le filtre |
| `liste` | ajouts et retraits de Ma liste faits par Claire dans ce tour (outil `ma_liste`). Un ajout = identifiant seul, déjà rendu par un outil dans cette conversation ; **le site construit l'instantané à la réception** (`instantaneDeLaFiche`, route des fiches, `route.ts:81`). Un retrait = identifiant. 3 mouvements par tour au plus : le 4e appel est refusé par l'outil, au modèle (M-L1). |

Pourquoi un journal plutôt qu'un profil plat (relecture de Claudette 1, 2.3, et décision 10 de Matteo) : un champ absent d'un
profil plat ne dit pas s'il a été retiré par Claire, écarté par le filtre ou jamais su ; et le site doit pouvoir montrer
« Claire a noté : tu vis à Bordeaux (avant : Lyon) ». Le retrait devient possible : aujourd'hui `Profil.fusionner` ignore
toute valeur nulle (`profil.py`) ; l'outil gagne `oublier` (PLAN-MOTEUR, 2.4).

### 5.3 Ce qui reste dans `done` (affichage et tests seulement)

```json
"memoire": { "v": 1, "lue": true, "blocs_ecartes": [ { "bloc": "resumes", "motif": "trop_longs" } ], "a_change": true, "liste_ajouts": ["psup:8343"] }
```

| Clé | Sens |
|---|---|
| `lue` | la mémoire reçue a servi (au moins un bloc) |
| `blocs_ecartes` | blocs non lus et pourquoi : `absente` (bloc entier), `forme`, `trop_long`, `trop_longs`, `sans_compte`, `memoire_coupee` |
| `a_change` | ce tour a des changements du profil : le site peut dire « Claire a mis à jour ce qu'elle sait de vous » et rafraîchir Mon compte après l'avis |
| `liste_ajouts` | identifiants ajoutés à Ma liste par Claire dans ce tour, pour « Claire a ajouté X à votre liste » (le nom est dans la trame `formations`) |

Aucune valeur du profil dans `done`. L'écriture ne se fait que par l'envoi (5.1).

### 5.4 Ce que fait le site à la réception (pour mémoire, détail dans PLAN-SITE)

Sur le modèle de `recevoirCopie` : taille, signature, forme, transaction sur la ligne du tour ; compte et conversation retrouvés
par le tour (`tours.compte_id`, `tours.conversation_hache`) ; revérifie avis v2 sans `sensible` ni `sante_ecartee`, mémoire
allumée à la réception, conversation sans marque détresse ou santé ; idempotence par une colonne `tours.memoire` (0014). Il
range `profil` comme reprise, applique `changements` et `liste` avec la date du jour, chaque élément lié à la conversation
d'où il vient ; origines, affichage et règle face à une correction de l'élève : PLAN-SITE.

## 6. Le résumé d'une conversation : `POST /v2/court`, usage `memoire`

Troisième usage de la route existante (`src/api/server.py`, `v2_court`), Mistral Small UE, coût au budget. **Consigne dans le
moteur**, pas fournie par le site (les usages `titre` et `resume` reçoivent la leur du site, `CourtRequest.systeme`).

Requête : `{ "usage": "memoire", "messages_eleve": [...], "formations": [...] }` ; au plus 20 questions de 500 caractères et 10
noms de 120. **Pas les réponses de Claire** : un résumé fait de ses réponses recopierait des chiffres hors de leur source.

Réponse : `{ "texte": "<= 240 caractères" | null, "cout_usd": ..., "modele": "mistral-small-2603" }`. `texte` est `null` si
l'entrée ou la sortie touche le lexique santé, si la sortie porte un chiffre absent des messages de l'élève, ou si le modèle
n'a rien rendu d'utilisable. Le secours en cas de `null` : question Q3.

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
| Mémoire reçue touchée par le lexique | moteur, écartée champ par champ avant la consigne | défense en profondeur (Q6) |
| Résumé | moteur, lexique sur l'entrée et la sortie | chaque résumé |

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
| M-F10 | reprise à toutes ses bornes de schéma (30 formations citées, chaque texte au maximum, accentué), seule | sous 6 000 caractères, lue entière (mesure : 5 072) |
| M-F11 | conversation qui a cité 31 formations | `profil.formations_citees` de l'envoi : les 30 plus récentes |
| M-F12 | 4 échéances, ou une date mal formée | bloc `echeances` écarté seul, nommé dans `blocs_ecartes` |
| M-F13 | identifiant `psup_app:10010` (16 caractères au plus, mesuré) ; identifiant `univ:abc def` | accepté ; refusé (hors motif) |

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
| M-J1 | l'élève dit « j'ai déménagé à Bordeaux », reprise Lyon | `changements = [{commune, modif, Bordeaux, avant: Lyon}]` |
| M-J2 | « finalement plus médecine », `interets = [maths, médecine]` | `[{interets, retrait, médecine}]` ; `profil.interets = [maths]` |
| M-J3 | `ma_liste` ajoute un identifiant jamais rendu dans la conversation | refusé par l'outil, absent de `liste.ajouts` |
| M-J4 | tour sans changement, ou appel d'outil qui redonne la valeur connue | `changements = []`, `a_change = false` ; envoi quand même (reprise) |
| M-J5 | changement d'une valeur tenue de la reprise ; d'une valeur tenue du compte | `avant_de = reprise` ; `avant_de = memoire` |
| M-L1 | 4 ajouts à Ma liste dans un tour | 3 gardés, le 4e refusé par l'outil |
| M-L2 | = M-J3 (identifiant non rendu) | refusé par l'outil |
| M-L3 | Ma liste à 200, ajout reçu | refusé côté site, l'élève le voit |
| M-L4 | site : ajout reçu dont la fiche est introuvable | ajout refusé et compté, le reste appliqué |
| M-E1 | envoi signé au secret des avis ou des copies | 401 (site) |
| M-E2 | tour dont l'avis est v1, ou v2 avec `sante_ecartee` vrai ou illisible | 204, rien écrit (site) ; et le moteur n'envoie pas (moteur) |
| M-E3 | envoi pour un tour déjà écrit | 204, rien de plus (site) |
| M-E4 | mémoire éteinte entre la question et l'envoi | 204, rien écrit (site) |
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

### 8.5 Reprise et corrections

| Id | Entrée | Attendu |
|---|---|---|
| M-R1 | état du moteur perdu (levier `profil_perdu`), `reprise` et `history` envoyés | profil de départ = reprise ; Claire ne redemande pas la ville (scénario de Matteo) |
| M-R2 | mémoire éteinte : `reprise` seule | profil de départ = reprise, rien du compte |
| M-C1 | site : l'élève corrige sa ville après `reprise.le` | la reprise envoyée porte la correction |
| M-C2 | site : changement `retrait` reçu sur un élément d'origine `eleve` plus récent que le tour | élément gardé |

### 8.6 Libellés

Table `libelles` : chaque code des listes fermées de `src/v2/profil.py` et son libellé, extraite du code par le script.

## 9. Ce que ce contrat ne fixe pas

- Mon compte (voir, corriger, effacer, interrupteur), passage de Ma liste sur le compte, quand résumer : PLAN-SITE.
- Les relances : RELANCES.md (partie moteur : `RELANCES-partie-moteur.md`).
- La consigne de Claire (décision 3) et la règle d'ajout à Ma liste (Q9) : PLAN-MOTEUR, à valider par Matteo.
- Les textes qui changent le jour de l'allumage, ensemble : fiche « Comment je fonctionne » (moteur, « profil effacé après
  2 h », l.10), politique du site (« une conversation reste en mémoire 2 heures, puis disparaît », section 4).

## 10. Ce que ce contrat n'établit pas

- Le format des identifiants et la taille de la reprise sont mesurés (3.3). Restent supposés : 6 000 caractères pour le tout
  et 30 identifiants pour Ma liste, la fenêtre de 21 jours des échéances, la marge de 20 caractères des identifiants ; mesurés
  sur le scénario de Matteo.
- La variante courte du lexique santé n'existe pas : rappel et sur-exclusion à mesurer avant de s'y fier (PLAN-MOTEUR, M1).
- Que GLM se serve de la mémoire sans le dire, retire un fait quand l'élève le contredit, et n'ajoute à Ma liste que selon la
  règle : non mesuré, objet de la mesure de fin (PLAN-MOTEUR, section 8).

## 11. Ce qui a changé depuis la v0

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
