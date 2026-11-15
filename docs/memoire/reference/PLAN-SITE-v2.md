# Mémoire de l'élève : plan du site (Claudette 1, v2 du 14/11/2026)

Ordre 2026-11-14-1650. Conception seule, aucune ligne de code. Code lu : site `origin/main` 3e24542, par `git archive` dans une
copie jetable. Ce qui n'a pas de mesure est marqué « supposé ».

v2 : aligné sur le CONTRAT v0 de Claudette 2 et sur les trois changements qu'elle annonce pour sa v1 (relayés par Jarvis le 14/11
vers 16h55 : journal `changements`, envoi signé après l'avis, Ma liste à la place de `formations_interet`), et sur les décisions 9
et 10 de Matteo (15361, fin de CADRAGE.md). Ma relecture du contrat : `RELECTURE-CONTRAT-C1.md`. Relances : `RELANCES.md`.
Textes légaux : `LEGAL-SITE.md`. Questions à Matteo : `QUESTIONS-SITE.md`. Ajout au BACKLOG du dépôt : `BACKLOG-AJOUT.md`.

## 0. Ce que le site sait déjà faire, et qui sert ici

| Fait | Mesure |
|---|---|
| Le relais du site écrit lui-même le corps envoyé au moteur, après avoir lu la session | `src/app/api/[[...route]]/route.ts:247` ; la réservation connaît le compte (`compteur.ts:176`) |
| Une réception moteur vers site, signée, par tour, secret dédié, qui retrouve compte et conversation depuis le tour, revérifie en base et n'écrit qu'une fois | `recevoirCopie`, `copies.ts:66-118` ; `tours.copie` |
| Chiffrement par compte (AES-256-GCM, clé du compte sous clé maîtresse), contexte lié au propriétaire | `chiffre.ts:21-49` |
| Un bloc chiffré par conversation ; détresse hors stockage, deux barrières | `conversations.ts:1-9`, l.285, l.320 |
| Effacement du compte en cascade, rejoué après une restauration | `profil.ts:66-81`, l.172 |
| Import des conversations de l'appareil au premier passage d'un compte, et appareil vidé quand il porte la marque d'un autre compte | `synchro.ts:200-240` |
| La trame `done` accepte des clés neuves sans casser le flux | `src/lib/api/schemas.ts:182-192` (`passthrough`) |

**Trois faits porteurs trouvés en lisant :**

1. **« Télécharger mes données » ne télécharge rien** : le bouton de Mon compte appelle `v.portail` (portail Stripe), à
   l'ordinateur (`CompteOrdi.gen.tsx:533`) et au téléphone (`CompteTel.gen.tsx:514`) ; `v.telecharger` existe
   (`MachineCompte.tsx:189`) et aucun écran ne l'appelle. Le droit d'accès promis (politique, section 8) ne marche pas aujourd'hui.
   Corrigé au lot 1, puisque l'export doit couvrir la mémoire (QS-0).
2. **La marque santé du site ne vaut que si la relecture est configurée** : `ecarterConversation` sort sans rien poser sans
   `CLAIRIERE_RELECTURE_SECRET` (`copies.ts:120-125`, l.139-141), et la santé n'est lue que dans un avis v2 (`routes.ts:134`). La
   mémoire a sa propre marque (migration 0014) et exige un moteur en avis v2.
3. **Aujourd'hui la liste « Mes possibilités » d'un élève connecté s'efface de l'appareil à la déconnexion et ne revient jamais**
   (texte de l'écran : « seront effacés de cet appareil. Vous ne pourrez pas les retrouver », `effacement.ts:65-69`). Le passage de
   la liste sur le compte (décision 9) corrige ça.

## 1. Ce que la mémoire contient

1. **Le profil du compte**, déjà en base : classe et voie (`profils`). Lu à chaque tour, pas recopié. **Le prénom, la date de
   naissance, l'e-mail et l'offre ne partent jamais** (CONTRAT 3.1, et la fiche « Comment je fonctionne » le promet).
2. **Le profil retenu** : les champs du profil du moteur, à schéma fermé (CONTRAT section 4 : statut, classe, voie du bac,
   spécialités, moyenne et notes, ville, mobilité, budget, alternance, intérêts, à éviter, projet, vœux). Pas de champ libre : c'est
   ce qui permet le filtre santé champ par champ et l'affichage ligne par ligne. Libellés français : table `libelles` des vecteurs,
   source unique côté moteur.
3. **Les résumés** des 5 dernières conversations, 240 caractères chacun (CONTRAT 3.3).
4. **Ma liste** (décision 9) : les formations enregistrées, par l'élève ou par Claire. Elle remplace `formations_interet`.
5. **La trace des changements faits par Claire** (décision 10), pour que l'élève voie ce qui a changé (section 4).

Forme rangée côté site, en clair avant chiffrement (supposée, à arrêter avec le CONTRAT v1) :

```json
{
  "v": 1,
  "profil": {
    "commune":   { "valeur": "Lyon", "maj_le": "2026-11-12", "origine": "claire", "conversation": "<hachage>" },
    "interets":  { "elements": [ { "valeur": "informatique", "maj_le": "2026-11-12", "origine": "claire", "conversation": "<hachage>" },
                                 { "valeur": "jeux vidéo",   "maj_le": "2026-11-15", "origine": "eleve",  "conversation": null } ] }
  },
  "resumes":     [ { "conversation": "<hachage>", "texte": "...", "le": "2026-11-12", "dernier_tour": "<tour_id>" } ],
  "changements": [ { "le": "2026-11-15", "champ": "commune", "type": "modif", "avant": "Lyon", "apres": "Paris", "conversation": "<hachage>" } ]
}
```

- `origine` par champ simple **et par élément de liste** : une liste se remplit de plusieurs conversations, et M-S3 doit pouvoir
  retirer les seuls éléments d'une conversation devenue sensible (relecture, point 3).
- `conversation` : `hacher(conv.id)`, déjà utilisé par `conversations.ts:333`. Il ne sort jamais du site : le site le retire avant
  d'envoyer, le moteur ne lit que `valeur` et `maj_le` (CONTRAT 4.1).
- **Qui gagne** : la dernière parole de l'élève, qu'il l'écrive dans Mon compte ou la dise à Claire (décision 10, et CONTRAT
  section 5 : un champ `eleve` n'est remplacé que si Claire a entendu autre chose après la correction). Ce que Claire a seulement
  recopié de la reprise ne vaut pas parole : voir relecture, point 2.2 (la correction datée après la reprise l'emporte).

## 2. Stockage chiffré et migration

Une ligne par compte et par usage, un bloc chiffré chacune. La mémoire et Ma liste sont séparées : l'élève touche souvent à sa liste,
le moteur écrit dans la mémoire, et effacer l'une ne doit pas toucher l'autre (QS-5).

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
  donnees_chiffrees text NOT NULL,          -- même forme que orientai_possibilites_v1, plus `origine` et `conversation` par élément
  version integer NOT NULL DEFAULT 0,
  modifie_le timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE reprises (                      -- le profil de la conversation en cours (CONTRAT 3.1, `reprise`)
  compte_id text NOT NULL REFERENCES comptes (id) ON DELETE CASCADE,
  id_hache text NOT NULL,                    -- hacher(conversation_id), comme conversations.id_hache
  donnees_chiffrees text NOT NULL,
  modifie_le timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (compte_id, id_hache)
);
CREATE TABLE conversations_sante (           -- santé vue dans une conversation, indépendante de la relecture (fait 0.2)
  cle text PRIMARY KEY,                      -- HMAC(CLAIRIERE_SUJET_SECRET, 'sante:' || conversation_hache)
  depuis timestamptz NOT NULL DEFAULT now()  -- purgée à 13 mois, comme conversations_sensibles (profil.ts:192)
);
ALTER TABLE profils ADD COLUMN memoire boolean NOT NULL DEFAULT true;  -- l'interrupteur (décision 5A)
ALTER TABLE profils ADD COLUMN classe_le timestamptz;                  -- date de la classe (relecture, point 2) ; remplie avec onboarding_fini_le
UPDATE profils SET classe_le = onboarding_fini_le WHERE classe IS NOT NULL;
ALTER TABLE tours ADD COLUMN memoire boolean NOT NULL DEFAULT false;   -- un tour n'écrit dans la mémoire qu'une fois
```

- `profils.modifie_le` ne peut pas dater la classe : il bouge aussi aux notifications et à la désinscription (`profil.ts:137`,
  `rappels.ts:56`). D'où `classe_le`, posée par `modifierProfil` quand la classe change.
- `DEFAULT true` allume la mémoire des comptes existants : décision 5A, mais la politique promet de prévenir avant un changement
  important (section 10) : QS-1.
- Chaque geste sur l'interrupteur écrit une ligne `consentements` (sujet `memoire`), comme les notifications (`profil.ts:120-123`).
- Concurrence : `UPDATE ... WHERE version = $v`, relecture et nouvel essai (3 au plus). Supposé suffisant.
- **Jouée avant le code, sur la phrase de Matteo**, avec `base-prod.mjs`
  (`_orientai-ref/retouches-ecrans-2026-11-10/break-ui/mineur-historique/prod/`) : relevé en lecture seule avant (dernière migration
  0013, colonnes de `profils` et `tours`), migration, relevé après. Le code marche sans elle tant que `CLAIRIERE_MEMOIRE` n'est pas
  `on`, comme `sans-migration-0013.test.ts` le fait pour les copies.
- Taille : Ma liste à 200 formations avec leur instantané (`possibilites.ts:23-40`) tient vers 120 Kio (supposé, 600 octets par
  formation). La mémoire, sous 10 Kio.

## 3. Ma liste sur le compte (décision 9)

**Ce qui change pour l'élève connecté** : sa liste le suit d'un appareil à l'autre et ne disparaît plus à la déconnexion. Sans
compte, rien ne change : la liste reste dans le navigateur (`orientai_possibilites_v1`), et Claire n'y a pas accès.

- **Lecture et écriture** : le navigateur garde sa copie locale (la frise s'affiche sans réseau, `possibilites.ts:5-7`) ; pour un
  compte, le serveur fait foi. Le navigateur envoie des gestes (`ajouter`, `retirer`, `remettre`) plutôt que la liste entière, pour
  qu'un ajout de Claire et un retrait de l'élève faits en même temps ne s'écrasent pas. Plafond 200 inchangé (`PLAFOND`, l.19).
- **Reprise de ce qui est dans le navigateur** : dans `arrivee` (`synchro.ts:200`), au même moment que l'import des conversations,
  donc seulement quand l'appareil ne porte encore la marque d'aucun compte (l.222). Union par identifiant, plafond 200, éléments
  repris en origine `eleve`.
- **Identifiants** : quatre préfixes, `psup:`, `psup_app:` (apprentissage, 11 521 fiches), `mm:`, `univ:`, motif
  `^(psup|psup_app|mm|univ):[A-Za-z0-9]{1,20}$` mesuré par Claudette 2 sur la base servie (33 677 fiches, CONTRAT v1.1, `mesures/`).
  Le site connaît déjà les quatre (`corps.ts:33-40`) et rien n'y dépend du préfixe pour afficher une formation : l'affichage vient de
  l'instantané. Un identifiant local hors motif reste dans la liste de l'élève et n'est jamais envoyé au moteur. Le test de la
  reprise couvre les quatre préfixes, `psup_app` compris.
- **Appareil partagé** : un appareil marqué pour un autre compte est déjà vidé avant tout import (`effacerLAppareil`, l.211-219).
  Le cas qui reste : un visiteur sans compte enregistre des formations, puis un élève se connecte sur le même navigateur. Les
  conversations seraient importées sans rien demander (politique, section 7). Pour la liste, je propose de **demander une fois** :
  « Cet appareil a 4 formations enregistrées sans compte. Les ajouter à votre liste ? » Raison : Claire va lire la liste comme les
  goûts de l'élève. QS-8.
- **Ce que Claire fait** (CONTRAT v1 annoncé) : elle lit les 30 identifiants les plus récents ; elle ajoute ou retire par un outil
  `ma_liste`, seulement des formations rendues par un outil dans la conversation, 3 par tour au plus. Ses gestes arrivent dans
  l'envoi signé (section 6), jamais par le navigateur. Elle ne retire pas une formation ajoutée par l'élève sans qu'il le lui dise
  (même règle que la mémoire, à vérifier dans le CONTRAT v1).
- **Ce que l'élève voit quand Claire ajoute** :
  - sous la réponse, une ligne discrète : « Claire a ajouté BUT informatique à votre liste. Retirer » (le retrait se fait d'un geste,
    avec le toast « Retiré » et « Annuler » déjà utilisé par la liste, `remettre`, `possibilites.ts`) ;
  - dans Mes possibilités, la carte de la formation porte une petite mention « Ajoutée par Claire », et le même bouton pour retirer
    que les autres cartes. **Structure de la page gardée** : une mention sur la carte, rien d'autre ;
  - sur la frise, rien ne change : la formation y est placée comme les autres.
- **Interrupteur éteint** : Claire ne lit plus la liste et n'y ajoute plus rien. La liste reste sur le compte (c'est la liste de
  l'élève, pas la mémoire de Claire).
- **Textes à changer** : la phrase de déconnexion (`phraseEffacementCompte`, « Vos possibilités sauvegardées ... seront effacées de
  cet appareil ») devient fausse pour un compte : la liste reste sur le compte.

## 4. Écran « Ce que Claire sait de vous » dans Mon compte (décisions 5A et 10)

**Structure gardée.** À droite, Mon compte a VOUS, PAIEMENT, NOTIFICATIONS, VOS DONNÉES (`CompteOrdi.gen.tsx` l.217 à 544, même ordre
au téléphone). Je n'ajoute qu'**un bloc de deux lignes**, au style des lignes existantes, entre VOUS et PAIEMENT :

```
CE QUE CLAIRE SAIT DE VOUS
  Claire se souvient de vous                         [interrupteur]
  9 choses retenues, 1 changement récent             Voir et corriger
```

« Voir et corriger » ouvre une **feuille**, au même endroit que les feuilles existantes (`co-feuille`, comme la rétractation,
`PageCompte.tsx:128-151`) :

```
Ce que Claire sait de vous                                        Fermer
Claire s'en sert pour vous répondre. Vous pouvez tout corriger.

CE QUI A CHANGÉ                                       (décision 10)
  15 nov. Ville : Lyon devient Paris                         Annuler
  15 nov. Projet : « médecine » retiré                        Annuler

VOTRE PROFIL                       (classe et voie : dans « Vous »)
  Terminale, voie générale
VILLE
  Paris                                            Modifier  Retirer
CE QUI VOUS INTÉRESSE
  informatique                                     Modifier  Retirer
  jeux vidéo                         (ajouté par vous)  Modifier  Retirer
  ...
                                                    + Ajouter
VOS DERNIÈRES CONVERSATIONS
  14 nov. A comparé BUT info et licence info...               Retirer

                                                 Tout oublier
```

- **Ce qui a changé** (décision 10) : les changements faits par Claire, du plus récent au plus ancien, avec « Annuler » qui remet
  l'ancienne valeur (l'élève a alors le dernier mot, origine `eleve`). Les ajouts simples n'y figurent pas (ils sont dans la liste) :
  seulement les modifications et les retraits, ce qui surprend. Combien de temps on garde l'ancienne valeur : QS-9.
- **Sous la réponse de Claire**, au moment où ça arrive : « Claire a mis à jour ce qu'elle sait de vous. Voir » (lien vers la
  feuille). Sans valeur dans la ligne : `done` ne porte que de quoi afficher qu'il y a eu un changement (CONTRAT v1 annoncé), la
  valeur écrite vient de l'envoi signé, lue par la feuille.
- **Modifier** : la ligne devient un champ, ou une liste déroulante pour les champs à liste fermée (spécialités, budget, alternance,
  voie du bac) ; enregistré à la sortie du champ, comme le prénom (`onBlur={v.b_prenom}`, l.233). Origine `eleve`.
- **Ajouter** : on choisit la rubrique (seulement celles qui acceptent un texte de l'élève), on écrit. Sous le champ : « N'écrivez pas
  ici d'informations sur votre santé. » (QS-6). Le moteur filtre aussi à l'entrée (CONTRAT 7, M-S5).
- **Retirer** : immédiat, toast « Retiré » et « Annuler » quelques secondes (supposé, même geste que la liste).
- **Tout oublier** : confirmation (« Claire oublie tout ce qu'elle sait de vous. Vos conversations et votre liste restent. »).
- **Interrupteur** : éteint, Claire ne reçoit plus rien, n'apprend plus rien, ne lit plus la liste. Ce que devient la fiche : QS-2.
- Mémoire vide : « Rien pour l'instant. Claire retient ce que vous lui dites en parlant. »
- Visiteur sans compte : rien n'apparaît.

**Construction.** Les deux lignes vont dans l'atelier (`docs/refonte-clairiere/atelier-comptes/Compte-2-ordi.dc.html` et `-tel`),
puis `scripts/refonte-clairiere/parcours-vers-jsx.mjs` régénère les deux écrans. Le générateur n'est pas neutre sur main (il réécrit
aussi `RdvOrdi`, `RdvTel`, `SceneOrdi`, mesuré le 11/11, BACKLOG « Le générateur des écrans écrase des éditions faites à la main ») :
régénérer, puis `git restore` de ces trois fichiers, pour que le diff ne touche que les deux écrans du compte. La feuille est un
composant écrit à la main, monté comme `FeuilleRetractation`. Vérification : `/verify-web` (règle 8) et break-ui sur la feuille
(valeur de 120 caractères sans espace, 10 intérêts, 10 vœux, zéro fait, 20 changements, très grand texte à 1024).

## 5. Envoi au moteur

- Le relais joint `memoire` au corps (`route.ts:247`) quand : compte, `CLAIRIERE_MEMOIRE=on`, classe du billet `gratuit`, `premium`
  ou `temoin` (CONTRAT 3.2). Mémoire allumée : `compte`, `profil`, `resumes`, `liste`, `reprise`. **Éteinte** : le CONTRAT v0 envoie
  encore `compte` et `reprise` ; je propose `reprise` seule (relecture 2.1, QS-2 bis).
- Le navigateur ne porte jamais la mémoire : serveur à serveur, comme le billet.
- Un bit `memoire` dans le billet signé, à côté de `relecture` (contrat des comptes 12.1) : le moteur n'envoie rien au site pour un
  tour dont le billet ne le permet pas. Première barrière seulement, le site revérifie (section 6).
- Le site coupe avant d'envoyer, jamais le moteur après : 6 000 caractères au plus ; ordre de coupe proposé en relecture (2.7).
- Une lecture et un déchiffrement par question, plus la reprise : supposé négligeable devant une réponse (21,4 s dans l'exemple du
  contrat des comptes, 4.1).
- Mise en prod : site qui accepte d'abord, moteur ensuite (comme le comptage, contrat 12.2). Suppose que le moteur ignore un champ
  inconnu du corps : à écrire au CONTRAT (relecture 2.9).

## 6. Réception : `POST /api/v1/moteur/memoire`

Sur le modèle exact de `recevoirCopie` (`copies.ts:66-118`), comme le propose aussi Claudette 2 pour sa v1 :

- Taille bornée, signature comme l'avis, **secret dédié** `CLAIRIERE_MEMOIRE_SECRET` (une fuite du secret des avis ou des copies ne
  permet pas d'écrire dans la mémoire d'un élève), forme stricte.
- Envoyée par le moteur après un avis rendu 200 du même tour. Corps (CONTRAT v1 annoncé) : `tour_id`, `profil` (la reprise),
  `changements` (`{champ, type: ajout|modif|retrait, valeur, avant}`, filtré santé), `liste` (`{ajouts, retraits}`). Le site range la
  mémoire **à partir de `changements` seul**, la reprise à partir de `profil`.
- Une transaction, ligne du tour `FOR UPDATE`, puis :
  1. le tour existe et a un compte et une conversation (un tour sensible est anonymisé à son avis, compte à NULL : il tombe ici,
     comme pour la copie) ;
  2. il n'a pas déjà écrit (`tours.memoire`) ;
  3. il est soldé ; son avis est un **v2** avec `sensible: false` et `sante_ecartee: false` lisibles (un v1 ne dit rien de la santé) ;
  4. `profils.memoire` vrai à la réception (l'élève a pu éteindre pendant la réponse) ;
  5. la conversation n'est ni dans `conversations_sensibles` ni dans `conversations_sante` ;
  6. chaque champ et chaque élément au schéma fermé, aux bornes ; **filet** : une adresse e-mail ou un téléphone lisibles, et le
     changement est refusé (comme CP-R7, CP-R8) ;
  7. un identifiant de formation ajouté à la liste existe dans la base des fiches (supposé : le moteur l'a vérifié ; le site ne le
     revérifie pas, il n'a pas la base) ; plafond 200 ;
  8. `remplacer` ou `retirer` un élément `eleve` : appliqué seulement si le moteur l'a entendu dans ce tour (c'est le cas d'un
     changement du journal), jamais depuis une reprise.
- Écriture : changements appliqués et ajoutés à la trace (`changements` du bloc), reprise rangée dans `reprises`, liste mise à jour,
  `tours.memoire = true`. Réponse 204 (écrit ou refusé, sans dire pourquoi), 400, 401, 413. Refus comptés par motif, sans contenu.
- Coût accepté avec Claudette 2 : un avis perdu, et les changements de ce tour sont perdus ; la reprise rattrape au tour suivant.

**Effacements qui suivent la détresse et la santé.** Dans le crochet de l'avis (`routes.ts:136-140`, fonction `apres`), sous un point
de sauvegarde comme `ecarterSansCasser` (`copies.ts:151`) pour ne jamais casser le solde :
- avis `sensible` : les éléments et champs d'origine cette conversation partent de la mémoire, son résumé, sa reprise, et les
  formations que Claire a ajoutées pendant elle (D4 : toute la conversation, vecteur M-S3) ;
- avis v2 `sante_ecartee` : marque `conversations_sante` posée ; rien de ce tour n'est rangé (l'envoi sera refusé), ce qui était
  rangé avant reste (il avait passé le filtre, CONTRAT 7) ;
- tour soldé en panne sans avis (10 minutes) : rien de ce tour n'est rangé (il n'y aura pas d'envoi accepté).

## 7. Résumés

- Demandés par le site (CONTRAT 6, usage `memoire` de `/v2/court`), à la première question d'une nouvelle conversation, **après** le
  départ du flux pour ne rien ajouter à l'attente, pour la conversation la plus récente sans résumé ou modifiée depuis ; rattrapage
  dans la tâche quotidienne. Un résumé par dernier tour (le moteur rend 409 au second appel pour le même `tour_id`).
- Le serveur déchiffre la conversation gardée pour en tirer les questions de l'élève (`lireConversations`, `conversations.ts:368`).
  Le commentaire « le serveur ne cherche ni ne lit dedans » (l.2) devient faux, et la politique doit dire ce nouvel usage
  (`LEGAL-SITE.md`).
- Coût : supposé 0,0004 USD par résumé (CONTRAT 6), au budget du moteur.

## 8. Droit d'accès, effacements, inactivité

| Geste | Mémoire | Ma liste | Où |
|---|---|---|---|
| Supprimer mon compte, inactivité 12 mois, refus sous 15 ans, abandon | partie (cascade) | partie | `effacerCompte`, `profil.ts:79` |
| Restauration d'une sauvegarde | idem, `rejouerEffacements` | idem | `profil.ts:172` |
| Supprimer une conversation | son résumé et sa reprise partent ; faits venus d'elle : QS-4 | ce que Claire y a ajouté reste | `supprimerConversation`, `conversations.ts:377` |
| Effacer l'historique | résumés et reprises partent ; faits : QS-4 | reste | `supprimerConversations`, l.387 |
| Éteindre la mémoire | QS-2 | reste | `modifierProfil` |
| Tout oublier | ligne `memoires` supprimée | reste | nouvelle route |
| Télécharger mes données | ajoutée à l'export (profil retenu, résumés, trace, interrupteur) | ajoutée | `exporterDonnees`, l.414, **et le bouton rebranché sur `v.telecharger`** |
| Console | ne voit jamais la mémoire ni la liste, ni leur taille | | politique, section 5 |

Tests avec un levier de sabotage par garantie (règle 9), chacun doit faire rougir son test : `memoire_en_clair`, `liste_en_clair`,
`memoire_sans_cascade`, `memoire_garde_sensible`, `memoire_avis_v1_accepte`, `memoire_eteinte_ecrite`, `memoire_secret_avis`,
`memoire_deux_fois`, `fait_eleve_ecrase_par_reprise`, `import_liste_appareil_marque`.

## 9. Lots, ordre, estimation

Variable d'allumage `CLAIRIERE_MEMOIRE` (`on` seul ouvre), même principe que `CLAIRIERE_RAPPELS` (`rappels.ts:4`).

| Lot | Contenu | Dépend de | Estimation (supposée) |
|---|---|---|---|
| 0 | Migration 0014 jouée en prod sur la phrase de Matteo, relevés avant et après | validation du plan | 1 h |
| 1 | `memoire.ts` (lire, écrire avec version, bornes, trace), routes de l'élève (voir, modifier, ajouter, retirer, annuler un changement, tout oublier, interrupteur), effacements (section 8), export **et bouton réparé**, tests et leviers | 0 | 1 jour |
| 2 | Ma liste sur le compte : routes de gestes, reprise du navigateur avec la question (QS-8), contexte `possibilites-context.tsx` branché, mention « Ajoutée par Claire », phrase de déconnexion | 0 | 1 jour |
| 3 | Réception `POST /api/v1/moteur/memoire`, marque santé, effacements dans le crochet de l'avis, vecteurs | CONTRAT v1 validé | 1 jour |
| 4 | Envoi au moteur : bit du billet, champ `memoire` composé, coupe à 6 000 ; résumés (section 7) | CONTRAT v1 validé | 1 jour |
| 5 | Écran : deux lignes dans l'atelier, régénération sans toucher aux autres écrans, feuille avec la trace, ligne sous la réponse, break-ui, `/verify-web` | 1 | 1,5 jour |
| 6 | Relances (choix de `RELANCES.md`) | 1, 4 | 0,5 jour |
| 7 | Textes : politique, conditions, avis aux comptes existants (QS-1) ; publiés avant d'allumer | avis de l'avocat | 0,5 jour |
| 8 | Mise en prod : site (variable absente), puis `CLAIRIERE_MEMOIRE=on`, puis le moteur ; scénario de Matteo et 20 questions avec et sans mémoire (décision 8B, Jarvis et Claudette 2) | tout | 0,5 jour côté site |

Total site : **environ 7 à 8 jours de travail**, supposé (référence : la relecture du 12/11, 8 PR en une journée et demie, sans écran
neuf ni liste à migrer). Tient avant le 17/12 si le CONTRAT v1 est validé avant le 25/11 (supposé). Les lots 1 et 2 peuvent partir
dès la migration jouée, sans attendre le contrat.

Une PR par lot, branche depuis main, commit étroit (règle 14), la migration jamais dans la même PR que le code qui la lit sans garde.
