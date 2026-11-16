# La réponse ne se perd plus : phase 1, mesure (ordre 2026-11-16-1105)

Mesuré le 16/11/2026 par Claudette 1, sur `main` des deux dépôts : site `0196d66b`, moteur `80bc6c89`. Coût : 0 USD.

## 1. Instrument

`verify/reprise/sonde-depart.verif.mjs`, avec `verify/reprise/moteur_double_exige.py`. La chaîne entière tourne en local :
- le build du site, comptes ouverts ;
- le vrai PostgreSQL (`clairiere-dev`) et le vrai relais ;
- la vraie route `/v2/answer/stream` du moteur en `exige`, avec le vrai billet, les vrais verrous, le vrai budget et le vrai avis signé.

Seul le pipeline est doublé : un tour de 40 s, une étape toutes les 8 s, un usage fictif de 0,021 USD qui suit le vrai
chemin du coût (`cout_du_releve`, `budget.solder`, `cout_usd` de l'avis). Un compte neuf par cas, Chromium 1280 x 860.

Pour chaque cas, quatre relevés :

| Relevé | Instrument |
|---|---|
| Le moteur va-t-il au bout ? | journal du moteur : `flux_quitte_avant_la_fin_du_tour`, puis `fin_apres_le_flux` avec le coût |
| Le tour est-il payé ? | ligne `tours` soldée par l'avis (`fin`, `cout`, `cout_usd`) |
| La question est-elle décomptée ? | `reste` de `/api/v1/moi`, lu avant l'envoi, 4 s après, et après le solde |
| Que voit l'élève au retour ? | texte de l'écran 5 s après le retour, dernier message rangé (`localStorage`), capture |

Instants :
- départ à 8 s ;
- retour à 55 s, donc après la fin du tour (40 s) ;
- sauf un cas, où le retour a lieu à 20 s, pendant le tour.

**Témoins** :
- **Témoin positif** : l'élève reste sur la page, la réponse s'affiche, et le tour est soldé `normale` et compté. Il est vert dans les deux passes.
- **Instrument faussé** : au premier passage, ce même témoin a rougi (`AttributeError: classifieur`), parce que la doublure ne passait pas la garde du filtre. Je l'ai corrigé avant toute lecture.
- **Bruit de l'instrument** : le `RuntimeError` du journal et l'erreur 502 de la console viennent de `/v2/court` (titre), que la doublure ne sert pas. Ce n'est pas le produit.

**Instruments rejetés parce qu'ils ne discriminent pas** (passe 1, gardés dans `matrice-passe1.json`) :
- `ctx.setOffline` de Chromium ne coupe pas une connexion déjà ouverte : le flux a été reçu en entier « hors ligne ». Je l'ai remplacé par un relais TCP placé entre le navigateur et le site, qui tue les connexions ouvertes et refuse les nouvelles (passe 2). Le compte des connexions tuées est relevé à chaque fois : 2 par cas.
- Un second onglet mis au premier plan laisse le premier en `visibilityState = visible` en mode sans écran : rien n'a été mesuré sur un onglet en arrière-plan.

## 2. Matrice

`reste` : questions restantes avant l'envoi, 4 s après l'envoi, et après le solde du tour (compte gratuit, 5 par semaine).

| Cas | Moteur | Tour payé | `reste` | Ce que voit l'élève au retour |
|---|---|---|---|---|
| Témoin : reste sur la page | au bout | oui, 0,021 | 5 / 4 / 4 | la réponse |
| Autre page de Clairière (Échéances), retour après la fin | **au bout, flux quitté** | **oui, 0,021** | 5 / 4 / **5** | « Connexion perdue. Vérifiez votre connexion : votre question est sauvegardée. » et Réessayer ; **réponse perdue** |
| Autre page de Clairière, retour à 20 s (tour en cours) | au bout, flux quitté | oui | 5 / 4 / 5 | même ligne « Connexion perdue », alors que Claire répond encore |
| Rechargement de la page | au bout, flux quitté | oui | 5 / 4 / 5 | « Connexion perdue », réponse perdue |
| Onglet fermé puis rouvert | au bout, flux quitté | oui | 5 / 4 / 5 | « Connexion perdue », réponse perdue |
| Connexion réellement coupée 20 s puis revenue | au bout, flux quitté | oui | 5 / 4 / 5 | « Connexion perdue », réponse perdue (aucune reprise au retour du réseau) |
| Proxy de l'iPhone : connexions tuées, retour après la fin (le « gel » ne gelait rien, voir la correction ci-dessous) | au bout, flux quitté | oui | 5 / 4 / 5 | « Connexion perdue », réponse perdue |
| Page gelée seule, connexion gardée | **non mesuré : instrument non discriminant** (correction ci-dessous) | | | |
| Deux onglets, le premier reste | au bout | oui | 5 / 4 / 4 | 1er onglet : la réponse. 2e onglet : **« Connexion perdue » pendant le tour**, puis la réponse à la fin (synchronisation par le stockage) |
| Deux onglets, le premier se ferme | au bout, flux quitté | oui | 5 / 4 / 5 | 2e onglet : « Connexion perdue », réponse perdue |
| Autre onglet au premier plan | non mesuré (instrument non discriminant) | | | |

**Correction du 16/11 au soir** (lot S2) : `Page.setWebLifecycleState frozen` ne gèle rien sur une page visible en mode sans écran.
Mesure : une minuterie de 100 ms a compté 23 fois pendant 2,3 s de « gel », et ni `freeze` ni `resume` n'ont été émis (scratchpad
`sonde-resume.mjs`). Les deux lignes « gel » ci-dessus ne mesuraient donc pas un gel. Le cas « proxy de l'iPhone » reste valable comme
coupure réelle des connexions ; il ne disait rien d'une page suspendue. Depuis le lot S2, le proxy de l'iPhone simule la visibilité par
un `visibilitychange` synthétique, avec la coupure TCP réelle.

## 3. Ce que la mesure établit

1. **Le moteur continue toujours, et le tour est toujours payé.** Dans les 7 cas de départ, le fil du moteur va au bout
   (`fin_apres_le_flux`, 40 s) et le coût entre au budget et dans l'avis (`cout = 1`). Le code dit pourquoi : `asyncio.to_thread`
   ne s'annule pas (`src/api/v2.py`, `lancer`).
2. **La réponse est perdue dès que le flux est quitté**, même si l'élève revient avant la fin. Le texte n'existe que dans le
   générateur du flux, qui est refermé (`flux`, trames `sources`, `token`, `done` construites après la fin du fil). Le moteur la
   garde seulement dans son état de travail de la conversation (2 h d'inactivité), pour le tour suivant.
3. **Changer de page dans Clairière coupe le tour** : `useTour` arrête le flux au démontage de la page de conversation
   (`use-tour.ts`, nettoyage de l'effet ; `conversations-context.tsx`, `setActiveId` et `startNewConversation`).
4. **La question est décomptée à l'envoi (5 → 4), puis rendue quand le flux est quitté avant le texte (→ 5)** : l'élève ne
   paie pas une réponse qu'il n'a pas eue, mais nous la payons. Règle du contrat des comptes, 4.3 (décision 14329).
5. **Le message est faux** : au retour d'une navigation, d'un rechargement ou d'un onglet fermé, l'élève lit « Connexion
   perdue », alors que son réseau n'a rien eu. Ce message est aussi montré dans un second onglet pendant que le premier reçoit la
   réponse. La ligne de 4.2 (`BACKLOG.md`, l. 586) rend donc correctement « question sauvegardée », mais pas la cause.
6. **Réessayer relance un tour neuf** (nouvelle `tour_cle`) : un second paiement, et une attente du verrou si le premier tour n'a
   pas fini (« Claire termine votre question précédente »).
7. **Le réseau revenu ne relance rien** : aucune reprise automatique.

## 4. Non mesuré

- **Le relais de Vercel** : la coupure côté élève remonte-t-elle jusqu'au moteur en prod ? En local, `next start` la remonte. Un tour réel en visiteur a été joué le 16/11, sur go de Jarvis :
  - envoi à 11:31:29Z, page fermée à 11:31:37Z, tour `eKHn6Vv7VAv_KKMtUcLIxDA1zRdG9rmV` ;
  - côté Vercel, le relais a ouvert le flux vers le moteur à 11:31:30.573Z, en 285 ms (journal lu par le connecteur Vercel) ;
  - côté moteur, la ligne n'a pas été lue : les journaux Railway sont refusés par le garde-fou du poste, à Jarvis comme à moi. **Non mesuré.** La vérification viendra au témoin du lot et au test iPhone.
- **Safari sur iPhone** : ce que fait réellement une page en arrière-plan (autre appli, verrouillage), à savoir si elle est gelée seulement, si ses connexions sont fermées, ou si l'onglet est rechargé au retour. Seul le proxy a été mesuré ici. Le paquet de test de l'iPhone le mesurera, et la conception ne doit dépendre d'aucune de ces trois issues.
- **Un vrai onglet en arrière-plan sous Chrome ou Firefox** : supposé sans coupure, car les navigateurs de bureau ne ferment pas les connexions d'un onglet caché. Non mesuré.
- **La fréquence en prod des tours quittés** : les journaux Railway (`flux_quitte_avant_la_fin_du_tour`) et le compte `abandons` de la console la donneraient. Je n'ai pas accès aux premiers.
