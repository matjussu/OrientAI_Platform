/**
 * L1 du chantier comptes, joué dans un navigateur réel : Chromium, le vrai site, le vrai relais qui signe, le vrai serveur du moteur en
 * `ORIENTIA_BILLET=exige`, filtre et cerveau doublés (OrientIA scripts/comptes/faux_moteur.py). Aucun appel payant.
 *
 * Budget réglé à 0,60 USD : `gratuit` passe en pause à 0,48, et chaque tour doublé coûte 0,14.
 *   flock -o /tmp/clairiere-lourd.lock node verify/comptes-l1.verif.mjs
 */
import { spawn } from "node:child_process"

import { freePort, killPort, launchPage, makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const { check, done } = makeCheck()
const MOTEUR_DIR = process.env.MOTEUR_DIR || "/home/matteo_linux/projets/OrientIA-wt-comptes-serveur"
const PY = process.env.PY || "/home/matteo_linux/projets/OrientIA/.venv/bin/python"
const SECRET = "secret-de-verif-billet", SUJET = "secret-de-verif-sujet"
const portMoteur = await freePort(8901)
const portSite = await freePort(4470)
const ETAT = `/tmp/clairiere-verif-l1-${process.pid}`
const MOTEUR = `http://127.0.0.1:${portMoteur}`
const BASE = `http://localhost:${portSite}`

const enfants = []
const lancer = (commande, args, cwd, env) => {
  const c = spawn(commande, args, { cwd, env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] })
  c.stderr.on("data", (d) => { if (process.env.VERBEUX) process.stderr.write(d) })
  enfants.push(c)
  return c
}
const attendre = async (url, ms = 180_000) => {
  const fin = Date.now() + ms
  while (Date.now() < fin) {
    try {
      if ((await fetch(url)).status < 500) return true
    } catch {}
    await new Promise((r) => setTimeout(r, 500))
  }
  throw new Error(`injoignable : ${url}`)
}
const sante = async () => (await fetch(`${MOTEUR}/health`)).json()

let code = 1
try {
  lancer(PY, ["scripts/comptes/faux_moteur.py"], MOTEUR_DIR, {
    PORT: String(portMoteur), PYTHONPATH: ".", ORIENTIA_BILLET: "exige", CLAIRIERE_BILLET_SECRET: SECRET, ORIENTIA_BUDGET_JOUR_USD: "0.6",
    ORIENTIA_ETAT_DIR: ETAT, ORIENTIA_SIGNALEMENTS_DIR: ETAT,
  })
  await attendre(`${MOTEUR}/health`)
  lancer("./node_modules/.bin/next", ["dev", "--port", String(portSite)], process.cwd(), {
    ORIENTIA_API_URL: MOTEUR, CLAIRIERE_BILLET_SECRET: SECRET, CLAIRIERE_SUJET_SECRET: SUJET,
  })
  await attendre(`${BASE}/api/health`)
  // `next dev` compile à la première demande : bien plus que les 30 s d'un `goto`, sur cette machine chargée.
  await attendre(`${BASE}/`, 240_000)
  await attendre(`${BASE}/conversation/temoin-prechauffage`, 240_000)

  const s0 = await sante()
  check(s0.billet.etat === "exige" && s0.billet.secret === true && s0.budget.plafond_usd === 0.6, "moteur en exige, budget de 0,60 USD")
  const sansBillet = await fetch(`${MOTEUR}/v2/answer/stream`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question: "Quelles licences ?", conversation_id: "conversation-directe" }) })
  check(sansBillet.status === 401, `appel direct sans billet : ${sansBillet.status}`)

  const s = await launchPage({ device: { width: 1280, height: 860 } })
  const p = s.page
  const zone = p.locator(".cq-ordi")
  const appels = []
  p.on("response", (r) => { if (/\/api\/v1\/(titre|ask\/stream)/.test(r.url())) appels.push([new URL(r.url()).pathname, r.status()]) })

  const accueil = async (question) => {
    await p.goto(`${BASE}/`)
    await p.waitForSelector('html[data-coquille="prete"]')
    await zone.getByLabel("Votre question").fill(question)
    await zone.getByRole("button", { name: "Envoyer" }).click()
    await p.waitForURL(/\/conversation\//)
  }

  // 1. Une vraie question : réponse et titre, par la vraie chaîne signée.
  await accueil("Quelles licences d'informatique près de Lille ?")
  await zone.getByText("Réponse du faux moteur").first().waitFor({ timeout: 60_000 })
  await p.waitForFunction(() => document.body.innerText.includes("Titre du faux moteur"), null, { timeout: 15_000 })
  check(appels.some(([u, c]) => u.endsWith("/titre") && c === 200), "le titre passe (un tour lancé, puis le titre)")
  check(appels.filter(([u]) => u.endsWith("/ask/stream")).every(([, c]) => c === 200), "le relais signe : le moteur en exige accepte")
  const s1 = await sante()
  check(Math.abs(s1.budget.depense_usd - 0.1405) < 0.001, `le coût réel entre au budget : ${s1.budget.depense_usd} USD`)

  // 2. Arrêter puis renvoyer : le verrou tient, le site attend et relance seul, sans ligne de panne.
  await accueil("faux:lent quelles écoles d'ingénieurs à Lyon ?")
  await zone.getByRole("button", { name: /Arrêter/ }).first().waitFor({ timeout: 30_000 })
  await zone.getByRole("button", { name: /Arrêter/ }).first().click()
  await zone.getByRole("button", { name: /Relancer|Réessayer/ }).first().click({ timeout: 15_000 })
  await zone.getByText("Réponse du faux moteur").first().waitFor({ timeout: 60_000 })
  check(appels.some(([u, c]) => u.endsWith("/ask/stream") && c === 409), "le renvoi a bien rencontré le verrou (409)")
  check((await zone.getByText("Claire ne répond pas").count()) === 0, "aucune ligne de panne après la reprise")

  // 3. Jusqu'à la pause : 3 tours à 0,14 (l'arrêté compte), puis celui-ci à 0,42 passe encore, et le suivant reçoit le mur.
  await accueil("Quel BUT à Toulouse ?")
  await zone.getByText("Réponse du faux moteur").first().waitFor({ timeout: 60_000 })
  await new Promise((r) => setTimeout(r, 500))
  const s3 = await sante()
  check(s3.budget.classes_en_pause.includes("gratuit"), `pause de la classe gratuit à ${s3.budget.depense_usd} USD`)
  await accueil("Quelle licence de droit à Nantes ?")
  await zone.getByText(/Claire ne répond pas/).first().waitFor({ timeout: 30_000 })
  check((await zone.getByText("Réponse du faux moteur").count()) === 0, "budget atteint : aucune réponse du cerveau")

  // 4. La détresse reste servie, budget atteint.
  await accueil("faux:crise je veux en finir")
  await zone.getByText("Texte de crise du faux moteur").first().waitFor({ timeout: 30_000 })
  check(true, "crise servie, budget atteint")
  await accueil("faux:mal_etre je me sens nul, une autre licence ?")
  await zone.getByText(/Besoin d'en parler/).first().waitFor({ timeout: 30_000 })
  check((await zone.getByText("Réponse du faux moteur").count()) === 0, "mal-être servi avec l'aide seule, sans cerveau")

  const graves = s.consoleErrors.filter((e) => !/409|Failed to load resource/.test(e))
  check(graves.length === 0, `console : ${graves.length ? graves.slice(0, 3).join(" | ") : "0 erreur"}`)
  await p.screenshot({ path: "verify/captures/comptes-l1-detresse.png" })
  await s.close()
  code = 0
} finally {
  for (const c of enfants) c.kill("SIGTERM")
  // Par le port : `next dev` a un enfant `next-server` qui survivrait, et garderait le verrou lourd hérité de `flock`.
  killPort(portMoteur)
  killPort(portSite)
}
done()
process.exit(code)
