/**
 * Appareil partagé : un compte ne voit jamais ce que le précédent a laissé. Joué dans Chromium sur un build, sur de vrais comptes, sans vider la base : la session morte est une vraie expiration en base.
 * Vraie session, vrai PostgreSQL, faux moteur. Rien de payant. Mesure du 05/11 : 16 échecs sur un build d'avant #142 (fait à 06:31, avant dd72b45), 32 sur 32 sur #142.
 *   flock -o /tmp/clairiere-lourd.lock sh -c 'CLAIRIERE_COMPTES=on ./node_modules/.bin/next build && node verify/comptes-appareil-partage.verif.mjs'
 */
import { execFileSync, spawn } from "node:child_process"

import { freePort, killPort, launchPage, makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const { check, done } = makeCheck()
const MOTEUR_DIR = process.env.MOTEUR_DIR || "/home/matteo_linux/projets/OrientIA-wt-comptes-serveur"
const PY = process.env.PY || "/home/matteo_linux/projets/OrientIA/.venv/bin/python"
const NOM = `clairiere_verif_${process.pid}`
const DB = `postgres://clairiere:clairiere@localhost:5433/${NOM}`
const portMoteur = await freePort(8941)
const portSite = await freePort(4520)
const MOTEUR = `http://127.0.0.1:${portMoteur}`
const BASE = `http://localhost:${portSite}`
const ETAT = `/tmp/clairiere-verif-partage-${process.pid}`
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
const jusqua = async (f, ms = 20_000) => {
  const fin = Date.now() + ms
  let v = await f()
  while (!v && Date.now() < fin) {
    await new Promise((r) => setTimeout(r, 300))
    v = await f()
  }
  return v
}
const api = (p, chemin, methode = "GET", corps) => p.evaluate(async ([c, m, b]) => {
  const r = await fetch(`/api${c}`, { method: m, headers: b ? { "content-type": "application/json" } : {}, body: b ? JSON.stringify(b) : undefined })
  return { statut: r.status, corps: await r.json().catch(() => null) }
}, [chemin, methode, corps])
const lireCode = async (p, email) => {
  // Par le contexte, pas par la page : elle peut recharger à ce moment-là, et ce rechargement est justement ce qu'on veut voir.
  const corps = await (await p.request.get(`${BASE}/api/dev/courriels?a=${encodeURIComponent(email)}`)).json()
  // Le sujet commence par le code (gabarits.ts).
  return /^(\d{6}) /.exec(corps.courriels[0].sujet)[1]
}
const prete = (p) => p.waitForSelector('html[data-coquille="prete"]')

/** Un compte qui existe et a fini son onboarding, préparé dans son propre navigateur : la connexion à l'écran le mènera droit à l'accueil, sans chargement de page. */
const preparerCompte = async (email) => {
  const s = await launchPage({ device: { width: 1280, height: 860 } })
  await s.page.goto(`${BASE}/`)
  await prete(s.page)
  await api(s.page, "/auth/email-otp/send-verification-otp", "POST", { email, type: "sign-in" })
  const r = await api(s.page, "/auth/sign-in/email-otp", "POST", { email, otp: await lireCode(s.page, email) })
  await api(s.page, "/v1/profil", "PATCH", { naissance: "2008-03-14", classe: "Terminale", voie: "Générale", prenom: "Léa", fini: true })
  await s.close()
  return r.statut === 200
}
/** À l'écran, comme un élève : l'adresse, le code, puis le parcours continue sans chargement de page. */
const connecterAlEcran = async (p, email) => {
  await p.goto(`${BASE}/connexion?retour=%2F`)
  await p.locator("#courriel").fill(email)
  await p.getByRole("button", { name: "Recevoir mon code" }).click()
  await p.waitForURL(/\/code/, { timeout: 20_000 })
  await p.getByLabel("Code à 6 chiffres").fill(await lireCode(p, email))
  await p.waitForURL(`${BASE}/`, { timeout: 30_000 })
  await prete(p)
}
const poserIci = async (p, question) => {
  const z = p.locator(".cq-ordi")
  await z.getByLabel("Votre question").fill(question)
  await z.getByRole("button", { name: "Envoyer" }).click()
  await p.waitForURL(/\/conversation\//)
  await z.getByText("Réponse du faux moteur").first().waitFor({ timeout: 60_000 })
  return new URL(p.url()).pathname.split("/").pop()
}
const barre = (p) => p.locator(".cq-ordi").locator('a[href^="/conversation/"]').evaluateAll((l) => l.map((a) => a.getAttribute("href").split("/").pop()))
const stockage = (p) => lirePage(p, () => JSON.stringify(Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)]))))
/** La page recharge d'elle-même à la mort d'une session : une lecture tombée pendant ce rechargement se refait, elle ne dit rien. */
const lirePage = async (p, f) => {
  for (let i = 0; ; i++) {
    try {
      return await p.evaluate(f)
    } catch (e) {
      if (i >= 10 || !/Execution context was destroyed|navigation/i.test(String(e))) throw e
      await p.waitForLoadState("domcontentloaded").catch(() => {})
    }
  }
}
const historique = (p) => lirePage(p, () => localStorage.getItem("orientai_history_v2") ?? "")
const enBase = (email) => lireBase(`SELECT count(*) FROM conversations c JOIN comptes o ON o.id = c.compte_id WHERE o.email = '${email}'`)
const expirerSession = (email) => lireBase(`UPDATE sessions SET expire_le = now() - interval '1 minute' WHERE compte_id = (SELECT id FROM comptes WHERE email = '${email}') RETURNING 1`)
const deconnecterAlEcran = async (p) => {
  await p.goto(`${BASE}/compte`)
  await p.getByRole("button", { name: "Se déconnecter" }).first().click()
  await p.getByRole("button", { name: "Se déconnecter" }).last().click()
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
    CLAIRIERE_CLE_MAITRESSE: Buffer.alloc(32, 9).toString("base64"), CLAIRIERE_COURRIEL: "affiche", CLAIRIERE_DEV_COURRIELS: "1", CLAIRIERE_CODES_PAR_IP: "200", ...SECRETS,
  })
  await attendre(`${BASE}/api/health`)

  const A = `eleve-a-${process.pid}@exemple.test`
  const B = `eleve-b-${process.pid}@exemple.test`
  const C = `eleve-c-${process.pid}@exemple.test`
  const D = `eleve-d-${process.pid}@exemple.test`
  for (const c of [A, B, C, D]) check(await preparerCompte(c), `${c.slice(0, 7)} : compte prêt`)

  // ---- 1. Déconnexion volontaire, dans le même onglet.
  {
    const s = await launchPage({ device: { width: 1280, height: 860 } })
    pages.push(s)
    const p = s.page
    await connecterAlEcran(p, A)
    const idA = await poserIci(p, "Quelles licences d'informatique près de Lille ?")
    check(await jusqua(() => enBase(A) === "1"), `1. A : sa conversation est en base (${enBase(A)})`)
    await p.goto(`${BASE}/compte`)
    await p.getByRole("button", { name: "Se déconnecter" }).first().waitFor()
    check((await barre(p)).includes(idA), "1. contrôle : la barre de Mon compte montre bien la conversation de A")
    await deconnecterAlEcran(p)
    await p.getByText("À bientôt").first().waitFor({ timeout: 20_000 })
    await p.waitForTimeout(800)
    await p.getByText("À bientôt").first().waitFor({ timeout: 20_000 })
    check(!(await barre(p)).includes(idA), "1. déconnecté : plus rien dans la barre, à côté de « Cet appareil ne garde plus rien »")

    // Sans recharger : le logo, puis une question de visiteur.
    await p.locator(".cq-ordi").locator(".btn-nouvelle").click()
    await p.waitForURL(`${BASE}/`)
    await prete(p)
    check(!(await barre(p)).includes(idA), "1. retour à l'accueil sans chargement : la barre reste vide")
    await poserIci(p, "Et en visiteur, c'est quoi un BUT ?")
    await p.waitForTimeout(500)
    check(!(await historique(p)).includes(idA), "1. une question ensuite ne réécrit pas la conversation de A sur l'appareil")

    // B arrive sur le même appareil, à l'écran.
    await connecterAlEcran(p, B)
    await p.waitForTimeout(1_500)
    check(!(await barre(p)).includes(idA), "1. B connecté : pas de conversation de A dans sa barre")
    await p.reload()
    await prete(p)
    await p.waitForTimeout(1_500)
    check(!(await barre(p)).includes(idA), "1. B après rechargement : toujours rien de A")
    check(enBase(A) === "1", `1. témoin : la conversation de A est restée dans son compte (${enBase(A)})`)
    check(await jusqua(() => enBase(B) !== "0"), `1. témoin : la question du visiteur est bien montée, l'import marche (${enBase(B)})`)
    await p.waitForTimeout(1_000)
    check(enBase(B) === "1", `1. rien de A n'a été importé dans le compte de B (${enBase(B)}, 1 attendue)`)
    await s.close()
    pages.length = 0
  }

  // ---- 2. Session morte sans déconnexion, base intacte.
  {
    const s = await launchPage({ device: { width: 1280, height: 860 } })
    pages.push(s)
    const p = s.page
    await connecterAlEcran(p, C)
    const idC = await poserIci(p, "Quelles écoles d'ingénieurs à Lyon ?")
    check(await jusqua(() => enBase(C) === "1"), `2. C : sa conversation est en base (${enBase(C)})`)
    check((await barre(p)).includes(idC), "2. contrôle : la barre montre la conversation de C")
    check(expirerSession(C).includes("1"), "2. la session de C expire, sans déconnexion et sans vidage")
    await p.goto(`${BASE}/`)
    await prete(p)
    check((await (await p.request.get(`${BASE}/api/v1/moi`)).json()).connecte === false, "2. témoin : le serveur ne reconnaît plus C")
    await jusqua(async () => !(await historique(p)).includes(idC), 5_000)
    await prete(p)
    await p.waitForTimeout(500)
    check(!(await barre(p)).includes(idC), "2. visiteur sur ce navigateur : la conversation de C n'est plus dans la barre")
    check(!(await historique(p)).includes(idC), "2. visiteur : elle n'est plus dans l'historique de l'appareil")
    check(!(await stockage(p)).includes(idC), "2. elle n'est plus nulle part sur l'appareil, aucune clé ne la garde (décision 14331)")

    await connecterAlEcran(p, D)
    await p.waitForTimeout(1_500)
    check(!(await barre(p)).includes(idC), "2. D connecté : pas de conversation de C dans sa barre")
    await p.reload()
    await prete(p)
    await p.waitForTimeout(1_500)
    check(!(await barre(p)).includes(idC), "2. D après rechargement : toujours rien de C")
    check(enBase(D) === "0", `2. rien de C n'a été écrit dans le compte de D (${enBase(D)})`)

    check(expirerSession(D).includes("1"), "2. la session de D expire à son tour")
    await connecterAlEcran(p, C)
    check(await jusqua(async () => (await barre(p)).includes(idC)), "2. C revient : le serveur lui rend sa conversation")
    check(enBase(C) === "1", `2. C : toujours une seule conversation en base (${enBase(C)})`)
    await s.close()
    pages.length = 0
  }

  // ---- 3. Réglages sans compte : « Tout effacer sur cet appareil », la page de main depuis Matteo 14370.
  {
    const s = await launchPage({ device: { width: 1280, height: 860 } })
    pages.push(s)
    const p = s.page
    await p.goto(`${BASE}/`)
    await prete(p)
    const idV = await poserIci(p, "C'est quoi une licence pro ?")
    await p.goto(`${BASE}/reglages`)
    await prete(p)
    const z = p.locator(".cq-ordi")
    await z.getByText("Tout effacer sur cet appareil").first().waitFor({ timeout: 15_000 })
    check((await barre(p)).includes(idV), "3. contrôle : la barre montre la question du visiteur")
    await z.getByRole("button", { name: "Tout effacer sur cet appareil" }).first().click()
    await z.getByRole("button", { name: "Tout effacer", exact: true }).first().click()
    await p.waitForTimeout(1500)
    await prete(p)
    await z.getByText("Tout effacer sur cet appareil").first().waitFor({ timeout: 20_000 })
    check(!(await barre(p)).includes(idV), "3. Tout effacer : la barre est vide")
    check(!(await historique(p)).includes(idV), "3. Tout effacer : l'historique de l'appareil aussi")
    await z.locator(".btn-nouvelle").click()
    await p.waitForURL(`${BASE}/`)
    await prete(p)
    check(!(await barre(p)).includes(idV), "3. retour à l'accueil sans chargement : rien ne revient")
    const graves = s.consoleErrors.filter((e) => !/Failed to load resource|ERR_FAILED/.test(e))
    check(graves.length === 0, `console : ${graves.length ? graves.slice(0, 3).join(" | ") : "0 erreur"}`)
  }
  code = 0
} catch (e) {
  for (const [i, s] of pages.entries()) {
    await s.page.screenshot({ path: `/tmp/claude-1000/comptes-partage-echec-${i}.png` }).catch(() => {})
    console.error(`page ${i} (${s.page.url()}) :`, (await s.page.evaluate(() => document.body.innerText).catch(() => "")).slice(0, 500))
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
