#!/usr/bin/env node
/**
 * L'outil de Matteo, en ligne de commande. Il parle au site, jamais à la base.
 *
 *   CLAIRIERE_URL=https://clairiere.eu CLAIRIERE_OUTIL_SECRET=... node scripts/comptes/outil.mjs <commande>
 *
 *   compte <email>                                  voir un compte : droit, pause, usage. Jamais une conversation.
 *   attribuer <email> <mois|pack> [AAAA-MM-JJ]      ouvrir un droit, jusqu'à une date si donnée
 *   retirer <email>                                 fermer le droit
 *   code <mois|pack> [AAAA-MM-JJ] [utilisations]    créer un code premium. Il ne s'affiche qu'une fois.
 *   bloquer <email>                                 pause sans levée automatique
 *   lever <email>                                   lever pause et blocage, le compte repart tout de suite
 *   pauses                                          les pauses en cours
 *   jour                                            tours, questions et coût d'aujourd'hui
 */
const URL_SITE = process.env.CLAIRIERE_URL
const SECRET = process.env.CLAIRIERE_OUTIL_SECRET
const [commande, ...args] = process.argv.slice(2)

const AIDE = "Commandes : compte, attribuer, retirer, code, bloquer, lever, pauses, jour. Détail en tête de ce fichier."
if (!commande) {
  console.log(AIDE)
  process.exit(0)
}
if (!URL_SITE || !SECRET) {
  console.error("CLAIRIERE_URL et CLAIRIERE_OUTIL_SECRET sont requis.")
  process.exit(2)
}
const date = (d) => (d ? `${d}T23:59:59+01:00` : undefined)
const appeler = async (chemin, corps) => {
  const r = await fetch(`${URL_SITE.replace(/\/$/, "")}/api/v1/outil${chemin}`, {
    method: corps ? "POST" : "GET",
    headers: { authorization: `Bearer ${SECRET}`, ...(corps ? { "content-type": "application/json" } : {}) },
    ...(corps ? { body: JSON.stringify(corps) } : {}),
  })
  const texte = await r.text()
  if (!r.ok) {
    console.error(`Refus ${r.status} : ${texte}`)
    process.exit(1)
  }
  console.log(JSON.stringify(JSON.parse(texte), null, 2))
}
const manque = (v, nom) => {
  if (!v) {
    console.error(`${nom} manquant. ${AIDE}`)
    process.exit(2)
  }
}
const a = args
switch (commande) {
  case "compte": manque(a[0], "email"); await appeler(`/compte?email=${encodeURIComponent(a[0])}`); break
  case "attribuer": manque(a[0], "email"); manque(a[1], "offre"); await appeler("/attribuer", { email: a[0], offre: a[1], jusquau: date(a[2]) }); break
  case "retirer": manque(a[0], "email"); await appeler("/retirer", { email: a[0] }); break
  case "code": manque(a[0], "offre"); await appeler("/code", { offre: a[0], jusquau: date(a[1]), ...(a[2] ? { utilisations: Number(a[2]) } : {}) }); break
  case "bloquer": manque(a[0], "email"); await appeler("/bloquer", { email: a[0] }); break
  case "lever": manque(a[0], "email"); await appeler("/lever", { email: a[0] }); break
  case "pauses": await appeler("/pauses"); break
  case "jour": await appeler("/jour"); break
  default: console.error(`Commande inconnue. ${AIDE}`); process.exit(2)
}
