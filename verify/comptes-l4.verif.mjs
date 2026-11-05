/**
 * L4 du chantier comptes, joué dans Chromium sur un build, sur deux appareils : une conversation normale suit le compte et n'est jamais en clair en base, une conversation de détresse reste sur son appareil.
 * Vraie session, vrai PostgreSQL, vrai serveur du moteur (filtre et cerveau doublés), vrai avis signé. Aucun appel payant.
 *   flock -o /tmp/clairiere-lourd.lock sh -c 'CLAIRIERE_COMPTES=on ./node_modules/.bin/next build && node verify/comptes-l4.verif.mjs'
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
const ETAT = `/tmp/clairiere-verif-l4-${process.pid}`
const SECRETS = { CLAIRIERE_BILLET_SECRET: "verif-billet", CLAIRIERE_AVIS_SECRET: "verif-avis" }
const QUESTION = "Quelles licences d'informatique près de Lille ?"
const DETRESSE = "faux:mal_etre je me sens nul, une autre licence ?"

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

const pages = []
let code = 1
try {
  psql(`CREATE DATABASE ${NOM}`)
  execFileSync("node", ["scripts/comptes/migrer.mjs"], { env: { ...process.env, DATABASE_URL: DB }, stdio: "pipe" })
  lancer(PY, ["scripts/comptes/faux_moteur.py"], MOTEUR_DIR, { PORT: String(portMoteur), PYTHONPATH: ".", ORIENTIA_BILLET: "exige", ORIENTIA_ETAT_DIR: ETAT, ORIENTIA_SIGNALEMENTS_DIR: ETAT, CLAIRIERE_SITE_URL: BASE, ...SECRETS })
  await attendre(`${MOTEUR}/health`)
  lancer("./node_modules/.bin/next", ["start", "--port", String(portSite)], process.cwd(), {
    ORIENTIA_API_URL: MOTEUR, CLAIRIERE_SUJET_SECRET: "verif-sujet", DATABASE_URL: DB, BETTER_AUTH_SECRET: "verif-better-auth-au-moins-32-octets-ici", BETTER_AUTH_URL: BASE,
    CLAIRIERE_CLE_MAITRESSE: Buffer.alloc(32, 9).toString("base64"), CLAIRIERE_COURRIEL: "affiche", CLAIRIERE_DEV_COURRIELS: "1", ...SECRETS,
  })
  await attendre(`${BASE}/api/health`)

  const email = `verif-l4-${process.pid}@exemple.test`
  const a = await launchPage({ device: { width: 1280, height: 860 } })
  pages.push(a)
  check((await connecter(a.page, email)).statut === 200, "appareil 1 : connecté par code")
  await api(a.page, "/v1/profil", "PATCH", { naissance: "2008-03-14", classe: "Terminale", voie: "Générale", fini: true })

  // 1. Une conversation normale monte, chiffrée.
  await poser(a.page, QUESTION)
  await a.page.locator(".cq-ordi").getByText("Réponse du faux moteur").first().waitFor({ timeout: 60_000 })
  check(await jusqua(() => lireBase("SELECT count(*) FROM conversations") === "1"), "la conversation normale est en base")
  const brut = lireBase("SELECT donnees_chiffrees FROM conversations")
  check(brut.startsWith("v1.") && !brut.includes("licences") && !brut.includes("Lille"), "chiffrée : la question ne se lit pas dans la table")

  // 2. Une conversation de détresse reste sur l'appareil. Le tour est soldé sensible, rien ne monte, et l'appareil la garde.
  await poser(a.page, DETRESSE)
  await a.page.locator(".cq-ordi").getByText(/Besoin d'en parler/).first().waitFor({ timeout: 30_000 })
  check(await jusqua(() => lireBase("SELECT count(*) FROM conversations_sensibles") === "1"), "l'avis du moteur l'a marquée sensible")
  await a.page.waitForTimeout(4_000)
  check(lireBase("SELECT count(*) FROM conversations") === "1", "la conversation de détresse n'est pas en base")
  await a.page.reload()
  await a.page.waitForSelector('html[data-coquille="prete"]')
  await a.page.waitForTimeout(1_500)
  check(await a.page.evaluate((d) => localStorage.getItem("orientai_history_v2").includes(d), "je me sens nul"), "elle reste sur l'appareil, après rechargement")
  const texteBarre = await a.page.locator(".cq-ordi").innerText()
  check(!/ne sera pas|reste sur l'appareil|non synchronis/i.test(texteBarre), "rien ne le dit à l'écran (décision de Matteo)")

  // 3. Une conversation normale qui devient sensible disparaît du serveur.
  await poser(a.page, "Et un BUT informatique ?")
  await a.page.locator(".cq-ordi").getByText("Réponse du faux moteur").first().waitFor({ timeout: 60_000 })
  check(await jusqua(() => lireBase("SELECT count(*) FROM conversations") === "2"), "une seconde conversation normale monte")
  await a.page.locator(".cq-ordi textarea").last().fill(DETRESSE)
  await a.page.locator(".cq-ordi").getByRole("button", { name: "Envoyer" }).click()
  check(await jusqua(() => lireBase("SELECT count(*) FROM conversations") === "1"), "elle devient sensible : toute la conversation quitte le serveur")

  // 4. L'autre appareil retrouve le normal, jamais la détresse.
  const b = await launchPage({ device: { width: 1280, height: 860 } })
  pages.push(b)
  check((await connecter(b.page, email)).statut === 200, "appareil 2 : connecté au même compte")
  await b.page.reload()
  await b.page.waitForSelector('html[data-coquille="prete"]')
  const historique = () => b.page.evaluate(() => localStorage.getItem("orientai_history_v2") ?? "")
  let h = ""
  for (let i = 0; i < 30 && !h.includes("licences"); i++) {
    await b.page.waitForTimeout(500)
    h = await historique()
  }
  check(h.includes("licences"), "appareil 2 : la conversation normale est là")
  check(!h.includes("me sens nul"), "appareil 2 : la détresse n'y est pas")
  await b.page.screenshot({ path: "verify/captures/comptes-l4-appareil2.png" })

  // 5. Effacer : plus rien sur le serveur.
  check((await api(b.page, "/v1/conversations", "DELETE")).corps.effacees === 1, "effacer les conversations")
  check(lireBase("SELECT count(*) FROM conversations") === "0", "base vide de ces conversations")
  // Les clés sensibles restent, c'est voulu (revue du 05/11) : les effacer rouvrirait l'écriture depuis un appareil en retard. Elles ne relient à personne : ni colonne de compte, ni id.
  check(lireBase("SELECT count(*) FROM conversations_sensibles") === "2", "les clés opaques restent, pour refuser un appareil en retard")
  check(lireBase("SELECT string_agg(column_name, ',' ORDER BY column_name) FROM information_schema.columns WHERE table_name = 'conversations_sensibles'") === "cle,depuis", "elles ne portent ni compte ni conversation")
  const suppr = await api(b.page, "/v1/compte", "DELETE")
  check(suppr.statut === 200 && lireBase("SELECT count(*) FROM comptes") === "0" && lireBase("SELECT count(*) FROM cles_comptes") === "0", "compte et clé supprimés")

  const graves = [...a.consoleErrors, ...b.consoleErrors].filter((e) => !/Failed to load resource/.test(e))
  check(graves.length === 0, `console : ${graves.length ? graves.slice(0, 3).join(" | ") : "0 erreur"}`)
  code = 0
} catch (e) {
  for (const [i, s] of pages.entries()) {
    await s.page.screenshot({ path: `verify/captures/comptes-l4-echec-${i}.png` }).catch(() => {})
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
