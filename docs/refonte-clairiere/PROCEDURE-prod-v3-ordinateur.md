# Mise en prod de la V3 à l'ordinateur (ordre 2026-11-07-1603)

Ce qui part : la V3 devient le style de l'ordinateur, sans paramètre. Elle comprend l'accueil (fond 11 vert, oiseaux, frise
aux demi-soleils, trois cartes pour un visiteur), la base commune, la vague 1 (conversation, fiche, Mes possibilités,
Échéances) et la vague 2 (inscription, compte, Réglages, offres, invitation, Rendez-vous), avec les décisions de Matteo
14570. Le téléphone reste celui de main (décision 14575). Trois correctifs valent aux deux tailles : la flèche Retour des
offres (décision 11), l'adresse du compte sur « Bientôt » au lieu de lea@exemple.fr (décision 16), le prénom du compte dans
le salut. Détail et témoins : la PR, et `docs/refonte-clairiere/BACKLOG.md`, section « Ouverts par la V3 à l'ordinateur ».

**Code seul.** Aucune variable Vercel ni Railway, aucune migration de base, aucun geste chez Stripe dans cette PR. Les prix
sont lus chez Stripe par lookup_key (`CLES_PRIX`, `src/lib/comptes/stripe.ts` : `clairiere_mois2`,
`clairiere_pack_parcoursup2`, `clairiere_pack_monmaster` depuis #149, beed21e, fusionnée dans cette branche) ; les prix
provisoires (4,90 € par mois, 20 € le pack) sont posés dans Stripe hors de cette PR (BACKLOG, « Prix provisoires et clés
v2 »).

## 1. Avant la fusion

1. Go de Matteo, relayé par Jarvis (`merge-approval`). Sans lui, rien.
2. `gh pr checks <n>` : tout vert ; `gh pr view <n> --json mergeable,mergeStateStatus` : `MERGEABLE`, `CLEAN`.
3. Relever le déploiement de prod en service, celui du retour arrière : `vercel ls orientai-platform --prod` (projet de
   `.vercel/project.json`, ou le tableau de bord Vercel), et noter son id `dpl_…` et son commit (851a009 au 07/11, à
   vérifier le jour même).

## 2. Fusion

`gh pr merge <n> --merge` (convention du dépôt : commits de merge, cf. 851a009). Vercel déploie `main` en prod de lui-même.
Attendre le déploiement `READY` sur le commit de fusion (`vercel ls orientai-platform --prod`, ou l'outil Vercel `get_deployment`).

## 3. Témoins après le déploiement (sur l'adresse de prod)

Rien ici ne crée de compte : la doublure du serveur de comptes intercepte `/api/v1/**` dans le navigateur.

1. **Ordinateur, à l'image** : `node verify/clairiere/v3-ordinateur.temoin.mjs http://localhost:3212 <prod> 1536x695 <sortie> style=recent3`
   si la maquette tourne encore ; sinon, comparer `<prod>` aux captures versionnées de
   `verify/captures/v3-ordinateur-2026-11-07/ordi-1536x695/` (mêmes états). Attendu : 0 pixel d'écart, hors bruit noté.
2. **Téléphone, à l'image et au DOM** : même script, `A` = le déploiement relevé en 1.3 (adresse immuable du déploiement,
   supposée accessible sans protection : à vérifier), `B` = `<prod>`, `390x844`. Attendu : DOM et image égaux sauf
   `accueil-connecte-sans-profil` (« Bonjour Camille. ») et `rendez-vous-prevenu` (adresse du compte).
3. **Pages retirées** : `/maquette-base` répond 404 ; aucune page ne lit `style=` (`grep -rn 'recent3\|q\.style\|get("style")' src` :
   0 ligne au 07/11).
4. **Console** : 0 erreur sur les écrans du témoin (champ `erreurs_B` de `resultats.json`).
5. **Parcours réel, si Matteo le demande** : une inscription réelle crée un compte réel en prod ; ne la jouer que sur son go,
   avec une adresse à lui, puis supprimer le compte depuis Mon compte.

## 4. Retour arrière

Code seul, donc un geste suffit, sans variable ni base à remettre :

1. **Immédiat** : dans Vercel, remettre en prod le déploiement relevé en 1.3 (retour instantané, « Instant Rollback » ;
   supposé disponible sur l'offre du projet pour le déploiement précédent : à vérifier dans le tableau de bord avant la
   fusion, sinon passer directement au point 2).
   Témoin : l'accueil à 1536 x 695 n'a plus `data-version="3"` sur `.cq-ordi` (le DOM de main n'en porte aucun).
2. **Puis dans le dépôt** : PR de revert du commit de fusion (`git revert -m 1 <sha du merge>` sur une branche
   `fix/revert-v3-ordinateur`), fusionnée sur go, pour que `main` redise la prod. Sans ce second geste, le prochain
   déploiement de `main` remettrait la V3.
3. Les comptes, les paiements et les données ne dépendent pas de ce lot : rien à restaurer. Les trois correctifs aux deux
   tailles partent avec le revert (les défauts de main reviennent : lea@exemple.fr sur « Bientôt », flèche Retour des offres).

## 5. Ce qui n'a pas été joué avant la prod

Paiement (aucun geste chez Stripe), lien et paiement du parent, compte mineur, conversation avec un vrai moteur, envoi réel
d'e-mails, Safari, vrais téléphones et vrais écrans. Joué le 07/11 : aller-retour réel sur le build de la branche, base de
dev jetable sur `clairiere-dev`, e-mails affichés sans envoi (`verify/clairiere/v3-aller-retour.verif.mjs`) : 13 sur 13 à
1536 x 695, 12 sur 12 à 390 x 844, 0 erreur console.
