# La réponse ne se perd plus : conception (phase 2, ordre 2026-11-16-1105)

16/11/2026, Claudette 1. **Choix de Matteo le 16/11 (15539) : 1 A, 2 A, 3 A. Lots M, S1, S2, S3 faits le 16/11 : PR brouillons OrientIA #338 et OrientAI_Platform #188, rien en prod. Allumage : `PROCEDURE-allumage.md` ; test iPhone : `PAQUET-IPHONE.md`.**

| Document | Contenu |
|---|---|
| `PHASE1-MESURE.md` | la mesure : ce qui se perd, et où |
| `CONTRACT.md` | la convention exacte entre le site et le moteur (copie à l'octet d'OrientIA `docs/reprise/`) |
| `CONTRACT-vecteurs.json` | les vecteurs, produits par `gen_vecteurs_reprise.py` |

## 1. Ce que veut Matteo, et ce qui l'empêche aujourd'hui

« Ultra fluide », et l'élève « à l'aise à l'idée de poser des questions à Claire tout en naviguant sur la plateforme ou autre » (15518).

Aujourd'hui, toute sortie de la page pendant les 40 à 110 s d'un tour perd la réponse, même un simple passage sur Échéances.
Pourtant, le moteur va au bout et la paie (PHASE1, constats 1 à 3). Au retour, l'élève lit « Connexion perdue », ce qui est faux,
et Réessayer repaie un tour entier.

## 2. Le choix d'architecture

**Le tour vit dans le moteur, le flux n'en est qu'une fenêtre qu'on peut rouvrir** (CONTRACT, section 1). Deux pièces, qui se complètent :

1. **Sur le site, le tour vit au-dessus des pages.** Naviguer dans Clairière ne coupe plus le flux. C'est le cas le plus
   fréquent (supposé : la mesure de fréquence en prod manque, voir PHASE1, section 4), et il se règle sans le moteur.
2. **Dans le moteur, les trames sont gardées et peuvent être rejouées** (reprise). Cela couvre ce que le site seul ne peut pas
   couvrir : rechargement, onglet fermé, réseau coupé, iPhone en arrière-plan, second onglet.

Alternatives écartées :

| Alternative | Pourquoi écartée |
|---|---|
| Le relais Vercel continue de lire le flux après le départ de l'élève et range la réponse en base | une donnée nouvelle sur disque, y compris pour un visiteur, et la détresse doit rester hors stockage (contrat comptes) ; dépendance à la durée de vie d'une fonction Vercel après la coupure, non mesurée |
| Le site seul (pièce 1 sans la pièce 2) | ne couvre ni le rechargement, ni la fermeture, ni l'iPhone, ni le réseau (PHASE1 : 5 cas sur 7) |
| Annuler le tour côté moteur quand l'élève part | économise le coût, mais la réponse reste perdue : l'inverse de la demande |

La pièce 2 n'ajoute aucune donnée. Le moteur a déjà la réponse dans son **état de travail** de la conversation (profil déduit,
derniers messages, chiffres et fiches lus), en mémoire vive, 2 h après le dernier message. La reprise vit au même endroit, 2 h au
plus après la fin du tour. Cet état de travail n'est pas la conversation de l'élève : la conversation reste dans « Vos questions »
et, avec un compte, sur nos serveurs, jusqu'à ce qu'il l'efface. Le lendemain, Claire reprend le fil par les 6 derniers messages
que le site lui renvoie, et, avec un compte, par le profil gardé de la conversation (détail sourcé : message à Jarvis du 16/11, 15539).

**Réserve : un redémarrage du moteur perd les réponses en attente** (relevée par Jarvis le 16/11). Une mise en prod ou une panne
pendant les 2 h efface la mémoire vive, comme elle efface déjà l'état de travail du moteur. C'est rare : une mise en prod du
moteur se fait sur go, quelques fois par semaine au plus (supposé d'après les procédures de prod d'octobre et novembre, non compté). Ce que voit l'élève dans ce cas :
- jamais « Connexion perdue » ;
- la ligne « Cette réponse n'a pas pu être retrouvée. Cette question ne compte pas. », et « Reposer la question » ;
- la question lui est rendue. Le relais, à la reprise introuvable, solde en panne un tour encore en cours, ou rend la question d'un tour fini dont la réponse ne lui a jamais été envoyée (CONTRACT, section 6.1, vecteurs I1 à I7). Ainsi, une question ne reste jamais comptée sans que sa réponse ait pu être retrouvée.

Ce que la réserve coûte : une migration de deux colonnes dans `tours` (`texte_envoye`, `rendue_introuvable_le`), au lot S2.

## 3. Ce que voit l'élève

| Situation | Aujourd'hui | Après |
|---|---|---|
| Il va sur Échéances pendant que Claire répond | réponse perdue, « Connexion perdue » au retour | le symbole de Claire respire à côté de la conversation dans « Vos questions » ; à l'arrivée, un point « Nouvelle réponse » ; la réponse est à sa place quand il revient |
| Il recharge, ferme l'onglet, ou revient plus tard (dans les 2 h) | perdue | la réponse est là à l'ouverture, ou arrive en direct si Claire n'a pas fini |
| iPhone : autre appli, écran verrouillé | non mesuré (proxy : perdue) | au retour dans Safari, la réponse arrive seule, quelle que soit l'issue (page gelée, connexion fermée, onglet rechargé) |
| Le réseau tombe | « Connexion perdue », rien ne repart | « Connexion perdue. La réponse s'affichera au retour du réseau. », puis la réponse sans geste |
| Deux onglets ouverts | le second montre « Connexion perdue » pendant que le premier reçoit | les deux montrent l'attente, puis la réponse |
| Il appuie sur Arrêter | arrêtée, non comptée sans texte | inchangé |
| La réponse n'est plus retrouvable (au-delà de 2 h, moteur redémarré) | « Connexion perdue » | « Cette réponse n'a pas pu être retrouvée. Cette question ne compte pas. » et « Reposer la question » ; la question est rendue (CONTRACT, 6.1) |

Textes : ton d'entreprise, au vous. Ils sont à valider par Matteo avec la conception.

## 4. Lots (après le go seulement)

| Lot | Dépôt | Contenu | Rouge avant, vert après |
|---|---|---|---|
| M | OrientIA | producteur et lecteurs, garde, routes de reprise et d'arrêt, règle `usage` sur les trois routes, avis selon l'interrupteur, `ORIENTIA_REPRISE` fermé par défaut | vecteurs R1 à R9, A1 à A3, E1 à E5, L1 à L4, V1 à V7 ; leviers de sabotage : lecteur qui coupe le producteur, `usage` ignoré, reprise sans contrôle de sujet |
| S1 | site | le tour au-dessus des pages : fournisseur dans la coquille, page de conversation en vue ; arrêt explicite | sonde de phase 1 rejouée : le cas « autre page de Clairière » passe au vert sans le moteur neuf |
| S2 | site | relais de reprise et d'arrêt, `tour_cle` rangée, reprise automatique et ses déclencheurs, verrou entre onglets, lignes de panne neuves, `CLAIRIERE_REPRISE` | sonde de phase 1 contre le moteur du lot M : les 7 cas de départ rendent la réponse au retour |
| S3 | site | signe dans « Vos questions » et sur le menu du téléphone, texte des conditions si A | captures et régression visuelle, axe sur les nouveaux états |

Vérification (verify-kit v2) :
- la sonde de phase 1 devient le témoin de bout en bout, avec la matrice entière et le témoin positif ;
- gate statique, harnais, baselines des écrans touchés (conversation, barre latérale, menu du téléphone), oracle vision sur les états nouveaux, 0 erreur console ;
- suites complètes des deux dépôts, sous le verrou commun.

Estimation (supposée) : M 1 jour, S1 1 jour, S2 1 jour, S3 une demi-journée, vérification une demi-journée.

## 5. Paquet de test iPhone (ébauche, finalisé après les lots)

Sur une préversion avec les interrupteurs allumés, ou en prod après le go. Une question longue, par exemple « Quelles licences
d'informatique près de Lille avec de l'alternance ? ». Pour chaque geste, on fait le geste 10 s après l'envoi, on revient au bout
d'environ 2 min, et la réponse doit être là, à sa place, sans rien toucher :
1. aller sur Échéances, puis revenir par « Vos questions » ;
2. passer à une autre appli (Messages), puis revenir dans Safari ;
3. verrouiller l'écran, puis déverrouiller ;
4. fermer l'onglet Safari, puis rouvrir clairiere.eu et la conversation ;
5. passer en mode avion 30 s, puis le couper.

En plus : noter pour chaque geste si la réponse arrive d'un coup ou si Claire termine en direct. Cette note mesure l'issue réelle de Safari (PHASE1, non mesuré).
