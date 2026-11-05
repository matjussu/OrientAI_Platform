/**
 * Un effacement demandé ne se perd pas : joué dans Chromium sur un build, sur un seul appareil et deux comptes. Vraie session, vrai PostgreSQL, vrai serveur du moteur (filtre et cerveau doublés), vrai avis signé. Aucun appel payant.
 *   flock -o /tmp/clairiere-lourd.lock sh -c 'CLAIRIERE_COMPTES=on ./node_modules/.bin/next build && node verify/comptes-effacements.verif.mjs'
 */
import { execFileSync, spawn } from "node:child_process"

import { freePort, killPort, launchPage, makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const { check, done } = makeCheck()
const MOTEUR_DIR = process.env.MOTEUR_DIR || "/home/matteo_linux/projets/OrientIA-wt-comptes-serveur"
const PY = process.env.PY || "/home/matteo_linux/projets/OrientIA/.venv/bin/python"
const NOM = `clairiere_verif_${process.pid}`
const DB = `postgres://clairiere:clairiere@localhost:5433/${NOM}`
const portMoteur = await freePort(8931)
const portSite = await freePort(4500)
const MOTEUR = `http://127.0.0.1:${portMoteur}`
const BASE = `http://localhost:${portSite}`
const ETAT = `/tmp/clairiere-verif-eff-${process.pid}`
const SECRETS = { CLAIRIERE_BILLET_SECRET: "verif-billet", CLAIRIERE_AVIS_SECRET: "verif-avis" }
const QUESTION = "Quelles licences d'informatique près de Lille ?"

const psql = (sql) => execFileSync("docker", ["exec", "clairiere-dev", "psql", "-U", "clairiere", "-d", "postgres", "-c", sql], { stdio: "pipe" })
const lireBase = (sql) => execFileSync("docker", ["exec", "clairiere-dev", "psql", "-U", "clairiere", "-d", NOM, "-Atc", sql], { encoding: "utf8" }).trim()
const enfants = []
const lancer = (commande, args, cwd, env) => {
  const c = spawn(commande, args, { cwd, env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] })
  for (const f of [c.stdout, c.stderr]) f.on("data", (d) => { if (process.env.VERBEUX) process.stderr.write(d) })
  enfants.push(c)
}
const attendre = async (url, ms = 120_000) => {
  const fin = Date.now() + ms
  while (Date.now() < fin) {
    try {
      if ((await fetch(url)).status < 500) return
    } catch {}
    await new Promise((r) => setTimeout(r, 500))
  }
  throw new Error(`injoignable : ${url}`)
}
const jusqua = async (f, ms = 20_000) => {
  const fin = Date.now() + ms
  let v = f()
  while (!v && Date.now() < fin) {
    await new Promise((r) => setTimeout(r, 300))
    v = f()
  }
  return v
}
const api = (p, chemin, methode = "GET", corps) => p.evaluate(async ([c, m, b]) => {
  const r = await fetch(`/api${c}`, { method: m, headers: b ? { "content-type": "application/json" } : {}, body: b ? JSON.stringify(b) : undefined })
  return { statut: r.status, corps: await r.json().catch(() => null) }
}, [chemin, methode, corps])
const connecter = async (p, email) => {
  await p.goto(`${BASE}/`)
  await p.waitForSelector('html[data-coquille="prete"]')
  await api(p, "/auth/email-otp/send-verification-otp", "POST", { email, type: "sign-in" })
  const { corps } = await api(p, `/dev/courriels?a=${encodeURIComponent(email)}`)
  return api(p, "/auth/sign-in/email-otp", "POST", { email, otp: /(\d{6})/.exec(corps.courriels[0].sujet)[1] })
}
const poser = async (p, question) => {
  await p.goto(`${BASE}/`)
  await p.waitForSelector('html[data-coquille="prete"]')
  const z = p.locator(".cq-ordi")
  await z.getByLabel("Votre question").fill(question)
  await z.getByRole("button", { name: "Envoyer" }).click()
  await p.waitForURL(/\/conversation\//)
}


const historique = (p) => p.evaluate(() => localStorage.getItem("orientai_history_v2") ?? "")
const file = (p) => p.evaluate(() => JSON.parse(localStorage.getItem("orientai_effacements_en_attente_v1") ?? "null"))
const enBase = (email) => lireBase(`SELECT count(*) FROM conversations c JOIN comptes o ON o.id = c.compte_id WHERE o.email = '${email}'`)
const seConnecter = async (p, email) => {
  check((await connecter(p, email)).statut === 200, `${email.slice(0, 7)} : connecté par code`)
  await api(p, "/v1/profil", "PATCH", { naissance: "2008-03-14", classe: "Terminale", voie: "Générale", fini: true })
}
const seDeconnecterAlEcran = async (p) => {
  await p.goto(`${BASE}/compte`)
  await p.getByRole("button", { name: "Se déconnecter" }).first().click()
  await p.getByRole("button", { name: "Se déconnecter" }).last().click()
  await p.waitForFunction(() => !localStorage.getItem("orientai_history_v2") || localStorage.getItem("orientai_compte_marque_v1") === null)
  await p.waitForTimeout(500)
}

const pages = []
let code = 1
try {
  psql(`CREATE DATABASE ${NOM}`)
  execFileSync("node", ["scripts/comptes/migrer.mjs"], { env: { ...process.env, DATABASE_URL: DB }, stdio: "pipe" })
  lancer(PY, ["scripts/comptes/faux_moteur.py"], MOTEUR_DIR, { PORT: String(portMoteur), PYTHONPATH: ".", ORIENTIA_BILLET: "exige", ORIENTIA_ETAT_DIR: ETAT, ORIENTIA_SIGNALEMENTS_DIR: ETAT, ORIENTIA_API_KEY: "", CLAIRIERE_SITE_URL: BASE, ...SECRETS })
  await attendre(`${MOTEUR}/health`)
  lancer("./node_modules/.bin/next", ["start", "--port", String(portSite)], process.cwd(), {
    ORIENTIA_API_URL: MOTEUR, CLAIRIERE_SUJET_SECRET: "verif-sujet", DATABASE_URL: DB, BETTER_AUTH_SECRET: "verif-better-auth-au-moins-32-octets-ici", BETTER_AUTH_URL: BASE,
    CLAIRIERE_CLE_MAITRESSE: Buffer.alloc(32, 9).toString("base64"), CLAIRIERE_COURRIEL: "affiche", CLAIRIERE_DEV_COURRIELS: "1", ...SECRETS,
  })
  await attendre(`${BASE}/api/health`)

  const A = `eleve-a-${process.pid}@exemple.test`
  const B = `eleve-b-${process.pid}@exemple.test`
  const s = await launchPage({ device: { width: 1280, height: 860 } })
  pages.push(s)
  const p = s.page

  await seConnecter(p, A)
  await poser(p, QUESTION)
  await p.locator(".cq-ordi").getByText("Réponse du faux moteur").first().waitFor({ timeout: 60_000 })
  check(await jusqua(() => enBase(A) === "1"), "A : sa conversation est en base")

  // « Annuler » dans Réglages : un compte connecté n'a pas ce bloc.
  await p.goto(`${BASE}/reglages`)
  await p.waitForSelector('html[data-coquille="prete"]')
  const reglages = p.locator(".cq-ordi")
  await reglages.getByText("Mon compte").first().waitFor({ timeout: 15_000 })
  check((await reglages.getByRole("button", { name: "Effacer l'historique des questions" }).count()) === 0, "Réglages, compte connecté : pas de bouton d'effacement de l'historique")
  check((await reglages.getByRole("button", { name: "Annuler" }).count()) === 0, "Réglages, compte connecté : pas d'Annuler")

  // Le réseau coupé, sur les seuls effacements : A efface tout depuis Mon compte, puis se déconnecte.
  let coupes = 0
  await p.route("**/api/v1/conversations", (r) => {
    if (r.request().method() !== "DELETE") return r.continue()
    coupes++
    return r.abort()
  })
  await p.goto(`${BASE}/compte`)
  await p.getByRole("button", { name: "Effacer", exact: true }).first().click()
  await p.getByRole("button", { name: "Effacer", exact: true }).last().click()
  check(await jusqua(() => coupes > 0), "A efface tout : l'appel part, et le réseau le coupe")
  await p.waitForTimeout(800)
  const attente = await file(p)
  const marqueA = Object.keys(attente ?? {})[0]
  check(marqueA && attente[marqueA].includes("*"), "l'effacement attend dans la file, sous la marque de A")
  check(enBase(A) === "1", "témoin : le serveur n'a rien reçu")

  await seDeconnecterAlEcran(p)
  check(!(await historique(p)).includes("licences"), "déconnexion : l'appareil ne garde plus la conversation")
  check((await file(p))?.[marqueA]?.includes("*"), "déconnexion : la file a survécu")
  await p.unroute("**/api/v1/conversations")

  // B sur le même appareil : le `*` de A ne le touche pas.
  await seConnecter(p, B)
  await poser(p, "Et un BUT informatique ?")
  await p.locator(".cq-ordi").getByText("Réponse du faux moteur").first().waitFor({ timeout: 60_000 })
  check(await jusqua(() => enBase(B) === "1"), "B : sa conversation est en base")
  await p.reload()
  await p.waitForSelector('html[data-coquille="prete"]')
  await p.waitForTimeout(1_500)
  check(enBase(B) === "1", "B : le `*` en attente de A n'a pas effacé B")
  check(enBase(A) === "1", "A : toujours en base, le rejeu attend son retour")
  check((await file(p))?.[marqueA]?.includes("*"), "la file de A est intacte pendant la session de B")
  await seDeconnecterAlEcran(p)

  // A revient : l'effacement passe avant toute relecture.
  await seConnecter(p, A)
  await p.reload()
  await p.waitForSelector('html[data-coquille="prete"]')
  check(await jusqua(() => enBase(A) === "0"), "A revient : le serveur reçoit enfin l'effacement")
  await p.waitForTimeout(1_500)
  check(!(await historique(p)).includes("licences"), "A revient : la conversation effacée n'est pas revenue sur l'appareil")
  check((await file(p)) === null, "la file est vide, et sa clé retirée")
  check(enBase(B) === "1", "témoin : la conversation de B est toujours là, la relecture et la base marchent")

  const graves = s.consoleErrors.filter((e) => !/Failed to load resource|ERR_FAILED/.test(e))
  check(graves.length === 0, `console : ${graves.length ? graves.slice(0, 3).join(" | ") : "0 erreur"}`)
  code = 0
} catch (e) {
  for (const [i, s] of pages.entries()) {
    await s.page.screenshot({ path: `/tmp/claude-1000/comptes-effacements-echec-${i}.png` }).catch(() => {})
    console.error(`page ${i} :`, (await s.page.evaluate(() => document.body.innerText).catch(() => "")).slice(0, 500))
    console.error("console :", JSON.stringify(s.consoleErrors.slice(0, 6)))
  }
  throw e
} finally {
  for (const s of pages) await s.close().catch(() => {})
  for (const c of enfants) c.kill("SIGTERM")
  killPort(portMoteur)
  killPort(portSite)
  try {
    psql(`DROP DATABASE IF EXISTS ${NOM} WITH (FORCE)`)
  } catch {}
}
done()
process.exit(code)
