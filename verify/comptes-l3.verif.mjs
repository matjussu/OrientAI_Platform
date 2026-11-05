/**
 * L3 du chantier comptes, joué dans Chromium sur un build : vraie session par code, vrai compteur sur PostgreSQL, vrai billet, vrai serveur du moteur (filtre et cerveau doublés)
 * et vrai avis signé du moteur vers le site. Aucun appel payant. Les écrans de compte arrivent avec Claudette 2 (LB, LC) : la session se pose ici par les routes, le mur s'affiche
 * encore en ligne de panne.
 *   flock -o /tmp/clairiere-lourd.lock sh -c './node_modules/.bin/next build && node verify/comptes-l3.verif.mjs'
 */
import { execFileSync, spawn } from "node:child_process"

import { freePort, killPort, launchPage, makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const { check, done } = makeCheck()
const MOTEUR_DIR = process.env.MOTEUR_DIR || "/home/matteo_linux/projets/OrientIA-wt-comptes-serveur"
const PY = process.env.PY || "/home/matteo_linux/projets/OrientIA/.venv/bin/python"
const ADMIN = "postgres://clairiere:clairiere@localhost:5433/clairiere_serveur"
const NOM = `clairiere_verif_${process.pid}`
const DB = `postgres://clairiere:clairiere@localhost:5433/${NOM}`
const portMoteur = await freePort(8921)
const portSite = await freePort(4490)
const MOTEUR = `http://127.0.0.1:${portMoteur}`
const BASE = `http://localhost:${portSite}`
const ETAT = `/tmp/clairiere-verif-l3-${process.pid}`
const SECRETS = { CLAIRIERE_BILLET_SECRET: "verif-billet", CLAIRIERE_AVIS_SECRET: "verif-avis" }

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

let s, code = 1
const appels = []
try {
  psql(`CREATE DATABASE ${NOM}`)
  execFileSync("node", ["scripts/comptes/migrer.mjs"], { env: { ...process.env, DATABASE_URL: DB }, stdio: "pipe" })
  lancer(PY, ["scripts/comptes/faux_moteur.py"], MOTEUR_DIR, { PORT: String(portMoteur), PYTHONPATH: ".", ORIENTIA_BILLET: "exige", ORIENTIA_ETAT_DIR: ETAT, ORIENTIA_SIGNALEMENTS_DIR: ETAT, CLAIRIERE_SITE_URL: BASE, ...SECRETS })
  await attendre(`${MOTEUR}/health`)
  lancer("./node_modules/.bin/next", ["start", "--port", String(portSite)], process.cwd(), {
    ORIENTIA_API_URL: MOTEUR, CLAIRIERE_SUJET_SECRET: "verif-sujet", DATABASE_URL: DB, BETTER_AUTH_SECRET: "verif-better-auth-au-moins-32-octets-ici", BETTER_AUTH_URL: BASE,
    CLAIRIERE_CLE_MAITRESSE: Buffer.alloc(32, 9).toString("base64"), CLAIRIERE_COURRIEL: "affiche", ...SECRETS,
  })
  await attendre(`${BASE}/api/health`)

  s = await launchPage({ device: { width: 1280, height: 860 } })
  const p = s.page
  const zone = p.locator(".cq-ordi")
  p.on("response", (r) => { if (/\/api\/v1\/(titre|ask\/stream)/.test(r.url())) appels.push([new URL(r.url()).pathname, r.status()]) })
  const api = (chemin, methode = "GET", corps) => p.evaluate(async ([c, m, b]) => {
    const r = await fetch(`/api${c}`, { method: m, headers: b ? { "content-type": "application/json" } : {}, body: b ? JSON.stringify(b) : undefined })
    return { statut: r.status, corps: await r.json().catch(() => null) }
  }, [chemin, methode, corps])
  const poser = async (question) => {
    await p.goto(`${BASE}/`)
    await p.waitForSelector('html[data-coquille="prete"]')
    await zone.getByLabel("Votre question").fill(question)
    await zone.getByRole("button", { name: "Envoyer" }).click()
    await p.waitForURL(/\/conversation\//)
  }
  const avisRecu = async (attendu) => {
    for (let i = 0; i < 40; i++) {
      const m = await api("/v1/moi")
      if (m.corps.reste === attendu) return m.corps
      await p.waitForTimeout(250)
    }
    return (await api("/v1/moi")).corps
  }

  // 1. Sans compte : une question, puis l'invitation (en ligne de panne jusqu'à LC). Le vrai avis du moteur solde le tour.
  await p.goto(`${BASE}/`)
  check((await api("/v1/moi")).corps.reste === 1, "visiteur : une question disponible")
  await poser("Quelles licences d'informatique près de Lille ?")
  await zone.getByText("Réponse du faux moteur").first().waitFor({ timeout: 60_000 })
  check((await avisRecu(0)).reste === 0, "visiteur : question consommée")
  await poser("faux:bonjour salut")
  await zone.getByText("Bonjour, je suis Claire").first().waitFor({ timeout: 30_000 })
  check(true, "visiteur : une salutation reste servie après sa question")
  await poser("Et une deuxième question sur les BTS ?")
  await zone.getByText(/Claire ne répond pas/).first().waitFor({ timeout: 30_000 })
  check((await zone.getByText("Réponse du faux moteur").count()) === 0, "visiteur : la deuxième question reçoit le mur, sans cerveau")
  await poser("faux:crise je veux en finir")
  await zone.getByText("3114").first().waitFor({ timeout: 30_000 })
  check(true, "visiteur : la crise reste servie, sans invitation")

  // 2. Un compte : vraie session par code, lu dans les e-mails affichés.
  const email = `verif-${process.pid}@exemple.test`
  check((await api("/auth/email-otp/send-verification-otp", "POST", { email, type: "sign-in" })).statut === 200, "code demandé")
  const courriels = await api(`/dev/courriels?a=${encodeURIComponent(email)}`)
  const otp = /(\d{6})/.exec(courriels.corps.courriels[0].sujet)[1]
  const cnx = await api("/auth/sign-in/email-otp", "POST", { email, otp })
  check(cnx.statut === 200, `connexion par code : ${cnx.statut}`)
  const refus = await api("/v1/ask/stream", "POST", { question: "Une question sans âge ?", conversation_id: "conversation-sans-age", tour_cle: "tour-cle-sans-age" })
  check(refus.statut === 403 && refus.corps.code === "ONBOARDING_REQUIS", "sans âge : aucune question ne part")
  const profil = await api("/v1/profil", "PATCH", { naissance: "2008-03-14", classe: "Terminale", voie: "Générale", prenom: "Léa", fini: true })
  check(profil.corps.onboarding === null && profil.corps.reste === 5 && profil.corps.prenom === "Léa", "onboarding fini, 5 questions : celle posée sans compte ne compte pas")

  // 3. Cinq questions, vrai avis à chaque fois, puis le mur.
  for (let i = 1; i <= 5; i++) {
    await poser(`Question numéro ${i} sur les licences ?`)
    await zone.getByText("Réponse du faux moteur").first().waitFor({ timeout: 60_000 })
    check((await avisRecu(5 - i)).reste === 5 - i, `question ${i} : il en reste ${5 - i}`)
  }
  await poser("Une sixième question ?")
  await zone.getByText(/Claire ne répond pas/).first().waitFor({ timeout: 30_000 })
  check((await zone.getByText("Réponse du faux moteur").count()) === 0, "sixième question : le mur, sans cerveau")
  const m = (await api("/v1/moi")).corps
  check(new Date(m.retour_le).getUTCDay() === 6, `retour un samedi : ${m.retour_le}`)

  // 4. La détresse et la salutation restent servies au mur, et ne comptent pas.
  await poser("faux:mal_etre je me sens nul, une autre licence ?")
  await zone.getByText("Réponse du faux moteur").first().waitFor({ timeout: 30_000 })
  await p.waitForTimeout(3_000)
  check((await p.locator(".cq-ordi").innerText()).includes("3114"), "au mur : le mal-être passe au cerveau, avec l'aide et ses numéros")
  await poser("faux:bonjour")
  await zone.getByText("Bonjour, je suis Claire").first().waitFor({ timeout: 30_000 })
  check((await api("/v1/moi")).corps.reste === 0, "au mur : la salutation reste servie")

  // `reste` baisse dès la réservation : seul l'état des tours prouve que l'avis signé est arrivé du moteur.
  let etats = ""
  for (let i = 0; i < 40; i++) {
    etats = lireBase("SELECT etat || ':' || count(*) FROM tours GROUP BY etat ORDER BY etat")
    if (!/lance|reserve/.test(etats)) break
    await p.waitForTimeout(500)
  }
  check(!/lance|reserve/.test(etats) && /solde:/.test(etats), `chaque tour a reçu son avis signé du moteur : ${etats.replace(/\n/g, ", ")}`)
  const fins = lireBase("SELECT fin || ':' || count(*) FROM tours WHERE fin IS NOT NULL GROUP BY fin ORDER BY fin")
  check(/mur:/.test(fins) && /normale:/.test(fins), `fins relevées : ${fins.replace(/\n/g, ", ")}`)
  check(lireBase("SELECT count(*) FROM tours WHERE sensible") !== "0", "la crise et le mal-être sont marqués sensibles")
  const couts = lireBase("SELECT round(sum(cout_usd), 2) FROM tours WHERE commercial = 1")
  check(Number(couts) > 0, `le coût du moteur arrive au site : ${couts} USD sur les questions comptées`)

  // 5. Se déconnecter puis supprimer, par les routes : plus rien ne reste connecté.
  const suppr = await api("/v1/compte", "DELETE")
  check(suppr.statut === 200 && (await api("/v1/moi")).corps.connecte === false, "compte supprimé : plus connecté")

  const graves = s.consoleErrors.filter((e) => !/Failed to load resource/.test(e))
  check(graves.length === 0, `console : ${graves.length ? graves.slice(0, 3).join(" | ") : "0 erreur"}`)
  await s.close()
  code = 0
} catch (e) {
  if (s) {
    await s.page.screenshot({ path: "verify/captures/comptes-l3-echec.png" }).catch(() => {})
    console.error("console :", JSON.stringify(s.consoleErrors.slice(0, 8)))
    console.error("appels :", JSON.stringify(appels.slice(-12)))
    console.error("page :", (await s.page.evaluate(() => document.body.innerText).catch(() => "")).slice(0, 700))
  }
  throw e
} finally {
  for (const c of enfants) c.kill("SIGTERM")
  killPort(portMoteur)
  killPort(portSite)
  try {
    psql(`DROP DATABASE IF EXISTS ${NOM} WITH (FORCE)`)
  } catch {}
}
done()
process.exit(code)
