# Contrat site-moteur : mémoire de l'élève (v0, 14/11/2026)

Écrit par Claudette 2 (moteur), à relire par Claudette 1 (site) via Jarvis, puis à valider par Matteo. Ordre
2026-11-14-1645. Code lu : moteur `origin/main` f33b71b8, site `origin/main` 3e24542, le 14/11. Ce qui n'a pas de mesure
est marqué « supposé ». Aucune ligne de code n'est écrite avant validation.

Il s'ajoute au contrat commun des comptes (`docs/comptes/CONTRACT.md` des deux dépôts, v1 du 05/11) sans rien en retirer :
billet, avis, verrou, budget, détresse hors stockage restent tels quels.

## 0. En une phrase

Le site garde la mémoire (chiffrée par compte, comme les conversations) et l'envoie au moteur avec chaque question ; le
moteur ne garde rien de l'élève au-delà de ses 2 h actuelles, il s'en sert pour répondre et rend à la fin du tour le profil
mis à jour, déjà filtré de la santé, que le site range.

## 1. Pourquoi cette répartition (piste de Jarvis, gardée)

La piste « site propriétaire, moteur sans stockage » est la bonne, pour quatre raisons mesurées dans le code :

1. Le site sait déjà garder des données d'élève chiffrées par compte : AES-256-GCM, une clé par compte sous une clé
   maîtresse, contexte lié au propriétaire (`src/lib/comptes/chiffre.ts`, l.1-30). Le moteur n'a rien de tel.
2. Le contrat des comptes pose « Le site est le seul à parler à la base. Le moteur n'y touche jamais »
   (`docs/comptes/CONTRACT.md`, section 1). Un stockage côté moteur ouvrirait une seconde base d'élèves, avec son effacement
   à synchroniser sur la suppression du compte.
3. Le serveur du site déchiffre lui-même (la clé est chez Vercel, `chiffre.ts` l.4-6) : il peut composer la mémoire et la
   mettre dans la requête qu'il construit déjà (`route.ts` l.247, `corps = { question, conversation_id, history }`). Le
   navigateur ne fournit jamais la mémoire au moteur.
4. Le moteur sait déjà détecter les faits en parlant : l'outil `mettre_a_jour_profil` existe, à schéma fermé
   (`src/v2/profil.py`, `extra="forbid"`), et le profil est déjà réinjecté à chaque message
   (`src/v2/prompt.py`, `systeme`). La mémoire prolonge ce qui tourne, elle n'invente pas un second mécanisme.

Option écartée : un stockage durable de l'état côté moteur (base sur le volume Railway, ou Redis). Il garderait aussi les
valeurs des outils, mais au prix d'une seconde base d'élèves, d'un chiffrement à écrire et d'un effacement à synchroniser.
Ce qu'il sauverait en plus (valeurs chiffrées des outils, fiches lues) se reconstitue : Claire rappelle l'outil.

## 2. Qui parle à qui

```
Navigateur --(conversation)--> Site --(Bearer + billet + corps avec `memoire`)--> Moteur
Navigateur <-- flux SSE relayé tel quel -- Site <-------- flux SSE, `done.memoire` ---- Moteur
                                           Site <-------- avis signé (inchangé) -------- Moteur
```

- **`memoire` est composée par le serveur du site, depuis sa base**, jamais recopiée du corps envoyé par le navigateur.
- **`done.memoire` traverse le navigateur** : le relais passe le flux sans le lire (`route.ts`, `new Response(upstream.body)`,
  vers la l.384). Le navigateur la renvoie au site avec la conversation, comme il le fait déjà pour les marques `crise`,
  `aide`, `sensible` (`conversations.ts`, `porteDetresse`). Conséquence assumée : un élève peut forger son propre profil.
  Il peut de toute façon le modifier ligne par ligne (décision 5) ; le site revalide chaque champ au même schéma fermé
  (section 4) avant de l'écrire, donc une forgerie ne vaut qu'une édition.
- L'avis reste **sans texte** (`src/api/avis.py`, `corps_avis`, liste de clés fermée) : la mémoire n'y passe pas.

## 3. Ce que le site envoie : `memoire` dans le corps de `POST /v2/answer/stream`

Champ facultatif ajouté à `V2Request` (`src/api/schemas.py:111-118`). Absent : comportement d'aujourd'hui, à l'octet.

```json
{
  "question": "...",
  "conversation_id": "...",
  "history": [ ... ],
  "memoire": {
    "v": 1,
    "compte": { "classe": "Terminale", "voie": "Générale", "maj_le": "2026-11-02" },
    "profil": { "...champs de la section 4, chacun avec sa date..." },
    "resumes": [ { "date": "2026-11-12", "texte": "Cherchait un BUT informatique près de Lyon, hésitait avec un BTS SIO." } ],
    "reprise": { "...profil de CETTE conversation, rendu par le dernier `done`..." }
  }
}
```

### 3.1 Les quatre blocs

| Bloc | Contenu | Envoyé quand | Source côté site |
|---|---|---|---|
| `compte` | `classe` et `voie` telles que les listes fermées du site (`src/lib/comptes/listes.ts`), et la date de leur dernière modification | compte avec profil fini, mémoire allumée ou non | table des profils |
| `profil` | la mémoire de l'élève : champs de la section 4, fusionnés de toutes ses conversations et de ses corrections | **mémoire allumée** seulement (décision 5) | mémoire du compte |
| `resumes` | au plus 5, du plus récent au plus ancien, conversation en cours exclue | mémoire allumée seulement | résumés rangés (section 6) |
| `reprise` | le dernier `done.memoire.profil` de **cette** conversation | toujours, dès le 2e tour d'une conversation gardée | la conversation stockée |

`reprise` ne dépend pas de l'interrupteur : c'est l'état de la conversation en cours, gardé avec elle, pour qu'elle ne se
perde plus après 2 h ou un redéploiement. Mémoire éteinte : `compte` et `reprise` seuls.

**Jamais envoyés** : prénom, date de naissance, e-mail, abonnement. La fiche « Comment je fonctionne » dit aujourd'hui
« ton prénom n'est jamais envoyé au serveur » (`data/procedures/copies/clairiere-fonctionnement.txt`, l.14) : cela reste vrai.

### 3.2 Qui y a droit

- Classe du billet `gratuit`, `premium` (décision 7) : tout. `temoin` : tout, pour les témoins de prod.
- `sans_compte` : **aucune mémoire** (posé par Jarvis). Une `memoire` reçue avec un billet `sans_compte` est ignorée, le tour
  est servi sans elle, et le journal note `memoire_sans_compte` (même forme que l'anomalie `relecture_sans_compte`,
  `src/api/billet.py`).
- Sans billet (état `verifie`, passage) : `memoire` ignorée. La mémoire n'existe qu'adossée à un compte.

### 3.3 Bornes

| Élément | Borne | Raison |
|---|---|---|
| `memoire` entière, JSON compact | 6 000 caractères | supposée : profil plein (section 4) vers 2 500, résumés 5 x 240 = 1 200, reprise vers 2 000 |
| `resumes` | 5 entrées, 240 caractères chacune | décision 1 (« une ou deux lignes, les 5 dernières ») |
| champs du profil | ceux de `src/v2/profil.py`, plus les nouveaux de la section 4 | schéma fermé existant |

**Une `memoire` invalide ne bloque jamais un tour** : le moteur sert la question sans mémoire et le dit dans
`done.memoire.lue = false` avec un motif (section 5). Jamais de 422 pour la mémoire seule : un élève ne doit pas perdre sa
question parce que sa fiche a un défaut. Un bloc invalide est écarté seul (un résumé trop long n'emporte pas le profil).

## 4. Le profil retenu : champs, dates, origine

Même schéma que le profil de conversation d'aujourd'hui (`Profil`, `src/v2/profil.py`), étendu de trois champs pour couvrir
la décision 1 (ville, spécialités, notes, projet, formations qui l'intéressent, vœux).

| Champ | Type, borne | Existe | Retenu en mémoire | Libellé pour Mon compte |
|---|---|---|---|---|
| `statut` | lyceen, etudiant, parent, reorientation | oui | oui | « Tu es » |
| `niveau_actuel` | seconde ... bac+5 | oui | oui, **daté** (3.4) | « Classe » |
| `voie_bac` | generale, sti2d, ... professionnelle | oui | oui | « Bac » |
| `specialite_bac_pro` | texte, 80 | oui | oui, filtré santé | « Spécialité de bac pro » |
| `specialites` | liste fermée, 4 | oui | oui | « Spécialités » |
| `moyenne` | 0 à 20 | oui | oui, **daté** | « Moyenne » |
| `moyenne_detail` | texte, 80 | oui | oui, filtré santé | « Notes » |
| `commune`, `code_insee` | texte, 80 ; code résolu | oui | oui | « Ville » |
| `mobilite_km`, `pret_a_partir`, `zone_visee` | bornés | oui | oui | « Jusqu'où tu peux aller » |
| `budget`, `alternance` | listes fermées | oui | oui | « Budget », « Alternance » |
| `interets`, `a_eviter` | 10 x 60 | oui | oui, filtrés santé | « Ce qui t'intéresse », « Ce que tu veux éviter » |
| `projet` | texte, 120 | **nouveau** | oui, filtré santé | « Ton projet » |
| `formations_interet` | 10 identifiants de fiche | **nouveau** | oui | « Formations qui t'intéressent » |
| `voeux` | 10 x 120 | **nouveau** | oui, **daté**, filtré santé | « Tes vœux » |
| `formations_citees` | identifiants | oui | **non** : reprise seulement | (non affiché) |

- Les codes des listes fermées (`mathematiques`, `sti2d`...) circulent tels quels ; leur libellé français est donné par les
  vecteurs (section 8, table `libelles`), une seule source, celle du moteur.
- `formations_interet` : un identifiant inconnu de la base est retiré par le moteur, sans erreur (supposé suffisant ; la base
  change à chaque catalogue).
- **Aucun champ libre « notes »** : chaque fait retenu a une case. C'est ce qui permet le filtre santé champ par champ et
  l'affichage ligne par ligne.

### 4.1 Forme d'un champ en mémoire

Dans `memoire.profil`, chaque champ porte sa valeur, sa date et son origine :

```json
"commune": { "valeur": "Lyon", "maj_le": "2026-11-12", "origine": "conversation" }
```

`origine` : `conversation` (Claire l'a noté) ou `eleve` (corrigé ou ajouté dans Mon compte). Le moteur ne lit que `valeur`
et `maj_le` ; `origine` sert au site (affichage, et règle 4.2). Dans `reprise` et dans `done.memoire.profil`, les champs sont
plats (la forme de `Profil.pour_le_modele()` d'aujourd'hui) : une conversation n'a qu'une date, la sienne.

### 4.2 Qui gagne quand deux sources disent autre chose

Au premier tour d'une conversation (ou après une perte d'état), le moteur construit le profil de départ, champ par champ :

1. `reprise` (cette conversation) l'emporte sur tout ;
2. sinon, entre `memoire.profil` et `compte`, la valeur la plus récente (`maj_le`) ;
3. ensuite, ce que l'élève dit dans le tour l'emporte, comme aujourd'hui (`Profil.fusionner`).

### 4.3 Ce qui vieillit

`niveau_actuel` et `statut` datés d'avant le 1er septembre de l'année scolaire en cours sont ignorés par le moteur (une
terminale de juin est en supérieur en septembre). `compte.classe` prend alors le relais ; le site peut demander à l'élève de
mettre sa classe à jour (hors de ce contrat). `voeux` datés d'une campagne précédente : ignorés de la même façon. Mêmes
repères d'année que la note de date déjà servie (`src/v2/prompt.py`, `note_date`).

### 4.4 Correspondance `compte` vers profil (faite par le moteur)

| `classe` du site | `niveau_actuel` | `statut` |
|---|---|---|
| Seconde, Première, Terminale | seconde, premiere, terminale | lyceen |
| Licence 1, 2, 3 ; Master 1, 2 | bac_obtenu, bac+1, bac+2 ; bac+3, bac+4 (niveau atteint, pas l'année suivie) | etudiant |
| BTS, BUT, Prépa | aucun (l'année n'est pas connue) | etudiant |
| Autre | aucun | aucun |

| `voie` du site | `voie_bac` |
|---|---|
| Générale | generale |
| Professionnelle | professionnelle |
| Technologique, Générale et technologique, domaines du supérieur | aucun (série inconnue) |

À relire par Claudette 1 contre `listes.ts`. **Point ouvert** : `niveau_actuel` de Licence 1 vaut-il `bac_obtenu` (le
niveau atteint) ? C'est la lecture de l'outil aujourd'hui (« je suis en L1 à Lyon 3 », description de `commune`,
`MettreAJourProfilE5`), à vérifier dans les outils qui lisent ce champ avant de figer la table.

## 5. Ce que le moteur rend : `done.memoire`

Ajouté à la trame `done`, seulement quand le tour a un billet d'une classe qui a droit à la mémoire (3.2) :

```json
"memoire": {
  "v": 1,
  "lue": true,
  "motif": null,
  "profil": { "commune": "Lyon", "specialites": ["mathematiques", "nsi"], "projet": "développeur" },
  "ecartes": ["a_eviter"]
}
```

| Clé | Sens |
|---|---|
| `lue` | la mémoire reçue a servi (vrai), ou non (faux, ou aucune reçue) |
| `motif` | pourquoi elle n'a pas servi : `absente`, `forme`, `trop_longue`, `sans_compte` ; null sinon |
| `profil` | le profil de la conversation **après** le tour, plat, **filtré de la santé** (section 7) ; `null` si le tour est `sensible` |
| `ecartes` | noms des champs retirés par le filtre santé dans ce tour (jamais leur contenu), pour que le site ne les réécrive pas depuis une version antérieure |

Le site s'en sert deux fois :

1. **Reprise** : il range `profil` avec la conversation et le renvoie en `reprise` au tour suivant (section 3).
2. **Mémoire du compte** : quand il écrit la conversation (c'est-à-dire après l'avis, `conversations.ts`, écriture qui
   patiente en 423 sans avis), il fusionne dans la mémoire les champs nouveaux ou changés, datés du jour, `origine:
   conversation`, en gardant l'identifiant haché de la conversation d'origine (8.3, vecteur M-S3). Un champ corrigé par
   l'élève (`origine: eleve`) n'est remplacé que si Claire a entendu une valeur différente **après** la correction.

Le moteur ne calcule pas de « faits à retenir » séparés : la différence entre `reprise` (ou la mémoire reçue) et
`done.memoire.profil` **est** ce qu'il y a à retenir. Une seule forme circule, la même dans les deux sens.

## 6. Le résumé d'une conversation : `POST /v2/court`, usage `memoire`

La route existe (`src/api/server.py`, `v2_court` ; `src/api/court.py`), avec les usages `titre` et `resume`, Mistral Small sur
le point d'accès UE, coût compté au budget. Un troisième usage s'ajoute, avec une différence : **la consigne est dans le
moteur**, pas fournie par le site (aujourd'hui `systeme` vient du site, 8 000 caractères). Un résumé qui entre ensuite dans
la consigne de Claire ne doit dépendre que d'un texte relu.

Requête :

```json
{ "usage": "memoire", "messages_eleve": ["...", "..."], "formations": ["BUT informatique", "BTS SIO"] }
```

- `messages_eleve` : les questions de l'élève de la conversation, au plus 20, chacune au plus 500 caractères (la borne de
  `question`). **Pas les réponses de Claire** : un résumé fait de ses réponses recopierait des chiffres hors de leur source.
- `formations` : les noms des formations citées, au plus 10, 120 caractères (le site les a dans la trame `formations`).

Réponse : `{ "texte": "<= 240 caractères>" | null, "cout_usd": 0.0004, "modele": "mistral-small-2603" }`.

- `texte` est `null` si l'entrée ou la sortie touche le filtre santé (section 7), ou si le modèle n'a rien rendu d'utilisable.
  Le site garde alors la conversation sans résumé (aucun repli à inventer côté site, voir PLAN-MOTEUR, question Q3).
- Un résumé par conversation, une fois (comme le titre : 409 au second appel pour le même `tour_id` de la dernière question).
- Jamais pour une conversation `sensible` : le site ne l'a de toute façon plus (contrat comptes, section 7).
- Quand l'appeler, et à quelle fréquence : côté site (PLAN-SITE), par exemple à la première question d'une nouvelle
  conversation pour celle d'avant qui n'en a pas.

## 7. Santé et détresse : ce qui n'entre jamais en mémoire

Règle posée par Jarvis, appliquée par trois barrières indépendantes :

1. **Détresse (moteur)** : un tour `sensible` (`src/api/garde_filtre.py`, `sensible`) rend `done.memoire.profil = null`. Le
   site, de son côté, supprime déjà la conversation entière (contrat comptes, section 7) ; il retire en plus de la mémoire
   tous les champs dont l'origine est cette conversation (vecteur M-S3), y compris ceux appris aux tours d'avant (D4 : toute
   la conversation).
2. **Santé, champ par champ (moteur)** : chaque champ texte (`specialite_bac_pro`, `moyenne_detail`, `interets`,
   `a_eviter`, `projet`, `voeux`) passe au lexique santé (`src/relecture/sante.py`, celui qui écarte déjà les copies) dans une
   variante pour les valeurs courtes ; une entrée qui le touche est retirée de `done.memoire.profil` et son champ nommé dans
   `ecartes`. Elle reste dans le profil de la conversation en cours : Claire peut s'en servir pour la réponse du moment,
   elle n'est jamais rangée. Les études et métiers de santé (« infirmier », « médecine ») restent : même définition que le
   lexique (B380, 0 % d'études de santé écartées).
3. **Santé, à l'écriture (site)** : quand l'avis v2 porte `sante_ecartee` vrai (comptage allumé), le site ne fusionne rien
   de ce tour dans la mémoire. Le lexique du moteur est la barrière qui tient sans le comptage.

À l'entrée aussi : une `memoire` reçue dont un champ touche le lexique est écartée champ par champ avant d'entrer dans la
consigne (défense en profondeur, si une saisie de Mon compte l'a laissée passer ; question Q6 de PLAN-MOTEUR).

## 8. Vecteurs de test partagés

Un fichier `docs/memoire/CONTRAT-memoire-vecteurs.json`, **généré par un script** (`gen_vecteurs_memoire.py`, sur le modèle
de `docs/comptes/gen_vecteurs_contrat.py`), copié à l'octet dans les deux dépôts, rejoué par leurs tests. Un écart entre ce
texte et les vecteurs est un défaut du texte. Liste prévue (à écrire au lot M0, aucun n'est tapé ici à la main) :

### 8.1 Forme (moteur valide, site produit)

| Id | Entrée | Attendu |
|---|---|---|
| M-F1 | `memoire` absente | tour d'aujourd'hui à l'octet ; `done.memoire.lue = false`, `motif = absente` |
| M-F2 | mémoire pleine aux bornes (6 000 caractères) | acceptée |
| M-F3 | 6 001 caractères | tour servi, `lue = false`, `motif = trop_longue` |
| M-F4 | 6 résumés | les 5 premiers gardés, ou refus du bloc : **à trancher en relecture** |
| M-F5 | champ inconnu dans `profil` | champ ignoré, le reste lu |
| M-F6 | code hors liste (`specialites: ["latin"]`) | champ écarté, le reste lu |
| M-F7 | billet `sans_compte` avec `memoire` | tour servi sans elle, `motif = sans_compte` |
| M-F8 | `formations_interet` avec un id absent de la base | id retiré, sans erreur |

### 8.2 Fusion (moteur)

| Id | Entrée | Attendu |
|---|---|---|
| M-P1 | `reprise.commune = Lyon`, `memoire.profil.commune = Paris` récent | Lyon |
| M-P2 | `compte.classe = Licence 1` du 02/11, `memoire.profil.niveau_actuel = terminale` du 10/06 | `bac_obtenu` (4.3 et 4.4) |
| M-P3 | `niveau_actuel = terminale` daté du 10/06/2026, compte absent, nous sommes le 14/11/2026 | champ ignoré |
| M-P4 | table 4.4, chaque `classe` et chaque `voie` de `listes.ts` | la valeur de la table |

### 8.3 Santé et détresse (les deux côtés)

| Id | Entrée | Attendu |
|---|---|---|
| M-S1 | tour `sensible` | `done.memoire.profil = null` |
| M-S2 | `interets = ["dyslexie", "maths"]` après le tour | `profil.interets = ["maths"]`, `ecartes = ["interets"]` |
| M-S3 | site : conversation devenue sensible au 3e tour, champs appris aux tours 1 et 2 | champs d'origine cette conversation retirés de la mémoire |
| M-S4 | `interets = ["médecine", "travailler avec des enfants autistes"]` | gardés tels quels |
| M-S5 | `memoire.profil.projet = "avec mon TDAH, un métier calme"` reçue | champ écarté avant la consigne |
| M-S6 | `/v2/court` usage `memoire` dont un message touche le lexique | `texte = null` |

### 8.4 Reprise

| Id | Entrée | Attendu |
|---|---|---|
| M-R1 | état du moteur perdu (redémarrage simulé), `reprise` et `history` envoyés | profil de départ = `reprise` ; Claire ne redemande pas la ville (test de comportement, scénario de Matteo) |
| M-R2 | mémoire éteinte : `compte` et `reprise` seuls | `profil` de départ sans les champs de mémoire |

### 8.5 Libellés

Table `libelles` : chaque code des listes fermées de `src/v2/profil.py` et son libellé français, extraite du code par le
script (règle 13 iii).

## 9. Ce que ce contrat ne fixe pas

- Où et comment l'élève voit et corrige sa mémoire, l'interrupteur, l'effacement (décision 5) : PLAN-SITE.
- Quand le site demande un résumé (6) et combien de conversations il en garde : PLAN-SITE.
- Les relances (décision 4) : RELANCES.md.
- La consigne de Claire (comment elle se sert de la mémoire, décision 3) : PLAN-MOTEUR, à valider mot pour mot par Matteo.

## 10. Ce que ce contrat n'établit pas

- Les bornes de la section 3.3 sont supposées (aucune mémoire réelle n'existe encore) ; elles seront mesurées sur le
  scénario de Matteo (décision 8).
- La variante du lexique santé pour les valeurs courtes n'existe pas : son rappel et sa sur-exclusion sont à mesurer avant
  qu'on s'y fie (PLAN-MOTEUR, lot M1).
- Que GLM se serve de la mémoire sans le dire, et le dise quand ça change la réponse (décision 3) : non mesuré, c'est l'objet
  de la mesure de fin (PLAN-MOTEUR, section 8).
