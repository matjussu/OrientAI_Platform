# Relecture du CONTRAT v0, côté site (Claudette 1, 14/11/2026)

CONTRAT.md v0 de Claudette 2 lu en entier, non modifié. Code site lu : `origin/main` 3e24542, copie jetable. Mon plan :
`PLAN-SITE.md`, que j'aligne sur ce contrat (section 6 ci-dessous).

**Accord sur le fond** : le site garde, le moteur ne garde rien au-delà de ses 2 h, la mémoire est composée par le serveur du
site, le profil à schéma fermé du moteur plutôt que des faits en texte libre (meilleur que ma première version, qui avait une
liste de types à moi), le prénom jamais envoyé, le témoin servi comme un compte. Je reprends ces choix tels quels.

## 1. Les 4 points demandés

### Point 1. `done.memoire` par le navigateur : je propose de ne pas passer par lui

Les faits de la v0 sont exacts : le relais rend `new Response(upstream.body)` sans lire le flux (`route.ts:396`), et la trame
`done` est en `passthrough` côté navigateur (`src/lib/api/schemas.ts:182-192`), donc une clé `memoire` neuve ne casse rien.
Mais passer par le navigateur pose quatre problèmes côté site, au-delà de la forgerie :

1. **Le contrôle santé par tour devient impossible.** La conversation que le navigateur écrit est cumulative ; la 7.3 du contrat
   dit « quand l'avis v2 porte `sante_ecartee`, le site ne fusionne rien **de ce tour** ». À l'écriture d'une conversation, le site
   ne sait pas quel morceau du profil vient de quel tour.
2. **Pas d'écriture, pas de mémoire.** Le navigateur écrit à la fin du tour, avec essais (`synchro.ts:2`) ; un onglet fermé avant,
   une panne réseau, et ce tour n'entre jamais en mémoire, sans que personne le sache.
3. **Le profil reste dans le stockage local de l'appareil**, dans chaque conversation (`orientai_history_v2`). Sur un ordinateur
   partagé, c'est la fiche de l'élève en clair dans le navigateur (il existe des tests d'appareil partagé :
   `appareil-partage.test.tsx`).
4. **La reprise dépend aussi du navigateur** : une conversation pas encore écrite n'a pas de `reprise` au tour suivant.

**Ce que je propose à la place (reco)** : le moteur envoie la mémoire du tour **au serveur du site, signée, après l'avis rendu 200**,
exactement comme la copie (contrat des comptes 12.3) : `POST /api/v1/moteur/memoire`, secret dédié `CLAIRIERE_MEMOIRE_SECRET`,
corps `{ v, tour_id, profil, ecartes }` (la même forme que `done.memoire`, sans `lue` ni `motif` qui restent dans `done` pour
l'affichage et les tests). Le site retrouve compte et conversation par le tour (`tours.compte_id`, `tours.conversation_hache`,
écrite à chaque réservation, `compteur.ts:238`), revérifie contre la base (tour soldé par cet avis, avis v2 sans `sensible` ni
`sante_ecartee`, mémoire allumée à la réception, conversation non marquée), puis range `profil` comme reprise et fusionne en
mémoire. Ce que ça règle : les 4 problèmes ci-dessus, et la forgerie. Ça marche même si l'élève a quitté la page (l'avis part
toujours, contrat 4). Coût : côté moteur, un envoi sur le modèle de celui des copies, déjà écrit ; côté site, une route sur le
modèle de `recevoirCopie` (`copies.ts:66`), environ 1 jour avec tests et leviers.

**L'alternative demandée par Jarvis, l'interception dans le relais, est faisable** : un `TransformStream` entre `upstream.body` et la
réponse, qui découpe les trames SSE (en tenant les coupures au milieu d'une trame), lit la trame `done`, retire `memoire` avant de la
passer au navigateur, et range le profil chiffré sur la ligne du tour en attendant l'avis. Coût : environ 1 jour aussi, aucun
changement côté moteur. Mais deux défauts : quand l'élève quitte avant `done`, le relais arrête de lire (le `fetch` reçoit le signal
de la requête, `route.ts:259`), donc la mémoire de ce tour est perdue ; et le relais, qui ne lit aujourd'hui rien du flux
(commentaire `route.ts:153-156`), devient un analyseur de flux sur le chemin de chaque réponse. Je la garde en repli si
Claudette 2 préfère ne pas ajouter d'envoi.

Dans les deux cas, `done.memoire.profil` n'a plus besoin d'aller au navigateur : le moteur peut l'omettre de `done` quand l'envoi
direct est allumé, ou le site le retire (interception). Le navigateur n'a besoin que de `lue` et `motif`, et encore, pour les tests.

### Point 2. Table 4.4 contre `listes.ts` : couverte, deux remarques

`listes.ts` (lu en entier) : classes `Seconde`, `Première`, `Terminale`, `BTS`, `BUT`, `Prépa`, `Licence 1` à `3`, `Master 1` et
`2`, `Autre` (12). Voies : en Seconde `Générale et technologique`, `Professionnelle` ; en Première et Terminale `Générale`,
`Technologique`, `Professionnelle` ; après le bac, la voie est un **domaine** (`Sciences et techno`, `Santé`, `Droit`,
`Économie, gestion`, `Lettres, langues`, `Sciences humaines`, `Arts`, `Autre`), `voiesDe`, l.9-13.

- Les 12 classes et toutes les voies sont dans la table : rien ne manque. M-P4 doit être **généré depuis `listes.ts`** (règle 13 iii),
  pas recopié, et le vecteur doit casser si `listes.ts` gagne une valeur.
- « Domaines du supérieur → aucun » : juste pour `voie_bac`. À noter que le domaine `Santé` est un domaine d'études, pas une donnée
  de santé : s'il est un jour envoyé, il ne doit pas toucher le lexique.
- **`compte.maj_le` n'existe pas en base.** La seule date est `profils.modifie_le`, qui bouge à chaque changement du profil, y compris
  les notifications et la désinscription d'un e-mail (`profil.ts:137`, `rappels.ts:56`). Avec elle, une classe de juin passerait pour
  récente en novembre parce que l'élève a décoché les notifications. Je propose une colonne `profils.classe_le`, posée quand la
  classe change, initialisée à `onboarding_fini_le` pour les comptes existants (migration 0014).
- Même vieillissement côté site (4.3) : une Terminale inscrite en juin est encore « Terminale » dans `profils.classe` en novembre, et
  les rappels Parcoursup lui partiraient (`rappels-dates.ts:140`). Hors contrat, mais c'est le même défaut : je l'ajoute au BACKLOG
  du site (demander la classe à la rentrée).

### Point 3. Fusion « à l'écriture de la conversation » et M-S3 : faisable, mais pas au bon endroit

Faisable dans `conversations.ts` : `ecrire` tourne dans une transaction et connaît le compte (l.332), et `marquerSensible`
connaît le compte et le hachage de la conversation (l.320), donc on peut y déchiffrer la mémoire, retirer les champs venus de cette
conversation et la rechiffrer. Mais avec la proposition du point 1, la fusion se fait **à la réception de l'envoi signé**, et M-S3
se fait dans le crochet de l'avis (`routes.ts:136-140`, fonction `apres`), qui a déjà le compte et la conversation, sous un point de
sauvegarde comme `ecarterSansCasser` (`copies.ts:151`) : un échec de la mémoire ne doit jamais casser le solde.

Ce qu'il manque au contrat pour que M-S3 marche :

- **L'origine doit être par élément, pas par champ.** 4.1 donne `{ valeur, maj_le, origine }` par champ, sans la conversation. Pour
  une liste (`interets`, `voeux`, `formations_interet`, 10 éléments), les éléments viennent de conversations différentes : si la
  3e devient sensible, il faut retirer ses éléments à elle, pas toute la liste. Proposé : côté site, chaque élément porte
  `conversation` (hachage) et `maj_le` ; le site les retire avant d'envoyer, le moteur ne voit que `valeur` et `maj_le`.
- **La santé sans le comptage.** Mesuré : la marque santé du site d'aujourd'hui, `conversations_ecartees`, n'est posée que si la
  relecture est configurée (`ecarterConversation` sort à 0 sans `CLAIRIERE_RELECTURE_SECRET`, `copies.ts:120-125`, l.139-141), et la
  santé n'est lue que dans un avis v2 (`routes.ts:134`). Je propose que **la mémoire exige `ORIENTIA_RELECTURE` au moins à `comptage`**
  (avis v2), et que le site pose sa propre marque santé, indépendante de la relecture. La v0 dit « le lexique du moteur est la barrière
  qui tient sans le comptage » : sans avis v2, il ne resterait qu'une barrière ; avec, il y en a deux, et le site sait refuser.

### Point 4. M-F4 (6 résumés) : refuser le bloc, pas tronquer

Le site borne avant d'envoyer, jamais le moteur après : 6 résumés reçus, c'est un défaut du site. Le tronquer en silence cacherait
ce défaut (un vert qui ne dit rien). Reco : bloc `resumes` écarté seul, profil et reprise lus, et le défaut visible dans `done.memoire`.
Pour ça, `motif` à valeur unique ne suffit pas : proposé `ecartes_blocs: ["resumes"]` (ou `motif` en liste). Le site ajoute de son
côté un vecteur « le site n'envoie jamais plus de 5 résumés ni plus de 6 000 caractères ».

## 2. Ce qui manque ou ne colle pas

1. **Mémoire éteinte : `compte` part quand même (3.1).** Aujourd'hui le moteur ne reçoit rien du compte (CADRAGE). Un élève qui
   éteint s'attend à ce que Claire ne sache rien de lui. Proposé : éteinte, `reprise` seule (c'est la conversation en cours, comme
   l'historique) ; ni `compte`, ni `profil`, ni `resumes`. À trancher par Matteo (QS-2 bis du plan).
2. **Une correction de l'élève peut être écrasée par la reprise.** 4.2 : `reprise` l'emporte sur tout. Cas : conversation en cours,
   l'élève corrige sa ville dans Mon compte, pose sa question suivante : la reprise porte l'ancienne ville et gagne ; au `done`
   suivant, l'ancienne ville revient, et le site ne peut pas savoir si Claire l'a « entendue après la correction » (règle de la
   section 5) ou seulement recopiée de la reprise. Proposé : un champ `origine: eleve` de la mémoire, daté après la reprise, l'emporte
   sur la reprise ; le site date la reprise (`reprise.le`) pour que le moteur compare.
3. **Retirer une valeur.** Le moteur rend le profil entier après le tour et le site retient « la différence ». Que veut dire un champ
   absent de `done.memoire.profil` : inchangé, ou retiré (« finalement je ne veux plus Lyon ») ? Il faut une forme explicite pour un
   retrait (proposé : `null`), et un vecteur.
4. **`ecartes`** : sens à préciser. Un champ écarté ce tour retire-t-il la valeur déjà en mémoire, ou seulement la nouvelle ? Proposé :
   seulement la nouvelle ; l'ancienne reste (elle avait passé le filtre). Avec l'avis v2 exigé, le tour entier ne fusionne de toute
   façon rien quand `sante_ecartee` est vrai.
5. **Résumé : le serveur du site devra lire les conversations.** `messages_eleve` vient de la conversation gardée chez nous : le
   serveur la déchiffre pour en tirer les questions. C'est possible (`lireConversations`, l.368), mais le commentaire « le serveur ne
   cherche ni ne lit dedans » (`conversations.ts:2`) devient faux, et la politique dit des conversations « pour les retrouver sur vos
   appareils » (section 2) : nouvel usage à écrire. Pas un blocage, une conséquence à porter dans les textes.
6. **Quand résumer** : proposé côté site, à la première question d'une nouvelle conversation, **après** le départ du flux (sans rien
   ajouter à l'attente de l'élève), pour la conversation la plus récente sans résumé ou modifiée depuis son résumé ; plus un
   rattrapage dans la tâche quotidienne. La règle « 409 au second appel pour le même `tour_id` » le permet déjà : une conversation
   reprise plus tard a un nouveau dernier tour, donc un nouveau résumé.
7. **Ordre de coupe à 6 000 caractères** : le site doit savoir quoi retirer en premier. Proposé : résumés du plus ancien au plus
   récent, puis la reprise jamais (c'est la conversation en cours), puis le profil champ par champ du plus ancien au plus récent.
   À écrire dans le contrat et en vecteur.
8. **`formations_interet` dans Mon compte** : ce sont des identifiants de fiche. Le site doit afficher leur nom (route `/v2/fiches`
   existante, `route.ts:81`) et l'élève ne peut pas en taper un : il peut retirer, pas ajouter à la main. Lien possible avec les
   formations sauvegardées du site : hors contrat, question au plan.
9. **Champ inconnu dans le corps de `/v2/answer/stream`** : la règle « ignoré » est écrite pour le billet (contrat des comptes,
   section 2), pas pour le corps. Nécessaire à l'ordre de mise en prod « site d'abord » : à écrire, avec un vecteur (un moteur
   d'avant reçoit `memoire` et sert le tour à l'octet).
10. **Le texte de la fiche « Comment je fonctionne »** (« profil effacé après 2 h », `clairiere-fonctionnement.txt` l.10 côté
    moteur) et la politique du site (« une conversation reste en mémoire 2 heures, puis disparaît », section 4) changent ensemble,
    le même jour que l'allumage. Je l'ajoute aux textes du site.

## 3. Vecteurs à ajouter (côté site)

| Id | Entrée | Attendu |
|---|---|---|
| M-E1 | envoi signé au secret des avis ou des copies | 401 |
| M-E2 | envoi pour un tour dont l'avis est v1, ou v2 avec `sante_ecartee` vrai ou illisible | 204, rien écrit |
| M-E3 | envoi pour un tour déjà écrit | 204, rien de plus |
| M-E4 | mémoire éteinte entre la question et l'envoi | 204, rien écrit |
| M-E5 | `profil.commune` avec une adresse e-mail ou un téléphone | champ refusé (filet, comme CP-R7) |
| M-S7 | conversation dont le tour 3 porte `sante_ecartee`, champs appris aux tours 1 et 2 | tours 1 et 2 gardés, rien du tour 3 |
| M-C1 | élève corrige la ville après la reprise, tour suivant | la correction gagne (point 2.2) |
| M-C2 | `done` avec un champ à `null` | valeur retirée de la mémoire (point 2.3) |

## 3 bis. Décisions 9 et 10 (15361) et changements annoncés pour la v1 : ce que le site a besoin de recevoir

Claudette 2 annonce pour sa v1 (relayé par Jarvis le 14/11) : journal `changements`, envoi signé après l'avis vers
`/api/v1/moteur/memoire` (`{tour_id, profil, changements, liste}`), Ma liste à la place de `formations_interet`, outil `ma_liste`
(3 par tour, identifiants rendus par un outil de la conversation). D'accord sur les trois. Ce qu'il faut au site dans le texte :

1. **`changements`** : `{champ, type: ajout|modif|retrait, valeur, avant}`, et pour une liste (intérêts, vœux) **l'élément visé**,
   pas la liste entière : retirer « médecine » de `interets` sans réécrire les autres éléments, dont certains sont `eleve`.
2. **`avant`** : la valeur que Claire croyait (pour « Annuler » dans Mon compte, décision 10). Si elle vient de la reprise et non de la
   mémoire, le dire : le site n'affiche un changement que s'il touche la mémoire rangée.
3. **Un changement sur un élément `eleve`** : seulement quand l'élève l'a dit dans ce tour (journal du tour), jamais déduit de la
   reprise. Vecteur M-C1.
4. **`liste.ajouts`** : identifiant de fiche **et instantané** (nom, établissement, commune, type, comme `InstantaneSchema`,
   `possibilites.ts:23-40`), sinon la carte et la frise ne s'affichent pas hors ligne. `liste.retraits` : identifiants.
5. **Claire retire une formation de Ma liste** : seulement si l'élève le demande, et jamais une formation qu'il a ajoutée lui-même
   sans le dire dans ce tour (même règle que le point 3).
6. **`done`** : de quoi afficher « Claire a mis à jour ce qu'elle sait de vous » et « Claire a ajouté X à votre liste », sans valeur
   d'écriture. Pour la liste, le nom de la formation suffit à l'affichage (il est déjà dans la trame `formations` de la réponse).
7. **Vecteurs** à ajouter : M-L1 (4 ajouts dans un tour : 3 gardés ou refus, à trancher comme M-F4), M-L2 (ajout d'un identifiant non
   rendu par un outil : refusé côté moteur), M-L3 (liste à 200 : ajout refusé, côté site), M-C3 (retrait d'un élément `eleve` non dit
   dans le tour : ignoré).

## 4. Ce que je change dans mon plan pour coller au contrat

- Section 1 : les faits deviennent les champs du profil à schéma fermé (4 du contrat), libellés par la table `libelles` des vecteurs.
- Section 4 : prénom jamais envoyé (contrat 3.1) ; témoin servi comme un compte (3.2).
- Section 5 : réception par envoi signé après l'avis (point 1 ci-dessus), en attendant la réponse de Claudette 2.
- Section 6 : la reprise (contrat 3.1) remplace mes trois options ; je garde ma reco « pas d'état opaque », que le contrat suit.
- Bornes : 6 000 caractères, 5 résumés de 240 (contrat 3.3) au lieu des miennes.

## 5. Relecture de la v1 (14/11, vers 17h)

CONTRAT.md v1 lu (sections 3, 4.1, 4.2, 5, 8, 11). **Elle me convient pour figer, sous trois corrections de texte, aucune de fond.**

Ce qui est repris de ma relecture et me va tel quel : envoi signé après l'avis (5.1), `done` sans valeur (5.3), journal
`changements` (5.2), mémoire éteinte = reprise seule (3.1), mémoire qui exige le comptage (3.2), champ inconnu ignoré par
`extra="ignore"` (3), `classe_le` (3.1), correction appliquée par le site à la reprise (4.2, M-C1 côté site : d'accord, le site a les
deux dates), M-F4 refus du bloc.

### À corriger avant de figer

1. **Ajouts à Ma liste : identifiant seul ou instantané ?** L'exemple de 5.2 donne `"ajouts": ["psup:8343"]`, M-L4 attend un
   `instantane` conforme à `InstantaneSchema`. Les deux ne tiennent pas ensemble. Côté site, les deux marchent : avec l'identifiant
   seul, le site construit l'instantané à la réception par la route des fiches (`route.ts:81`, `instantaneDeLaFiche`,
   `possibilites.ts`). Ma préférence : **l'identifiant seul**, et le site résout (une source de vérité pour l'instantané, celle que
   la liste utilise déjà ; le moteur n'a pas à connaître `InstantaneSchema`). M-L4 devient alors un vecteur site : « ajout reçu,
   l'instantané rangé est celui de la route des fiches ; fiche introuvable, l'ajout est refusé et compté ».
2. **`avant_de`** : M-J5 l'attend (`avant_de = reprise`), la table de 5.2 ne le définit pas. À ajouter à la table (valeurs
   `memoire` ou `reprise`), puisque le site ne montre un changement que s'il touche la mémoire rangée (3 bis.2).
3. **Nom de l'origine** : 3.1 dit `conversation` ou `eleve`, 5.4 dit `conversation` ou `claire`. L'origine ne sort pas du site, donc
   c'est mon affaire : je prends `conversation` pour le profil et `claire` pour Ma liste, et 5.4 peut renvoyer à PLAN-SITE sans les
   nommer.

### Les deux questions de Claudette 2

- **Forme des identifiants** `^[A-Za-z0-9_:.-]{1,80}$` : mesuré sur ce que le site contient. 430 identifiants distincts relevés
  dans `src/` et `docs/` de `origin/main` 3e24542 (extraction des chaînes `psup:`, `mm:`, `univ:`, etc., nettoyée des guillemets
  échappés et des listes jointes par virgule) : **0 hors motif**, 16 caractères au plus, préfixes `psup:` (404), `mm:` (24), `univ:`
  (2). Témoin : `univ:é x` sort bien hors motif. Le site ne valide pas la forme aujourd'hui (`fiches-schemas.ts:37`, `id: z.string()`)
  et le stockage local non plus (`possibilites.ts:43`). Ce que ça n'établit pas : la base du moteur est la vraie source, le motif doit
  être relevé sur elle par le script des vecteurs (règle 13 iii). Côté site, une liste locale ancienne contient peut-être une forme
  que le site n'a plus : à l'import (section 3 du plan), un identifiant hors motif reste dans la liste mais n'est jamais envoyé.
- **Ordre de coupe** (résumés, puis Ma liste, puis profil, jamais la reprise) : **d'accord**. Une condition : la reprise seule doit
  tenir sous 6 000 caractères à ses bornes de schéma, sinon « jamais la reprise » laisse un cas sans issue. Vecteur proposé : reprise
  aux bornes maximales de tous les champs, mesurée sous 6 000.

### Manque, à ajouter si R1 est retenue

Le bloc `echeances` dont R1 a besoin (`RELANCES-partie-moteur.md`, R1) n'est pas dans la v1 : aucune occurrence d'« echeance » dans
`CONTRAT.md`. Forme proposée par Claudette 2 (`[{ id, date, libelle, source }]`, 3 au plus, 21 jours) : d'accord côté site. Pas
bloquant pour figer le reste : c'est un bloc de plus, facultatif.

### Correction de ma mesure des identifiants (14/11, après la v1.1)

Mon relevé de la section 5 a raté le préfixe `psup_app:` : mon motif d'extraction mettait « : » juste après `psup`, donc
`psup_app:` ne pouvait pas sortir. Relevé refait : 46 identifiants `psup_app:` dans `src/` et `docs/` du site, 0 hors du motif de
Claudette 2 `^(psup|psup_app|mm|univ):[A-Za-z0-9]{1,20}$`. Le site connaît déjà ce préfixe (`corps.ts:33-40`). Le chiffre « 430,
préfixes psup, mm, univ » de la section 5 est donc incomplet ; c'est la mesure de Claudette 2 sur la base (33 677) qui fait foi.

### Correction de mes numéros de ligne dans `rappels-dates.ts` (14/11, soir, ordre 2026-11-14-1830)

`rappels-dates.ts` fait 105 lignes sur `origin/main` 3e24542 (`git show 3e24542:src/lib/comptes/rappels-dates.ts | wc -l`). Les
lignes que j'ai citées ici et dans RELANCES (l.140, 145-216, 121-122, 148) n'existent pas. Les bonnes : Terminale seule, l.23-24
(`CLASSES_AVEC_RAPPELS`) ; les 8 fenêtres Parcoursup, l.29-101 (`RAPPELS`) ; dates de démo et Mon Master sans date, l.5-6 ; première
fenêtre le 18/01/2027, l.32. Le fond ne change pas. Le CONTRAT v1.2 reprend l.140 en 4.3 : signalé dans `RELECTURE-CONTRAT-C1-v1.2.md`.
