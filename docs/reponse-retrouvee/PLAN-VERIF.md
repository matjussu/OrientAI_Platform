# La réponse ne se perd plus : plan de vérification des lots (préparé à sec)

16/11/2026, Claudette 1, ordre 2026-11-16-1105. Préparé pendant le STOP, sur accord de Jarvis : **rien n'est codé**. Ce plan dit,
pour chaque lot, ce qui doit être rouge avant et vert après, par quel levier on prouve qu'un contrôle sait échouer, et quelles
captures sont attendues. Il suit les choix recommandés (CONTRACT, section 9). Si Matteo tranche autrement, il sera repris.

## 1. Lot M (moteur, OrientIA)

Fichiers prévus : `src/api/v2.py` (`Tour`, `lancer`, producteur, lecteur), `src/api/server.py` (routes), `src/api/billet.py` (`usage`),
`tests/api/test_reprise.py`.

| Contrôle | Vecteurs | Rouge sur `main` (80bc6c89) | Levier de sabotage, jamais en prod |
|---|---|---|---|
| Règle `usage` sur le flux, la reprise et l'arrêt | R2, R3, R4, A3 | R4 accepté aujourd'hui (B421) ; R2, R3 et A3 n'ont pas de route | `ORIENTIA_SABOTAGE=usage_ignore` : R2 à R4 et A3 repassent |
| Sujet et conversation du tour contrôlés | R5, R7 | pas de route | `reprise_sans_sujet` : R5 rend 200 |
| États du tour | E1 à E5 | pas de route | `garde_infinie` : E4 rend 200 |
| Lecture rejouée depuis 0, plusieurs lecteurs | L1 à L4 | `flux` cède, ne range pas | `lecteur_coupe_producteur` : un lecteur fermé arrête le producteur, L2 et L3 rougissent |
| Avis selon l'interrupteur | V1 à V5 (et V6, V7 si variante B) | V2 donne `quitte` aujourd'hui | `avis_quitte` : V2 repasse `quitte` |
| Le fil va au bout et une seule ligne de tour | journal du tour doublé | `fin_apres_le_flux` existe | (structurel, vérifié par le compte des lignes) |
| Interrupteur fermé : comportement d'avant | E1, V5 | | le test compare la suite de trames et l'avis à ceux de `main` |

Suite complète du moteur réseau coupé (`unshare`) ; image construite qui démarre (`docker build` puis `/health`) : CLAUDE.md du dépôt,
section 4.

## 2. Lot S1 (site : le tour au-dessus des pages)

Fichiers prévus :
- un fournisseur de tours posé dans `src/app/layout.tsx`, à côté de `ConversationsProvider` ;
- `use-tour.ts`, qui devient une vue du tour ;
- la page de conversation ;
- `setActiveId` et `startNewConversation`, qui ne coupent plus le flux ;
- le passage de l'accueil, qui ne passe plus par la carte en mémoire `enAttente`.

| Contrôle | Instrument | Avant | Après |
|---|---|---|---|
| Autre page de Clairière, retour après la fin | sonde de phase 1, cas `autre_page_clairiere_*` | réponse perdue, `fin = quitte` | réponse à sa place, `fin = normale` ; moteur de `main`, sans le lot M |
| Arrivée animée seulement si la page est affichée | test unitaire du fournisseur et capture | | réponse sans animation au retour |
| Arrêter coupe encore | sonde : cas neuf `arret_a_8s` | `quitte`, non compté | identique |
| Rien ne change pour l'élève qui reste | témoin de la sonde ; baselines `attente-phrases`, `conformite` (écrans de conversation) | | 0 pixel de différence |

Falsification : `CLAIRIERE_SABOTAGE=tour_dans_la_page` remet le tour dans la page ; le cas « autre page » doit rougir.

## 3. Lot S2 (site : reprise)

Fichiers prévus :
- `src/lib/reprise/` (client, déclencheurs, verrou des onglets) ;
- les routes `ask/reprise` et `ask/arret` du relais ;
- `tour_cle` dans le message rangé ;
- `LignePanne` (deux lignes neuves) ;
- la migration `tours.texte_envoye` et `tours.rendue_introuvable_le` ;
- `solderAvis`, qui range `texte_envoye`.

**Matrice attendue de la sonde, contre le moteur du lot M en `on`** (même instrument, mêmes instants) :

| Cas | `reste` attendu | Ce que voit l'élève au retour |
|---|---|---|
| Témoin | 5 / 4 / 4 | la réponse |
| Autre page, retour après la fin | 5 / 4 / 4 | la réponse (déjà réglé par S1) |
| Autre page, retour à 20 s | 5 / 4 / 4 | l'attente, puis la réponse en direct |
| Rechargement | 5 / 4 / 4 | la réponse |
| Fermeture puis réouverture | 5 / 4 / 4 | la réponse |
| Connexion TCP coupée 20 s | 5 / 4 / 4 | « La réponse s'affichera au retour du réseau. » pendant la coupure, puis la réponse sans geste |
| Proxy iPhone (gel et connexions tuées) | 5 / 4 / 4 | la réponse au dégel |
| Deux onglets, le premier reste | 5 / 4 / 4 | les deux : l'attente, puis la réponse ; jamais « Connexion perdue » |
| Deux onglets, le premier ferme | 5 / 4 / 4 | le second prend le verrou et reçoit la réponse |
| Moteur redémarré pendant le tour (cas neuf : le moteur doublé est tué à 20 s, puis relancé) | 5 / 4 / 5 | « Cette réponse n'a pas pu être retrouvée. Cette question ne compte pas. » ; tour soldé en panne tout de suite (I2) |
| Moteur redémarré après la fin, élève parti (cas neuf) | 5 / 4 / 5 | même ligne ; question rendue (I4) |
| Arrêter à 8 s (cas neuf) | 5 / 4 / 5 | ligne 4.4, aucune reprise |

Contrôles en plus de la sonde :
- les vecteurs I1 à I7 dans un test du relais, sur une base réelle (`clairiere-dev`), avec le levier `CLAIRIERE_SABOTAGE=introuvable_sans_rendu` : I2 et I4 doivent rougir ;
- une reprise d'un autre compte rend 404, et ne rend rien au compteur de personne ;
- le verrou des onglets : deux onglets, une seule lecture côté moteur (journal : un `reprise_ouverte` au plus par onglet qui prend le verrou) ;
- interrupteur fermé : le build de `main` et le build du lot sans `CLAIRIERE_REPRISE` donnent la même sonde de phase 1, constat par constat.

## 4. Lot S3 (signe et textes)

Captures attendues (verify-kit : baseline neuve, puis oracle vision) :

| État | Ordinateur 1536x695 et 1920x840 (barre latérale) | Téléphone 390x844 |
|---|---|---|
| Claire répond, élève sur Échéances | entrée de la conversation dans « Vos questions » avec le symbole qui respire, libellé « Claire répond » | point sur le bouton du menu ; dans le menu, la même entrée |
| Nouvelle réponse, pas encore ouverte | point et « Nouvelle réponse » | point sur le menu ; entrée marquée |
| Ouverte | entrée normale | pas de point |
| Mouvement réduit | symbole fixe | symbole fixe |
| Ligne « Connexion perdue. La réponse s'affichera au retour du réseau. » | sous la question | sous la question |
| Ligne « Cette réponse n'a pas pu être retrouvée. Cette question ne compte pas. » et « Reposer la question » | sous la question | sous la question |

Les baselines `barre-calme` existantes ne doivent pas bouger (aucun tour en attente). Si elles bougent, c'est un défaut du lot, pas
une baseline à refaire.

Autres contrôles :
- axe sur chaque état neuf, 0 violation ;
- le libellé accessible est annoncé une fois, sans répétition à chaque image du symbole ;
- contraste de 4,5:1 au moins pour tout texte (règle de Matteo 12731) ;
- la phrase des conditions (choix 1 A) est mise à jour dans `src/lib/legal/textes/conditions-utilisation.md`, puis `textes.gen.ts` est régénéré.

## 5. Ce qui reste pour la recette et pour l'iPhone

- **Relais Vercel en prod** : témoin du lot, avec un tour réel quitté puis repris, sur go. C'est le seul moyen de voir la reprise passer par Vercel. Le relais local (`next start`) ne le prouve pas.
- **Safari** : le paquet de test de CONCEPTION.md, section 5. Le geste 2 (autre appli) et le geste 3 (verrouillage) mesurent l'issue réelle.
- **Vrai onglet en arrière-plan sous Chrome** : à faire en recette sur l'ordinateur de Matteo, ou par Jarvis dans le Chrome connecté.
