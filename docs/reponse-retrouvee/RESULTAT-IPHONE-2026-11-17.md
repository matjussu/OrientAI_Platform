# Test sur iPhone de Matteo : résultat (17/11/2026)

Ordre 2026-11-16-1105, dernier livrable. Les 6 gestes de `PAQUET-IPHONE.md` ont été joués par Matteo sur son iPhone,
sur la prod allumée le 16/11 (moteur `c0f44e52` avec `ORIENTIA_REPRISE=on`, site `35963db4` avec
`CLAIRIERE_REPRISE=on`, témoins dans `TEMOINS-PROD-2026-11-16.md`).

**Résultat : « c'est bon pour les 6 gestes »** (Matteo, message 15608, relayé par Jarvis le 17/11 à 07:30Z). L'ordre
est clos et la reprise est validée en prod.

| # | Geste | Résultat rapporté |
|---|---|---|
| 1 | Échéances par le menu, puis retour | bon |
| 2 | Autre appli, puis retour dans Safari | bon |
| 3 | Écran verrouillé, puis déverrouillé | bon |
| 4 | Onglet fermé, puis rouvert | bon |
| 5 | Mode avion 30 s | bon |
| 6 | « Arrêter » pendant la réponse | bon |

**Ce que ce résultat n'établit pas** (le retour est global, sans les quatre notes par geste du paquet) :
- lequel des trois comportements de Safari a joué aux gestes 2 et 3 (réponse arrivée d'un coup, ou Claire qui termine
  sous les yeux) : la conception couvre les trois (CONCEPTION, choix 2), le cas réel reste non relevé ;
- le décompte exact, geste par geste, dans Mon compte (aucun relevé chiffré transmis).

Reste au backlog : la coupure non transmise par Vercel au moteur (mesurée le 16/11, `TEMOINS-PROD-2026-11-16.md`),
à mesurer par un tour long quitté tôt.
