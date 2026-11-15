# Mémoire de l'élève : plan du site (Claudette 1, v4 du 14/11/2026)

Ordres 2026-11-14-1650, 2026-11-14-1830 et 2026-11-14-1855 (implémentation). Code lu : site `origin/main` 3e24542, par
`git archive` dans une copie jetable (revérifié le 14/11 au soir, `origin/main` inchangé). Ce qui n'a pas de mesure est marqué
« supposé ».

**v4 : aligné sur le CONTRAT v1.3 figé, puis sur la v1.4 (l'oubli, 3.1 bis)**, qui prime sur ce plan. Les 9 points que la v1.3 demande au site (liste de Claudette 2,
relayée par Jarvis dans l'ordre 1855), et où ils sont repris ici :

| Point | Où |
|---|---|
| 1. `allumee` toujours envoyé ; `liste_pleine` avec la liste, vrai à 200 | 6.1 |
| 2. `reponses` sous la forme `{tour_id, items: [{n, reponse}]}`, dernier tour, même reprise ancienne, mémoire éteinte comprise | 6.1, 7.3 |
| 3. Ordre de coupe : résumés, échéances, liste, profil, `compte` ; jamais `v`, `allumee`, `liste_pleine`, `reprise`, `reponses` | 6.1 |
| 4. `livre_jusqu_a` avance sur `depart` `memoire` ou `reprise` | 6.1, 6.2 |
| 5. Éteindre et « Tout oublier » ne se reportent pas dans les reprises (QS-12 A) ; **v1.4 en cours (Jarvis 14/11 18h56)** : le site vide les reprises et une conversation commencée avant l'oubli n'en range plus | 4, 4.1, 6.2, 9 |
| 6. « Claire a retiré X de votre liste. Remettre », depuis `done.memoire.liste_retraits` | 3, lot 6 |
| 7. Libellés des rubriques au vous : table du site | 5.1 |
| 8. Vecteurs côté site | 9.1 |
| 9. La reprise ne porte plus que 27 formations citées (le moteur coupe) | 6.2 |

La v3 est gardée dans `PLAN-SITE-v3.md`.

**v1.6 figée (santé, option A)** : une proposition absente de l'envoi signé de son tour a expiré (410), elle n'entre jamais en
reprise ; `ecartes` peut nommer un champ refusé par le contrôle ; vecteur site M-S8. **Écart remonté le 14/11, correctif validé tel quel par
Jarvis (19h50), v1.7 posée par Claudette 2, codé au lot 6** : la v1.6 accepte encore le Oui dès l'avis, avant l'envoi (5.5.4 point 2, M-PR16), alors que le contrôle
santé tourne après l'avis ; proposé : Oui accepté seulement si l'envoi du tour est arrivé et porte la proposition (sinon 409, puis
410), Non dès l'avis, 5 réessais à 2 s (supposé), levier `oui_avant_envoi`.

**v3** (pour mémoire) : aligné sur le CONTRAT v1.2 de Claudette 2 et sur les décisions de Matteo du 14/11 (CADRAGE, « Réponses de Matteo » :
15372, 15376, 15378). Ce qui change depuis la v2 (gardée dans `PLAN-SITE-v2.md`) :

- plus de carte dans le site : la relance passe par le lien de l'e-mail existant et par la phrase de Claire (section 10) ;
- la **proposition** : un fait déjà retenu ne change qu'après un oui de l'élève, par un bouton sous la réponse ou par écrit
  (section 7) ;
- mémoire éteinte = tout effacé (section 4) ; conversation supprimée = seul son résumé part (section 9) ;
- réception : mémoire éteinte, la reprise se range quand même (M-E4 v1.2) ; marque « avis sûr » par tour ; livraison des
  corrections à une conversation en cours (section 6).

Ma relecture du v1.2 : `RELECTURE-CONTRAT-C1-v1.2.md` (D1 à D5, S1 à S3, cités ici par leur numéro). Relances : `RELANCES.md`.
Textes vus par l'élève, à valider : `TEXTES-ELEVE-SITE.md`. Légal : `LEGAL-SITE.md`. Questions : `QUESTIONS-SITE.md`. Backlog :
`BACKLOG-AJOUT.md`.

## 0. Ce que le site sait déjà faire, et qui sert ici

| Fait | Mesure |
|---|---|
| Le relais du site écrit lui-même le corps envoyé au moteur, après avoir lu la session | `src/app/api/[[...route]]/route.ts:247` ; la réservation connaît le compte (`compteur.ts:176`) |
| Une réception moteur vers site, signée, par tour, secret dédié, qui retrouve compte et conversation depuis le tour, revérifie en base et n'écrit qu'une fois | `recevoirCopie`, `copies.ts:66-118` ; `tours.copie` |
| Chiffrement par compte (AES-256-GCM, clé du compte sous clé maîtresse), contexte lié au propriétaire | `chiffre.ts:21-49` |
| Un bloc chiffré par conversation ; détresse hors stockage, deux barrières | `conversations.ts:1-9`, l.285, l.320 |
| Effacement du compte en cascade, rejoué après une restauration | `profil.ts:66-81`, l.172 |
| Import des conversations de l'appareil au premier passage d'un compte, et appareil vidé quand il porte la marque d'un autre compte | `synchro.ts:200-240` |
| « Avis arrivé » se lit sur le tour : `etat = 'solde'`, posé par l'avis | `compteur.ts:321` |
| L'e-mail de rappel a déjà un bouton « Demander à Claire » vers le site | `gabarits.ts:84-97` |

**Faits porteurs trouvés en lisant :**

1. **« Télécharger mes données » ne télécharge rien** : le bouton appelle `v.portail` (portail Stripe), à l'ordinateur
   (`CompteOrdi.gen.tsx:533`) et au téléphone (`CompteTel.gen.tsx:514`) ; `v.telecharger` existe (`MachineCompte.tsx:189`) et aucun
   écran ne l'appelle. Réparé au lot 1 (QS-0, tranchée par Jarvis).
2. **La marque santé du site ne vaut que si la relecture est configurée** : `ecarterConversation` sort sans rien poser sans
   `CLAIRIERE_RELECTURE_SECRET` (`copies.ts:120-125`, l.139-141). La mémoire a sa propre marque (0014) et exige l'avis v2.
3. **La liste « Mes possibilités » d'un élève connecté s'efface à la déconnexion et ne revient jamais** (`effacement.ts:65-69`).
   Le passage de la liste sur le compte (décision 9) corrige ça.
4. **La table des tours ne sait pas si un avis était v2 et sûr** : `tours` porte `etat`, `fin`, `sensible`, ni version ni santé
   (`0001_comptes.sql:157-181`, `0013_copies.sql:29`). Il faut une colonne (section 2) : la réception et le bouton en dépendent.
5. **Le navigateur range `done` tel quel** : `DoneClairiereSchema` est en `.passthrough()` (`src/lib/clairiere/reponse.ts:52-73`)
   et `use-tour.ts:166-172` range le résultat entier dans le message (`clairiere: lu.data`), donc dans `orientai_history_v2` et dans
   la conversation gardée sur le serveur. Sans code neuf, les valeurs des propositions y entreraient (S1, section 7).

## 1. Ce que la mémoire contient

1. **Le profil du compte**, déjà en base : classe et voie (`profils`). Lu à chaque tour, pas recopié. **Le prénom, la date de
   naissance, l'e-mail et l'offre ne partent jamais** (CONTRAT 3.1).
2. **Le profil retenu** : les champs du profil du moteur, à schéma fermé (CONTRAT 4). Pas de champ libre. Libellés : table
   `libelles` des vecteurs, source unique côté moteur.
3. **Les résumés** des 5 dernières conversations, 240 caractères chacun (CONTRAT 3.3).
4. **Ma liste** (décision 9) : les formations enregistrées, par l'élève ou par Claire.
5. **La trace des changements**, pour que l'élève voie ce qui a changé (section 5) et pour livrer les corrections aux
   conversations en cours (section 6).

Forme rangée côté site, en clair avant chiffrement :

```json
{
  "v": 1,
  "profil": {
    "commune":   { "valeur": "Lyon", "lies": { "code_insee": "69123" }, "le": "2026-11-12T10:04:00Z",
                   "origine": "claire", "conversation": "<hachage>" },
    "interets":  { "elements": [ { "valeur": "informatique", "le": "...", "origine": "claire", "conversation": "<hachage>" },
                                 { "valeur": "jeux vidéo",   "le": "...", "origine": "eleve",  "conversation": null } ] }
  },
  "resumes": [ { "conversation": "<hachage>", "texte": "...", "le": "2026-11-12", "dernier_tour": "<tour_id>" } ],
  "trace":   [ { "le": "2026-11-15T08:30:00Z", "champ": "commune", "type": "modif", "valeur": "Paris", "avant": "Lyon",
                 "origine": "eleve", "par": "bouton", "conversation": "<hachage>" } ]
}
```

- `le` : heure du site (horodatage, pas seulement la date). Le moteur reçoit `maj_le`, la date seule (CONTRAT 3).
- `origine` : `claire` (case vide remplie, élément ajouté par Claire), `eleve` (tout ce que l'élève a dit oui ou corrigé). En v1.2,
  une modification ou un retrait d'un fait retenu est **toujours** la parole de l'élève : par « Voir et corriger » (`par:
  compte`), par un bouton (`par: bouton`) ou par un oui écrit que le moteur a confirmé (`par: ecrit`, `confirme: "ecrit"` de
  l'envoi). Ma lecture : un oui écrit est une parole de l'élève, donc `eleve`.
- `origine` et `conversation` par champ simple **et par élément de liste** : M-S3 retire les seuls éléments d'une conversation
  devenue sensible. `conversation` = `hacher(conv.id)` (`conversations.ts:333`) ; il ne sort jamais du site.
- `trace` : chaque changement, ajouts compris (il sert à la livraison, section 6). « Ce qui a changé » n'en montre que les
  modifications et les retraits. L'ancienne valeur (`avant`) s'efface après 30 jours (QS-9, tranchée par Jarvis) ; la ligne reste,
  sans elle. Une entrée de plus de 13 mois part (comme `tours`, `profil.ts:198`, supposé suffisant).

## 2. Stockage chiffré et migration 0014

Une ligne par compte et par usage, un bloc chiffré chacune. Mémoire et Ma liste séparées : effacer l'une ne touche pas l'autre
(QS-5, tranchée par Jarvis).

Migration `0014_memoire.sql` (la dernière est `0013_copies.sql`) :

```sql
CREATE TABLE memoires (
  compte_id text PRIMARY KEY REFERENCES comptes (id) ON DELETE CASCADE,
  donnees_chiffrees text NOT NULL,          -- chiffrer(json, cleDuCompte, 'memoire:<compte_id>')
  version integer NOT NULL DEFAULT 0,       -- écriture conditionnelle : l'élève et le moteur peuvent écrire en même temps
  modifie_le timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE listes (
  compte_id text PRIMARY KEY REFERENCES comptes (id) ON DELETE CASCADE,
  donnees_chiffrees text NOT NULL,          -- forme de orientai_possibilites_v1, plus `origine` et `conversation` par élément
  version integer NOT NULL DEFAULT 0,
  modifie_le timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE reprises (                      -- l'état de la conversation en cours (CONTRAT 3.1, `reprise`)
  compte_id text NOT NULL REFERENCES comptes (id) ON DELETE CASCADE,
  id_hache text NOT NULL,                    -- hacher(conversation_id), comme conversations.id_hache
  donnees_chiffrees text NOT NULL,           -- { moteur: {le, tour_id, profil, propositions}, reponses: [...], livre_jusqu_a }
  modifie_le timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (compte_id, id_hache)
);
CREATE TABLE conversations_sante (           -- santé vue dans une conversation, indépendante de la relecture (fait 0.2)
  cle text PRIMARY KEY,                      -- HMAC(CLAIRIERE_SUJET_SECRET, 'sante:' || conversation_hache)
  depuis timestamptz NOT NULL DEFAULT now()  -- purgée à 13 mois, comme conversations_sensibles (profil.ts:191)
);
ALTER TABLE profils ADD COLUMN memoire boolean NOT NULL DEFAULT true;  -- l'interrupteur (décision 5A)
ALTER TABLE profils ADD COLUMN classe_le timestamptz;                  -- date de la classe ; remplie avec onboarding_fini_le
ALTER TABLE profils ADD COLUMN oubli_le timestamptz;                   -- dernier Éteindre ou Tout oublier (4.1, v1.4)
UPDATE profils SET classe_le = onboarding_fini_le WHERE classe IS NOT NULL;
ALTER TABLE tours ADD COLUMN memoire boolean NOT NULL DEFAULT false;   -- un tour n'écrit dans la mémoire qu'une fois
ALTER TABLE tours ADD COLUMN avis_sur boolean NOT NULL DEFAULT false;  -- avis v2, sensible faux, sante_ecartee faux (fait 0.4)
```

- `tours.avis_sur` : posé à vrai dans le crochet `apres` de l'avis (`routes.ts:135-139`), à partir des mêmes valeurs que `santeVue`
  (l.134) et `sensible`. Faux par défaut : un avis v1, un avis illisible ou un tour sans avis ne valent jamais « sûr ».
- `reprises` : la partie `moteur` est remplacée à chaque envoi signé ; `reponses` (boutons) et `livre_jusqu_a` (section 6) ne le
  sont pas. C'est ce qui fait tenir M-PR16 (S3).
- `profils.modifie_le` ne date pas la classe : il bouge aux notifications et à la désinscription (`profil.ts:137`, `rappels.ts:56`).
  D'où `classe_le`, posée par `modifierProfil` quand la classe change.
- `DEFAULT true` allume la mémoire des comptes existants (décision 5A) ; ils sont prévenus par un bandeau à leur prochaine visite
  (QS-1, tranchée par Jarvis).
- Chaque geste sur l'interrupteur écrit une ligne `consentements` (sujet `memoire`), comme les notifications (`profil.ts:120-123`).
- Concurrence : `UPDATE ... WHERE version = $v`, relecture et nouvel essai (3 au plus). Supposé suffisant.
- **Jouée avant le code, sur la phrase de Matteo**, avec `base-prod.mjs`
  (`_orientai-ref/retouches-ecrans-2026-11-10/break-ui/mineur-historique/prod/`) : relevé en lecture seule avant (dernière migration
  0013, colonnes de `profils` et `tours`), migration, relevé après. Le code marche sans elle tant que `CLAIRIERE_MEMOIRE` n'est pas
  `on`, comme `sans-migration-0013.test.ts` le fait pour les copies.
- Taille : Ma liste à 200 formations avec instantané, vers 120 Kio (supposé, 600 octets par formation). La mémoire, sous 10 Kio
  (supposé).

## 3. Ma liste sur le compte (décision 9 ; Q9 et Q10 A, Matteo 15372)

**Pour l'élève connecté** : sa liste le suit d'un appareil à l'autre et ne disparaît plus à la déconnexion. Sans compte, rien ne
change : la liste reste dans le navigateur (`orientai_possibilites_v1`) et Claire n'y a pas accès.

- **Lecture et écriture** : le navigateur garde sa copie locale (la frise s'affiche sans réseau, `possibilites.ts:5-7`) ; pour un
  compte, le serveur fait foi. Le navigateur envoie des gestes (`ajouter`, `retirer`, `remettre`), pas la liste entière, pour
  qu'un ajout de Claire et un retrait de l'élève faits en même temps ne s'écrasent pas. Plafond 200 (`PLAFOND`, l.19).
- **Reprise de ce qui est dans le navigateur** : dans `arrivee` (`synchro.ts:200`), au même moment que l'import des conversations,
  donc seulement quand l'appareil ne porte la marque d'aucun compte (l.222). Union par identifiant, plafond 200, origine `eleve`.
  Une fois, la question : « Cet appareil a 4 formations enregistrées sans compte. Les ajouter à votre liste ? » (QS-8, tranchée par
  Jarvis).
- **Identifiants** : `psup:`, `psup_app:`, `mm:`, `univ:`, motif `^(psup|psup_app|mm|univ):[A-Za-z0-9]{1,20}$` mesuré par
  Claudette 2 sur la base servie (33 677 fiches, CONTRAT 3.3). Le site connaît déjà les quatre (`corps.ts:33-40`). Un identifiant
  local hors motif reste dans la liste de l'élève et n'est jamais envoyé au moteur.
- **Ce que Claire fait** : elle lit les 30 identifiants les plus récents ; elle ajoute quand l'élève le demande ou dit nettement
  qu'une formation l'intéresse, et ne retire que sur sa demande (Matteo 15372). Pas de proposition pour la liste : la demande vaut
  confirmation (CONTRAT 5.5.5). Ses gestes arrivent par l'envoi signé (section 6), 3 par tour au plus.
- **Ce que l'élève voit** :
  - sous la réponse : « Claire a ajouté BUT informatique à votre liste. Retirer » ; ou « Claire a retiré BUT informatique de votre
    liste. Remettre » (il faut `done.memoire.liste_retraits`, D3) ;
  - dans Mes possibilités, la carte porte « Ajoutée par Claire », et le même bouton pour retirer. **Structure de la page gardée** ;
  - liste pleine (200) : le site envoie `liste_pleine: true` au moteur (D5, CONTRAT 3.1), Claire ne promet pas l'ajout ; si un
    ajout arrive quand même, il est refusé et compté (M-L3), et l'élève voit « Votre liste est pleine (200 formations) :
    {formation} n'a pas été ajoutée. » ;
  - le « Remettre » d'un retrait de Claire se lit dans `done.memoire.liste_retraits` (CONTRAT 5.3), le nom de la formation dans la
    copie locale de la liste (c'était une formation de la liste) ; il rejoue un geste `remettre`, origine `eleve`.
- **Mémoire éteinte** : Claire ne lit plus la liste et n'y ajoute plus rien (l'outil n'est pas offert, D5). La liste reste sur le
  compte, entière : éteindre ne l'efface pas (D4).
- **Texte à changer** : la phrase de déconnexion (`phraseEffacementCompte`, `effacement.ts:66`) devient fausse pour un compte.

## 4. L'interrupteur et « Tout oublier » (décision 5A ; QS-2 A, Matteo 15372)

| Geste | Mémoire (profil, résumés, trace) | Reprises | Ma liste | Interrupteur |
|---|---|---|---|---|
| Éteindre | **effacée** (ligne `memoires` supprimée) | **effacées** ; `profils.oubli_le` posée (4.1) | gardée | éteint |
| Rallumer | repart vide | (aucune pour les conversations d'avant l'oubli) | gardée, de nouveau envoyée (M-R3) | allumé |
| Tout oublier | effacée | **effacées** ; `oubli_le` posée | gardée | reste allumé |

- Éteindre et « Tout oublier » demandent une confirmation ; textes exacts dans `TEXTES-ELEVE-SITE.md`, section 4 (ils disent que
  la liste, les conversations, la classe et la voie de Mon compte restent, et le reste accepté de 4.1). Annuler laisse tout en l'état.
- Mémoire éteinte : le site n'envoie que `v`, `allumee: false`, la reprise de la conversation en cours et ses `reponses` (CONTRAT 3.1, QS-2 bis tranchée par Jarvis) ; pas
  de résumé calculé (il ne servirait à rien) ; « Voir et corriger » montre « Claire ne retient rien en ce moment » et l'interrupteur.
- **Les reprises (v4, décision de Jarvis du 14/11 18h56, v1.4 du contrat à poser par Claudette 2)** : voir 4.1.

### 4.1 L'oubli et les conversations commencées

Écart trouvé en alignant sur la v1.3 : le contrat gardait les reprises à l'oubli (3.1). Une conversation rouverte des jours plus
tard, état du moteur perdu, repartait de sa reprise (CONTRAT 4.1, règle 1) : Claire y retrouvait la ville oubliée sans limite de
durée, et la confirmation « peuvent encore s'en servir quelques heures » était fausse. Remonté à Jarvis, tranché dans le sens de
Matteo (15392 : la conversation déjà ouverte, rien de plus). **Règle figée dans le CONTRAT v1.4, 3.1 bis**, qui fait foi ; ce que
le site code, en résumé :

1. À Éteindre et à « Tout oublier » : `profils.oubli_le = now()` (migration 0014), mémoire effacée, **lignes `reprises` de toutes
   les conversations du compte effacées**. `compte` (classe, voie) et Ma liste ne sont pas touchés : ce sont des réglages et la
   liste de l'élève, pas ce que Claire sait de lui.
2. Une conversation qui a un tour réservé avant `oubli_le` (« conversation d'avant l'oubli » : `tours`, même `compte_id` et
   `conversation_hache`, `cree_le < oubli_le`) :
   - sa reprise n'est **plus jamais** rangée, ni `livre_jusqu_a` avancé ;
   - les `changements` de **tous** ses tours sont ignorés, même ceux d'après l'oubli (sinon Claire relirait « j'habite à Lyon »
     dans l'historique et le réécrirait) ; sa `liste` s'applique ;
   - **aucun résumé** pour elle (ni à la première question d'une nouvelle conversation, ni au rattrapage) ;
   - Oui ou Non sur une proposition d'un tour d'avant l'oubli : **410 `PROPOSITION_EXPIREE`**, rien écrit, et plus de
     `memoire.reponses` pour ce tour.
3. Conversation commencée après l'oubli : un `modif` qui tombe sur une case vide de la mémoire s'écrit comme un `ajout`, `avant`
   null.
4. Reste accepté : l'état en mémoire vive du moteur pour la conversation en cours, 2 h d'inactivité au plus. Limite acceptée : un
   fait vraiment neuf dit dans une conversation d'avant l'oubli n'est pas retenu.

Une seule fonction du site répond « cette conversation est-elle d'avant l'oubli ? », appelée par la réception (lot 3), l'envoi et
les résumés (lot 4) et la route du bouton (lot 6) : un seul endroit à saboter, un seul à tester.

Vecteurs : M-O1, M-O3, M-O4, M-O5 (site ; M-O2 est moteur). Leviers : `reprise_apres_oubli_rangee` (M-O1),
`changements_apres_oubli` (M-O4), et du site `oubli_garde_reprises` (le geste n'efface pas les lignes),
`modif_garde_avant_oublie` (M-O3, second cas).

Texte de la confirmation (`TEXTES-ELEVE-SITE.md`, Matteo valide à la recette) : « Si une conversation est en cours, Claire peut
encore s'en servir jusqu'à la fin de celle-ci. »

## 5. Écran « Ce que Claire sait de vous » dans Mon compte (décisions 5A et 10)

**Structure gardée.** Mon compte a VOUS, PAIEMENT, NOTIFICATIONS, VOS DONNÉES (`CompteOrdi.gen.tsx` l.217 à 544, même ordre au
téléphone). Je n'ajoute qu'**un bloc de deux lignes**, au style des lignes existantes, entre VOUS et PAIEMENT :

```
CE QUE CLAIRE SAIT DE VOUS
  Claire se souvient de vous                         [interrupteur]
  9 choses retenues, 1 changement récent             Voir et corriger
```

« Voir et corriger » ouvre une **feuille** (`co-feuille`, comme la rétractation, `PageCompte.tsx:128-151`) :

```
Ce que Claire sait de vous                                        Fermer
Claire s'en sert pour vous répondre. Vous pouvez tout corriger.

CE QUI A CHANGÉ
  15 nov. Ville : Lyon devient Paris (vous avez dit oui)     Annuler
  15 nov. Ce qui vous intéresse : « médecine » retiré        Annuler

VOTRE PROFIL                       (classe et voie : dans « Vous »)
  Terminale, voie générale
VOTRE ANNÉE, SELON CLAIRE                  (seulement si différente)
  5e année après le bac                            Modifier  Retirer
VILLE
  Paris                                            Modifier  Retirer
CE QUI VOUS INTÉRESSE
  informatique                                     Modifier  Retirer
  jeux vidéo                                       Modifier  Retirer
  ...
                                                    + Ajouter
VOS DERNIÈRES CONVERSATIONS
  14 nov. A comparé BUT info et licence info...               Retirer

                                                 Tout oublier
```

- **Ce qui a changé** : modifications et retraits de la trace, du plus récent au plus ancien. Comme tout changement d'un fait
  retenu vient maintenant d'un oui de l'élève (CONTRAT 5.5), la ligne dit d'où vient le oui : « vous avez dit oui » (bouton ou
  écrit) ou « modifié par vous » (feuille). « Annuler » remet l'ancienne valeur pendant 30 jours (QS-9), origine `eleve`.
- **Votre année, selon Claire** : `niveau_actuel` et `statut` de la mémoire, montrés seulement s'ils disent autre chose que la
  classe du compte (cas du oui à « Master devient Terminale », section 7, et QS-11). Sinon la ligne n'existe pas : une seule classe
  à l'écran.
- **Sous la réponse de Claire**, quand une case vide a été remplie ou un oui confirmé : « Claire a mis à jour ce qu'elle sait de
  vous. Voir » (lien vers la feuille), seulement mémoire allumée. Une proposition seule ne l'affiche pas (`a_change` faux, CONTRAT
  5.3).
- **Modifier** : la ligne devient un champ, ou une liste déroulante pour les champs à liste fermée ; enregistré à la sortie du
  champ, comme le prénom (`onBlur={v.b_prenom}`, l.233). Origine `eleve`, `par: compte`.
- **Ajouter** : on choisit la rubrique (celles qui acceptent un texte), on écrit. Sous le champ : « N'écrivez pas ici
  d'informations sur votre santé. » (QS-6, tranchée par Jarvis). Le moteur filtre aussi à l'entrée (CONTRAT 7, M-S5).
- **Retirer** : immédiat, toast « Retiré » et « Annuler » quelques secondes.
- Mémoire vide : « Rien pour l'instant. Claire retient ce que vous lui dites en parlant. » Visiteur sans compte : rien.

### 5.1 Table des rubriques, au vous (point 7 ; CONTRAT 4 : « le contrat fixe les clés, pas les libellés affichés »)

Source unique côté site, un module (`src/lib/comptes/memoire-libelles.ts`, nom supposé). Les **valeurs** des listes fermées
gardent leur libellé de la table `libelles` des vecteurs (CONTRAT 8.6) ; seules les **rubriques** sont au site.

| Clé du contrat | Rubrique affichée |
|---|---|
| `statut` | Vous êtes |
| `niveau_actuel` | Votre année |
| `voie_bac` | Votre bac |
| `specialite_bac_pro` | Votre spécialité de bac pro |
| `specialites` | Vos spécialités |
| `moyenne` | Votre moyenne |
| `moyenne_detail` | Vos notes |
| `commune` (avec `code_insee`, jamais affiché) | Ville |
| `mobilite_km`, `pret_a_partir`, `zone_visee` | Jusqu'où vous pouvez aller |
| `budget` | Budget |
| `alternance` | Alternance |
| `interets` | Ce qui vous intéresse |
| `a_eviter` | Ce que vous voulez éviter |
| `projet` | Votre projet |
| `voeux` | Vos vœux |
| `formations_citees` | (jamais affiché : reprise seulement) |

Test : chaque clé du profil des vecteurs a sa rubrique, chaque code des listes fermées a son libellé dans `libelles` ; le test
**casse si les vecteurs gagnent une clé** absente de la table (même principe que M-P4 pour `listes.ts`). `statut` et
`niveau_actuel` ne s'affichent que sous « VOTRE ANNÉE, SELON CLAIRE », et seulement s'ils disent autre chose que la classe du
compte.

**Construction.** Les deux lignes vont dans l'atelier (`docs/refonte-clairiere/atelier-comptes/Compte-2-ordi.dc.html` et `-tel`),
puis `scripts/refonte-clairiere/parcours-vers-jsx.mjs` régénère les deux écrans. Le générateur n'est pas neutre sur main (il réécrit
aussi `RdvOrdi`, `RdvTel`, `SceneOrdi`, mesuré le 11/11) : régénérer, puis `git restore` de ces trois fichiers. La feuille est un
composant écrit à la main, monté comme `FeuilleRetractation`. Vérification : `/verify-web` (règle 8) et break-ui sur la feuille
(valeur de 120 caractères sans espace, 10 intérêts, 10 vœux, zéro fait, 20 changements, très grand texte à 1024).

## 6. Envoi au moteur et réception

### 6.1 Envoi (champ `memoire` du corps, `route.ts:247`)

- Joint quand : compte, `CLAIRIERE_MEMOIRE=on`, classe du billet `gratuit`, `premium` ou `temoin` (CONTRAT 3.2). **Pas de bit `memoire` dans le billet** (corrigé au lot 4, d'accord de Jarvis du 15/11) : le moteur n'en lit aucun
  (`src/api/billet.py` ne connaît que `relecture`, relu le 15/11 sur 32f53ee2) et décide sur la classe du billet ; un bit que personne ne
  lit serait un chemin mort.
- **Toujours** (dès que le bloc est joint) : `v: 1` et `allumee`, booléen tiré de `profils.memoire` (point 1 ; le moteur lit
  comme éteinte une `allumee` absente ou non booléenne, M-F14, et ne déduit jamais l'état des blocs présents).
- **Mémoire allumée** : en plus, `compte`, `profil`, `liste` (30 plus récents), `liste_pleine` (vrai si la liste compte 200
  formations, faux sinon : envoyé avec la liste), `resumes`, `echeances`, `reprise` dès le 2e tour, `reponses` s'il y en a.
  **Éteinte** : `v`, `allumee: false`, `reprise`, `reponses` s'il y en a ; rien du compte.
- **`reponses`** (point 2, CONTRAT 3.1 et 5.5.3) : `{tour_id, items: [{n, reponse: "oui" | "non"}]}`, 3 au plus, pour le
  **dernier tour** de la conversation (définition ci-dessous) ; envoyé **même quand la reprise est d'un tour plus ancien** (son
  envoi pas encore arrivé ou refusé), et mémoire éteinte comprise. Absent s'il n'y a aucune réponse à ce tour.
- `echeances` : au plus 3 échéances dans les 21 jours (fenêtre supposée), tirées de `rappels-dates.ts` pour la classe du compte,
  donc pour la Terminale seule aujourd'hui (`CLASSES_AVEC_RAPPELS`, `rappels-dates.ts:23-24` ; QS-7 réduite). Fonction pure et son
  test (Matteo 15376 : la phrase de Claire dans sa réponse).
- `reprise.propositions` : envoyées seulement si le tour de la reprise est le **dernier tour** de la conversation, c'est-à-dire le
  plus récent par `cree_le` des tours de `(compte_id, conversation_hache)` qui ne sont pas `rendu`, celui qu'on réserve exclu
  (M-PR18). Moins celles auxquelles l'élève a répondu par bouton.
- **Livraison des corrections à une conversation en cours (D1)**. Avant d'envoyer, le site applique à la reprise :
  - les changements de la mémoire datés après `livre_jusqu_a` et qui ne viennent pas de cette conversation (modifications et
    retraits de l'élève, cases remplies ailleurs), dans l'ordre de la trace ;
  - les réponses Oui aux boutons de cette conversation datées après `livre_jusqu_a` (le champ prend `valeur`, l'élément part pour
    un retrait, `lies` avec).
  `livre_jusqu_a` avance à l'arrivée d'un envoi signé qui dit `depart` **`memoire` ou `reprise`** (point 4, CONTRAT 4.2) : il
  prend le `cree_le` de ce tour. Un envoi `depart: etat` ne le fait pas avancer, et la correction repart au tour suivant. Rejouer
  une correction déjà lue est sans effet. Éteindre et « Tout oublier » ne sont pas des changements à réappliquer (point 5).
- **Coupe à 6 000 caractères** (JSON compact), par le site, dans l'ordre du contrat (point 3, CONTRAT 3.3) : les résumés du plus
  ancien au plus récent, puis les échéances de la plus lointaine à la plus proche, puis la liste par la fin (plus anciens), puis
  les éléments du profil du plus ancien au plus récent (`maj_le`), puis `compte`. **Jamais** `v`, `allumee`, `liste_pleine`,
  `reprise` ni `reponses`. La part jamais coupée tient sous 6 000 (mesure de Claudette 2 : 5 982 caractères à ses bornes,
  `mesures/memoire_incoupable_v13.txt`) ; le test du site rejoue M-F10 sur sa propre sérialisation, pour qu'une forme du site qui
  grandit rougisse au lieu de dépasser. Levier `coupe_ordre_v12` (l'ordre de la v1.2, sans échéances ni `compte`) : doit rougir.
- Le navigateur ne porte jamais la mémoire : serveur à serveur, comme le billet.
- **Précisions de lecture du moteur (M0, acceptées par Jarvis, CONTRAT section 11 ; pas de changement de forme)** : un champ inconnu
  ou un code hors liste dans `profil` est écarté et nommé `{bloc: "profil.<champ>", motif: "forme"}` ; un identifiant hors motif
  dans `liste` est refusé seul, `{liste, forme}` nommé une fois ; **mémoire éteinte, tout bloc du compte envoyé quand même est
  nommé `forme`** : le site n'envoie alors que `v`, `allumee: false`, `reprise` et `reponses`, rien d'autre (test : la
  sérialisation mémoire éteinte n'a que ces clés) ; une proposition de la reprise est lue sur sa forme seule (valeur de 120
  caractères au plus), `n` unique de 1 à 3. Le site filtre donc lui-même les identifiants hors motif avant d'envoyer (3), pour
  que `blocs_ecartes` reste vide sur un envoi sain : un `forme` reçu dans `done` signale un défaut du site.
- **Vecteurs** : copiés à l'octet depuis le dépôt du moteur (`docs/memoire/CONTRAT-memoire-vecteurs.json`, sha relayé par Jarvis à
  chaque régénération ; M0 : `1c5ed92899d9` ; v1.5 : `6afbe6167f23`, commit 22d84c3c, seul le champ `contrat` change ; v1.7 : `f52ad939384e`, commit 8e22c0fd, celui à copier au lot 4), jamais retapés. Le test du site vérifie le sha copié contre celui qu'il cite.

### 6.2 Réception : `POST /api/v1/moteur/memoire`

Sur le modèle de `recevoirCopie` (`copies.ts:66-118`) : taille bornée, signature, secret dédié `CLAIRIERE_MEMOIRE_SECRET`, forme
stricte. Une transaction, ligne du tour `FOR UPDATE`, puis :

1. le tour existe, a un compte et une conversation (un tour sensible est anonymisé à son avis, `compteur.ts:308` : il tombe ici) ;
2. il n'a pas déjà écrit (`tours.memoire`) ;
3. il est soldé et `tours.avis_sur` est vrai ;
4. la conversation n'est ni dans `conversations_sensibles` ni dans `conversations_sante` ;
5. chaque champ et chaque élément au schéma fermé, aux bornes ; filet : une adresse e-mail ou un téléphone lisibles, et l'élément
   est refusé (comme CP-R7, CP-R8, M-E5) ;
6. **puis, selon l'interrupteur à la réception** (M-E4, CONTRAT 5.4 v1.2) :
   - allumé : reprise rangée (partie `moteur` de `reprises`), `changements` appliqués à la mémoire et ajoutés à la trace, `liste`
     appliquée (instantané construit par le site, `instantaneDeLaFiche`, `route.ts:81` ; fiche introuvable : ajout refusé et
     compté, M-L4 ; plafond 200, M-L3) ;
   - éteint : reprise rangée, rien d'autre ;
   - dans les deux cas, la règle de l'oubli (4.1) passe avant : conversation qui a un tour réservé avant `profils.oubli_le`,
     reprise jamais rangée et `changements` ignorés pour tout tour de cette conversation, Ma liste appliquée (CONTRAT 3.1 bis point 5, M-O4 ; corrigé au lot 3, la ligne d'avant ignorait aussi `liste`) ; `modif` sur une case vide écrit
     comme `ajout`, `avant` à null ;
7. `livre_jusqu_a` avance si `depart` vaut `memoire` ou `reprise` (6.1), y compris mémoire éteinte (la reprise se range) ; la
   ligne `reprises` est créée au premier envoi accepté si elle n'existe pas (premier tour, `depart: memoire`) ;
8. `tours.memoire = true`.

Un refus en 1 à 5 garde tout l'envoi, reprise comprise. Réponse 204 (écrit ou refusé, sans dire pourquoi), 400, 401, 413. Le moteur compte le
succès sur un **204** et réessaie une fois à 5 s (M3, comme la copie) : la route reste idempotente sur `tours.memoire`, et un
second envoi du même tour rend 204 sans rien écrire (M-E3). Essai de bout en bout : `CLAIRIERE_MEMOIRE_SECRET` identique des deux
côtés en local, par un fichier local convenu avec Jarvis, jamais par message. Refus
comptés par motif, sans contenu.

**Ce qui s'applique, et comment** :

- un `changement` `ajout` (case vide, élément nouveau) : écrit, origine `claire`, liée à la conversation du tour ;
- un `changement` `modif` ou `retrait` avec `confirme: "ecrit"` : écrit, origine `eleve`, `par: ecrit`, `avant` gardé ;
- **un élément d'origine `eleve` plus récent que la réservation du tour** (`tours.cree_le`, horloge du site, comme les heures de
  la trace) n'est jamais remplacé par un changement de ce tour (M-C2) : l'élève a corrigé pendant que Claire répondait ;
- `propositions` : jamais appliquées à la mémoire, rangées avec la reprise seulement (CONTRAT 5.2) ;
- `profil.formations_citees` : rangées telles que reçues ; le moteur les coupe aux 27 plus récentes (point 9, CONTRAT 3.3,
  M-F11). Le site ne recoupe pas, mais la forme stricte refuse plus de 27 (un moteur qui ne couperait plus serait vu ici, pas en
  prod au-delà de 6 000) ;
- `avant_de` : le site n'affiche un changement comme correction de la mémoire que s'il vaut `memoire` (CONTRAT 5.2).

**Effacements qui suivent la détresse et la santé.** Dans le crochet de l'avis (`routes.ts:135-139`), sous un point de sauvegarde
comme `ecarterSansCasser` (`copies.ts:151`), pour ne jamais casser le solde :

- avis `sensible` : les éléments et champs d'origine cette conversation partent de la mémoire et de la trace, son résumé, sa
  reprise, et les formations que Claire a ajoutées pendant elle (décision D4 du contrat des comptes sur la détresse : toute la conversation ; M-S3) ;
- avis v2 `sante_ecartee` (ou illisible) : marque `conversations_sante` posée, `avis_sur` reste faux ; ce qui était rangé avant
  reste (CONTRAT 7, M-S7) ;
- tour soldé en panne sans avis : `avis_sur` faux, rien de ce tour ne sera rangé.

## 7. La proposition : boutons sous la réponse (CONTRAT 5.5.4 ; Matteo 15372, 15378)

Quand l'élève dit autre chose que ce que Claire sait, Claire répond quand même, signale l'écart, et rien ne change sans son oui.
Le site affiche le oui possible et l'applique.

### 7.1 Ce que l'élève voit

Sous la **dernière** réponse seulement, une ligne par proposition (3 au plus), au style discret des lignes « Claire a ajouté » :

```
Mettre à jour : 5e année après le bac devient terminale ?       Oui   Non
Oublier : « médecine » dans ce qui vous intéresse ?             Oui   Non
```

- Libellés des valeurs : la table `libelles` du CONTRAT 8.6, lue dans le fichier de vecteurs, seule source (`bac+5` s'y lit « 5e année
  après le bac ») ; jamais de libellé de valeur en dur dans le site. Rubriques : table 5.1.
- Après Oui : la ligne devient « C'est noté. » (mémoire allumée : plus « Voir » vers la feuille). Après Non : « D'accord, rien
  ne change. » Les deux s'effacent à la question suivante.
- Après un Oui sur l'année (`niveau_actuel` ou `statut`) : la classe du compte ne change pas (CONTRAT 5.5.4, point 5 : la table
  4.4 ne va que de la classe vers le niveau). **QS-11 A** (tranchée par Jarvis, CONTRAT 5.5.4 point 5) : une ligne « Votre classe
  dans Mon compte reste {classe}. » lien « La changer » (vers « Vous »), rien d'automatique.
- Mémoire éteinte : les mêmes boutons ; le Oui ne touche que la conversation en cours (CONTRAT 5.5.1). La ligne après Oui dit
  « C'est noté pour cette conversation. »
- Les boutons ne sont **jamais rangés** : ni dans `orientai_history_v2`, ni dans la conversation gardée sur le serveur. Au
  rechargement de la page, ils ont disparu ; l'élève peut encore répondre par écrit (CONTRAT 5.5.3) ou corriger dans Mon compte.

### 7.2 Ce que fait le navigateur

- Il lit `done.memoire.propositions` dans l'écran, et **retire `memoire` de `done` avant de ranger le message** (fait 0.5, S1),
  à l'écriture (`use-tour.ts:166-172`) et à la relecture (`src/lib/storage/conversations.ts:3`). Une seule fonction, testée.
- Au clic : `POST /api/v1/memoire/reponse`, avec la session de l'élève, corps `{conversation_id, tour_id, n, reponse, champ, type,
  valeur, lies}`.
- `409 AVIS_ATTENDU` : bouton « Un instant... », nouvel essai, 3 fois à 2 s (supposé, CONTRAT 5.5.4 ; délai à mesurer au lot 3,
  RELECTURE v1.2, 3.4). Après 3 échecs : « Ce n'est pas encore possible. Vous pouvez le faire dans Mon compte. »
- `410 PROPOSITION_EXPIREE` (RELECTURE v1.2, 3.2) : la ligne devient « Ce changement n'est plus possible ici. Vous pouvez le
  faire dans Mon compte. »

### 7.3 Ce que fait le serveur du site

Route `POST /api/v1/memoire/reponse`, sur le modèle des routes du compte (session, mêmes protections) :

1. Le compte de la session possède la conversation (`hacher(conversation_id)` et `compte_id`).
2. `tour_id` est le dernier tour de la conversation (6.1). Sinon : 410.
3. Le tour est soldé (`etat = 'solde'`). Sinon : 409 `AVIS_ATTENDU`.
4. `tours.avis_sur` vrai, conversation ni dans `conversations_sensibles` ni dans `conversations_sante`. Sinon : 410 (M-PR12).
5. `champ`, `type`, `valeur`, `lies` au schéma fermé et aux bornes, filet adresse et téléphone. Sinon : 400.
6. **Oui**, mémoire allumée : appliqué à la mémoire comme une correction faite dans « Voir et corriger » (origine `eleve`, `par:
   bouton`, heure du clic, `avant` gardé). Dans tous les cas, la réponse est rangée dans `reprises.reponses` de cette conversation,
   à part de la partie `moteur` (M-PR16), sous la forme de l'envoi : `{tour_id, items: [{n, reponse, le}]}` (`le` reste au site,
   il sert à 6.1). **Non** : rangée, rien d'autre. Une réponse à un tour qui n'est plus le dernier ne repart jamais (6.1).
7. Une réponse déjà rangée pour (`tour_id`, `n`) n'est pas réécrite (deux clics, deux onglets) : la première compte.
8. Rien ne part au moteur : il l'apprend par la reprise au tour suivant (6.1, D1).

Ce que le bouton permet, l'élève peut déjà le faire dans « Voir et corriger » : la route n'ouvre aucun droit neuf. Elle ne
vérifie pas que la proposition vient du moteur (l'envoi signé peut arriver après le clic, M-PR16) ; elle n'en a pas besoin.

### 7.4 Le oui écrit

Rien à faire de plus côté site : le moteur confirme (CONTRAT 5.5.3), l'envoi signé porte `confirme: "ecrit"`, la réception
l'applique (6.2).

## 8. Résumés

- Demandés par le site (CONTRAT 6, usage `memoire` de `/v2/court`), mémoire allumée seulement, à la première question d'une
  nouvelle conversation, **après** le départ du flux, pour la conversation la plus récente sans résumé ou modifiée depuis ;
  rattrapage dans la tâche quotidienne. Un résumé par dernier tour (409 au second appel pour le même `tour_id`).
- **Jamais de résumé, ni de ligne de secours, pour une conversation marquée** `conversations_sante` ou `conversations_sensibles`, ou
  d'avant l'oubli (3.1 bis) : ni à la première question, ni au rattrapage. Un résumé déjà rangé avant la marque santé reste (même
  règle que M-S7 : ce qui était rangé avant reste) mais n'est jamais refait ; la marque détresse l'efface (M-S3). Raison : un résumé
  refait couvrirait le tour santé, et la ligne de secours reprend le titre de la conversation, que le lexique du moteur ne voit pas.
  Absent du CONTRAT (sections 6 et 7 : seul le lexique du moteur sur le résumé) : remonté à Jarvis le 14/11 19h35 pour précision.
  Levier `resume_conversation_sante` : doit faire rougir le test du cas C3 du scénario.
- Consigne du moteur validée telle quelle par Matteo (15372). Secours sans modèle si `texte` est `null` : date, titre de la
  conversation, formations citées (Q3 A).
- Le serveur déchiffre la conversation gardée pour en tirer les questions de l'élève (`lireConversations`, `conversations.ts:368`).
  Le commentaire « le serveur ne cherche ni ne lit dedans » (l.2) devient faux : réécrit avec le code. Politique : `LEGAL-SITE.md`.
- Coût : supposé 0,0004 USD par résumé (CONTRAT 6), au budget du moteur.
- **Précisions du moteur (M3, relayées par Jarvis le 14/11 19h22)** : `/v2/court` usage `memoire` rend **403 `MEMOIRE_COUPEE`**
  mémoire coupée, sans billet ou `sans_compte` : le site n'appelle pas dans ces cas, et sur un 403 reçu garde la ligne de secours
  (Q3 A), sans réessai. Second appel pour le même `tour_id` : 409, registre en mémoire vive du moteur (après un redémarrage, un
  résumé peut être refait une fois : le site garde le premier rangé, il ne remplace pas un résumé du même `dernier_tour`). Le
  moteur date lui-même l'affichage (« 12 novembre : ... ») depuis la date ISO envoyée : le site envoie `date` en AAAA-MM-JJ,
  jamais un texte.

## 9. Droit d'accès, effacements, inactivité

| Geste | Mémoire | Reprises | Ma liste | Où |
|---|---|---|---|---|
| Supprimer mon compte, inactivité 12 mois, refus sous 15 ans, abandon | partie (cascade) | parties | partie | `effacerCompte`, `profil.ts:79` |
| Restauration d'une sauvegarde | idem, `rejouerEffacements` | idem | idem | `profil.ts:172` |
| Supprimer une conversation | **geste absent du site** (Jarvis, A, 14/11 19h25) : la route existe (`routes.ts:183`), aucun écran ne l'appelle (`grep -rn deleteConversation src/components` vide). Au backlog. La route, si un client l'appelle, efface son résumé et sa reprise | sa reprise part | ce que Claire y a ajouté reste | `supprimerConversation`, `routes.ts:183` |
| Effacer l'historique | résumés partent ; le reste reste | toutes parties | reste | `supprimerConversations`, l.387 |
| Éteindre la mémoire | effacée (QS-2 A, Matteo 15372) | effacées, `oubli_le` (4.1) | reste | `modifierProfil` |
| Tout oublier | effacée | effacées, `oubli_le` | reste | nouvelle route |
| Télécharger mes données | ajoutée à l'export (profil retenu, résumés, trace, interrupteur) | **ajoutées, profil de chaque reprise** (v4 : elles durent autant que leur conversation, même mémoire éteinte : ce sont des données de l'élève, plus un état technique) | ajoutée | `exporterDonnees`, l.414, **et le bouton rebranché sur `v.telecharger`** |
| Console | ne voit jamais la mémoire ni la liste, ni leur taille | | | politique, section 5 |

- Conversation supprimée : un élément de la mémoire garde son lien `conversation` vers elle, devenu orphelin. Sans effet : ce lien
  ne sert qu'à M-S3, et une conversation supprimée ne peut plus devenir sensible. Le texte de Mon compte le dit déjà pour
  l'historique (« Vos formations et vos réglages restent »).

Tests avec un levier de sabotage par garantie (règle 9), chacun doit faire rougir son test : `memoire_en_clair`, `liste_en_clair`,
`memoire_sans_cascade`, `memoire_garde_sensible`, `memoire_avis_v1_accepte`, `memoire_eteinte_ecrite` (M-E4 : rien que la reprise),
`memoire_secret_avis`, `memoire_deux_fois`, `fait_eleve_ecrase_par_reprise` (M-C2), `import_liste_appareil_marque`,
`memoire_dans_historique` (M-PR15), `bouton_sans_avis_sur` (M-PR12), `reponse_ecrasee_par_envoi` (M-PR16), `propositions_anciennes`
(M-PR18), `livraison_sur_le` (D1, M-C3 : revenir à la règle « datée après `reprise.le` » doit rougir), `eteindre_garde_memoire`,
et en v4 : `livre_sur_reprise_seule` (M-C1 et M-C3 : `livre_jusqu_a` n'avance que sur `reprise`, la correction repart sans fin
après un premier tour en `memoire`), `coupe_ordre_v12` (6.1), `reprise_apres_oubli_rangee`, `oubli_garde_reprises`, `modif_garde_avant_oublie` (4.1), `allumee_omise` (M-F14 côté
site : le bloc part sans `allumee` mémoire éteinte), `reponses_sur_reprise` (M-PR14 : `reponses` prises sur le tour de la reprise
au lieu du dernier tour).

### 9.1 Vecteurs côté site (point 8)

Rejoués par les tests du site depuis `docs/memoire/CONTRAT-memoire-vecteurs.json`, copié à l'octet du dépôt du moteur (généré par
`gen_vecteurs_memoire.py`, M0 de Claudette 2), jamais retapés. Le test échoue si le fichier contient un vecteur marqué site
qu'aucun test ne joue (compte des vecteurs à côté du témoin).

| Lot | Vecteurs |
|---|---|
| 1 | M-E5 (filet de la feuille, même fonction que la réception) ; la moitié « effacer » de M-R3 ; table `libelles` (8.6) et table 5.1, avec la copie des vecteurs faite dès le lot 1 (sha `f52ad939384e`, `memoire-libelles.test.ts`) ; M-F5 côté site (champ inconnu refusé) |
| 2 | M-L3, M-L4 (avec la réception) |
| 3 | M-E1, M-E2, M-E3, M-E4, M-E5, M-S3, M-S7, M-C2, M-PR16 (réception), M-F11 (forme stricte des 27), M-O1, M-O3, M-O4 |
| 4 | M-R3 (entier), M-F10 (part jamais coupée, sérialisation du site), M-F13 (motif des identifiants), M-F14 (`allumee`), M-P4 (`listes.ts`), M-C1 (sur `livre_jusqu_a`), M-C3, M-C4, M-PR13, M-PR14 (`reponses` en règle 2 et 3), M-PR18, vecteur « jamais plus de 5 résumés ni de 6 000 caractères » (3.3), M-O5 (pas de résumé d'avant l'oubli) |
| 6 | M-PR12, M-PR15, M-PR16 (clic), M-L7 (affichage de `liste_retraits`), M-O5 (bouton d'avant l'oubli) |

Les vecteurs moteur seuls (M-F0 à M-F9, M-F12, M-J, M-L1, M-L2, M-L5, M-L6, M-S1, M-S2, M-S4 à M-S6, M-R1, M-R2, M-PR1 à M-PR11,
M-PR17, M-PR19 à M-PR22) ne sont pas joués par le site. Un vecteur dont la répartition n'est pas claire à la lecture du fichier
généré remonte à Jarvis.

## 10. Relance (Matteo 15376)

Ni carte ni calendrier dans le site. Deux choses seulement :

- **Le bloc `echeances`** envoyé au moteur (6.1), pour que Claire en parle une fois dans sa réponse (R1 de Claudette 2). Environ
  1 heure (fonction pure et son test).
- **Le lien de l'e-mail existant** : le bouton « Demander à Claire » (`gabarits.ts:89-94`) devient « Faire le point avec Claire »,
  et le lien ouvre une conversation neuve avec une question écrite d'avance, que l'élève envoie lui-même (« Où en sont mes vœux
  avant le 11 mars ? »). Le lien porte l'identifiant du rappel (`?rappel=parcoursup-voeux-fin-2027`), jamais un texte : la question
  vient d'une liste fermée dans le site, une par rappel. Rien de la mémoire ne part chez Brevo (`rappels.ts:7` tient). Aujourd'hui
  aucune page de conversation ne lit un paramètre d'adresse (mesure du 14/11 : `useSearchParams` n'apparaît que dans les pages
  d'essai `essai-scene`). Environ 2 heures (supposé). Détail : `RELANCES.md`.

## 11. Lots, ordre, estimation

Variable d'allumage `CLAIRIERE_MEMOIRE` (`on` seul ouvre), même principe que `CLAIRIERE_RAPPELS` (`rappels.ts:4`).

| Lot | Contenu | Dépend de | Estimation (supposée) |
|---|---|---|---|
| 0 | Migration 0014 (section 2 : `memoires`, `listes`, `reprises`, `conversations_sante`, `profils.memoire`, `profils.classe_le`, `tours.memoire`, `tours.avis_sur`) écrite et testée en local, puis jouée en prod sur la phrase de Matteo, relevés avant et après | validation du plan | 1 h |
| 1 | `memoire.ts` (lire, écrire avec version, bornes, trace), table des rubriques (5.1), routes de l'élève (voir, modifier, ajouter, retirer, annuler, tout oublier, interrupteur ; Éteindre et « Tout oublier » effacent la mémoire **et les reprises** et posent `oubli_le`, 4.1 ; la ligne d'avant, « reprises gardées », datait de la v1.3), effacements (section 9), export **et bouton réparé**, BACKLOG-AJOUT reporté au backlog du dépôt, tests et leviers | 0 | 1 jour |
| 2 | Ma liste sur le compte : routes de gestes, reprise du navigateur avec la question (QS-8), contexte `possibilites-context.tsx` branché, mention « Ajoutée par Claire », phrase de déconnexion | 0 | 1 jour |
| 3 | Réception `POST /api/v1/moteur/memoire` (6.2), `avis_sur` dans le crochet de l'avis, marque santé, effacements, `livre_jusqu_a` sur `memoire` ou `reprise`, forme stricte (27 citées), mesure du délai de l'avis, vecteurs | CONTRAT figé (fait) | 1,25 jour |
| 4 | Envoi : bit du billet, `memoire` composée (`v`, `allumee` toujours, blocs, `liste_pleine`, `echeances`, `reponses` du dernier tour, livraison des corrections, propositions du dernier tour), coupe à 6 000 dans l'ordre v1.3 ; résumés (section 8) | CONTRAT figé (fait) | 1,25 jour |
| 5 | Écran : deux lignes dans l'atelier, régénération sans toucher aux autres écrans, feuille, break-ui, `/verify-web` | 1 | 1,5 jour |
| 6 | Sous la réponse : boutons de proposition, `memoire` retirée avant de ranger (S1), route de réponse, 409 et 410, réessais, ligne sur la classe (QS-11 A) ; lignes « Claire a ajouté / a retiré X. Retirer / Remettre » (`liste_ajouts`, `liste_retraits`) et « Claire a mis à jour ». break-ui sur ces lignes | 1, 2, 3 | 1 jour |
| 7 | Relance : bouton de l'e-mail et question écrite d'avance | 4 | 0,25 jour |
| 8 | Textes : politique, conditions, bandeau aux comptes existants (QS-1) ; publiés avant d'allumer | avis de l'avocat | 0,5 jour |
| 9 | Mise en prod : site (variable absente), puis `CLAIRIERE_MEMOIRE=on`, puis le moteur ; scénario de Matteo et 20 questions avec et sans mémoire (décision 8B) | tout | 0,5 jour côté site |

Total site : **environ 8,5 jours de travail**, supposé (v2 : 7 à 8 ; la carte part, la proposition et la livraison des corrections
arrivent). Référence : la relecture du 12/11, 8 PR en une journée et demie, sans écran neuf ni liste à migrer. Tient avant le
17/12 si le contrat est figé avant le 25/11 (supposé), avec moins de marge qu'en v2. Les lots 1 et 2 peuvent partir dès la
migration jouée, sans attendre le contrat.

**Branches (v4, ordre 1855)** : worktree neuf `OrientAI_Platform-wt-memoire` depuis `origin/main` ; branche d'intégration
`feat/memoire-eleve` et sa PR brouillon vers main dès le premier commit, pour que les vérifications tournent sur la branche ;
une branche par lot (`feat/memoire-lot-N`) depuis l'intégration, fusionnée dans l'intégration. Commit étroit (règle 14), la
migration jamais dans le même commit que le code qui la lit sans garde. `CLAIRIERE_MEMOIRE` n'est jamais allumée en prod par
moi : Matteo allume, après l'avis de l'avocat. Le lot 8 est rédigé, pas publié.
