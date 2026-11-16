# La réponse ne se perd plus : procédure d'allumage

16/11/2026, Claudette 1, ordre 2026-11-16-1105. **Chaque étape est un geste de prod : sur go de Matteo relayé par Jarvis, une étape à
la fois, témoin lu avant la suivante.** Contrat : `CONTRACT.md` v1.3.

Branches :
- moteur `OrientIA` `feat/reponse-retrouvee` (lot M, témoin `/health`) ;
- site `OrientAI_Platform` `feat/reponse-retrouvee` (lots S1, S2, S3, migration 0015).

## 0. Ce que change la fusion seule (interrupteurs fermés)

- **Moteur** : rien pour l'élève. Le flux devient un lecteur du tour, mais avec `ORIENTIA_REPRISE` absente, l'avis, les fins et les trames sont ceux d'avant : `tests/api` d'avant tous verts. Les routes de reprise et d'arrêt rendent 404 `REPRISE_COUPEE` et 204. `src_v2_sha` ne change pas (seul `src/api` bouge).
- **Site** : **le lot S1 agit dès la fusion, sans interrupteur.** Changer de page dans Clairière ne coupe plus le tour : la réponse arrive dans sa conversation. Conséquence sur le décompte, sans changer la règle : une question posée puis quittée par la navigation interne recevait `quitte` sans texte, donc ne comptait pas. Désormais elle va au bout, l'élève a sa réponse, et elle compte, comme toute question lue. Ce comportement est conforme à la phrase actuelle des conditions (« dès qu'une partie de la réponse vous a été envoyée »). Le reste (reprise, signe, lignes neuves) dort tant que `CLAIRIERE_REPRISE` n'est pas posée. Le signe « Claire répond » apparaît déjà pendant la navigation interne : il ne dépend que du tour en cours dans l'onglet.

## 1. Moteur : fusion et déploiement, reprise éteinte

- Geste : fusion de la PR du moteur, puis déploiement Railway habituel. Aucune variable.
- Témoins :
  - `/health` montre le bloc `reprise` avec `"etat": "off"`, et `v2.ok` à vrai ;
  - le canary est vert ;
  - `POST /v2/answer/reprise` sans clé rend 401 (`Missing Bearer token`, `verify_bearer`) : la route existe ; sur l'ancien moteur, 404 (route inconnue, avant toute dépendance).

## 2. Base : migration 0015, sur phrase de Matteo

- Geste : `pnpm db:migrer` contre la base de prod. Trois colonnes dans `tours` : `texte_envoye` (défaut vrai, qui le reste : un tour d'avant l'allumage n'est jamais rendu), `texte_livre_le`, `rendue_introuvable_le`. Migration rejouable (`IF NOT EXISTS`).
- Elle se joue **avant** l'étape 3 : le code ne lit ces colonnes que reprise ouverte. C'est testé dans `sans-migration-0015.test.ts` : sur une base sans elle, reprise fermée, tout marche ; reprise ouverte, l'avis échoue (témoin).
- Témoin : `SELECT column_name, column_default FROM information_schema.columns WHERE table_name = 'tours' AND column_name IN ('texte_envoye', 'texte_livre_le', 'rendue_introuvable_le')` rend 3 lignes, `texte_envoye` au défaut `true` ; `_migrations` porte `0015_reprise.sql`.

## 3. Site : `CLAIRIERE_REPRISE=on`, puis fusion de #188 (qui porte la phrase des conditions)

- Ordre : la variable D'ABORD, puis la fusion. Le déploiement de production de la fusion se construit avec la variable : le code neuf, la
  reprise allumée et la phrase des conditions arrivent ensemble, en un seul déploiement. Poser la variable avant ne change rien au code
  d'avant, qui ne la lit pas.
- Geste 1 : `CLAIRIERE_REPRISE=on` en Production (Vercel), sans redéployer.
- Geste 2 : fusion de #188. La phrase des conditions validée par Jarvis (section 6) est dans la PR depuis le 16/11 au soir.
- Si la fusion ne déclenche aucun déploiement de production : Redeploy du dernier déploiement de production au tableau de bord Vercel.
- Témoins :
  - le déploiement de production pointe le commit de fusion et est « Ready » ;
  - `POST /api/v1/ask/reprise` avec un corps invalide rend 400 (la route existe) ;
  - avec un corps valide et le moteur encore en `off`, il rend 404 `REPRISE_COUPEE` ;
  - /conditions-utilisation porte « sa réponse vous attend 2 heures ».
- État intermédiaire sûr : un élève qui recharge pendant un tour voit « Cette réponse n'a pas pu être retrouvée. » (le moteur en `off` répond `REPRISE_COUPEE`) au lieu de « Connexion perdue ». La ligne n'ajoute « Cette question ne compte pas. » que si la base le dit (`compte` faux). L'écart avec la phrase neuve des conditions dure jusqu'à l'étape 4 : à jouer dans la foulée.

## 4. Moteur : `ORIENTIA_REPRISE=on`

- Geste : variable posée, puis redéploiement. Mesuré le 15/11 : `railway up` est SKIPPED sans changement sous `src/` ; c'est le Redeploy du déploiement actif au tableau de bord qui a marché (mémoire `reference_railway_variable_deploie_le_dernier_commit`).
- Témoins :
  - `/health` montre `"reprise": {"etat": "on", "garde_s": 7200.0, ...}` ;
  - canary vert.

## 5. Témoin réel, puis test iPhone de Matteo

- Un tour réel quitté puis repris, sur go et sous le plafond de la mission (environ 0,15 USD) : envoyer, fermer l'onglet à 8 s, rouvrir la conversation après la fin. Attendu :
  - la réponse est là ;
  - Vercel journalise `/api/v1/ask/reprise` en 200 ;
  - la ligne `tours` porte `fin = normale`, `commercial = 1`.
- C'est aussi la première mesure, en prod, de la coupure transmise par le relais de Vercel (PHASE1, section 4, non mesuré).
- Puis le paquet de test de l'iPhone (`PAQUET-IPHONE.md`).

## 6. Phrase des conditions (choix 1 A de Matteo, 15539), à valider par Jarvis

**Validée par Jarvis le 16/11 et posée dans #188** (`textes.gen.ts` régénéré). Dans `src/lib/legal/textes/conditions-utilisation.md`, section 4 « Vos questions », la ligne :

> - Une question compte dès qu'une partie de la réponse vous a été envoyée, même si vous quittez la page avant la fin.

devient :

> - Une question compte quand Claire a fini de vous répondre, même si vous avez quitté la page : sa réponse vous attend 2 heures. Une question arrêtée avant la réponse, ou dont la réponse n'a pas pu être retrouvée, ne compte pas.

Puis `textes.gen.ts` est régénéré. La politique de confidentialité ne change pas : elle dit déjà « Sur le serveur de Claire, une
conversation reste en mémoire 2 heures après votre dernier message, puis disparaît ». **Écart à connaître** : la réponse gardée vit
2 h après la fin du tour, donc au plus 2 h et 4 min après le dernier message (tour de 240 s au plus). Pour que la phrase de la
politique tienne à la lettre, la garde peut partir du début du tour au lieu de sa fin (une ligne dans `retrouver`), au prix de 4
minutes d'attente en moins. Décision à Matteo ; par défaut, rien ne change.

## 7. Retour arrière

- Moteur : `ORIENTIA_REPRISE` retirée, puis redéploiement. L'avis redevient celui d'avant. Le site, encore allumé, montre la ligne « introuvable » pour une réponse en attente.
- Site : `CLAIRIERE_REPRISE` retirée, puis redéploiement (figée au build). S1 reste : il n'a pas d'interrupteur. Le retirer, c'est revert de la fusion.
- La migration 0015 reste : deux colonnes que personne ne lit, sans effet.
