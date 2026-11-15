/**
 * Ce que l'élève voit en prod, mémoire éteinte (ordre 2026-11-14-1855, préparation de la mise en prod, Jarvis 15/11) : build de la tête de
 * #186, `CLAIRIERE_MEMOIRE` et `CLAIRIERE_MEMOIRE_SECRET` absentes (comme Vercel Production, relevé du 15/11), migration 0014 jouée
 * (comme la base de prod, docs/memoire/reference/prod/releve-apres-0014.txt). Vrai PostgreSQL, vraie session, moteur doublé, aucun appel payant.
 * Lancer depuis la racine, sous le verrou : `env -u CLAIRIERE_MEMOIRE -u CLAIRIERE_MEMOIRE_SECRET CLAIRIERE_COMPTES=on next build`, puis
 *   `env -u CLAIRIERE_MEMOIRE -u CLAIRIERE_MEMOIRE_SECRET node verify/memoire-eteinte.verif.mjs`.
 */
import { execFileSync, spawn } from "node:child_process"
import { createHmac } from "node:crypto"
import { mkdirSync, readFileSync } from "node:fs"
import { createServer } from "node:http"
import { join } from "node:path"

import { freePort, killPort, launchPage, makeCheck, settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const { check, done } = makeCheck()
const NOM = `clairiere_eteinte_${process.pid}`
const DB = `postgres://clairiere:clairiere@localhost:5433/${NOM}`
const portSite = await freePort(4590)
const portMoteur = await freePort(4690)
const BASE = `http://localhost:${portSite}`
const CAPTURES = process.env.CAPTURES || `/tmp/clairiere-eteinte-${process.pid}`
mkdirSync(CAPTURES, { recursive: true })
const SECRETS = { avis: "verif-avis", billet: "verif-billet", sujet: "verif-sujet" }
const FICHE = JSON.parse(readFileSync("src/lib/api/__fixtures__/fiches_reelles.json", "utf8")).fiches.find((f) => f.id === "psup:5482")

const psql = (sql) => execFileSync("docker", ["exec", "clairiere-dev", "psql", "-U", "clairiere", "-d", "postgres", "-c", sql], { stdio: "pipe" })
const base = (sql) => execFileSync("docker", ["exec", "clairiere-dev", "psql", "-U", "clairiere", "-d", NOM, "-Atc", sql], { encoding: "utf8" }).trim().split("\n")[0]
const enfants = []
const pages = []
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
const api = (p, chemin, methode = "GET", corps) => p.evaluate(async ([c, m, b]) => {
  const r = await fetch(`/api${c}`, { method: m, headers: b ? { "content-type": "application/json" } : {}, body: b ? JSON.stringify(b) : undefined })
  return { statut: r.status, corps: await r.json().catch(() => null) }
}, [chemin, methode, corps])
const signer = (corps, secret) => {
  const t = Math.floor(Date.now() / 1000)
  return `t=${t},v1=${createHmac("sha256", secret).update(`${t}.${corps}`).digest("hex")}`
}

// Le moteur doublé : il note le corps reçu (le site envoie-t-il un bloc `memoire` ?) et rend `done.memoire` quand on le lui demande.
const recus = []
let prochaineMemoire = null
const moteur = createServer((req, res) => {
  let corps = ""
  req.on("data", (d) => (corps += d))
  req.on("end", () => {
    const u = new URL(req.url, "http://x")
    if (u.pathname === "/v2/fiches") {
      const ids = (u.searchParams.get("ids") ?? "").split(",")
      res.writeHead(200, { "content-type": "application/json" })
      return res.end(JSON.stringify({ fiches: ids.includes(FICHE.id) ? [FICHE] : [], inconnus: ids.filter((i) => i !== FICHE.id) }))
    }
    if (u.pathname === "/v2/answer/stream") {
      const billet = req.headers["x-clairiere-billet"]
      const tour_id = JSON.parse(Buffer.from(String(billet).split(".")[1], "base64url").toString("utf8")).tour_id
      recus.push({ tour_id, corps: JSON.parse(corps) })
      res.writeHead(200, { "content-type": "text/event-stream" })
      const ev = (x) => res.write(`data: ${JSON.stringify(x)}\n\n`)
      ev({ type: "formations", blocs: [{ plateforme: "parcoursup", forme: "liste", groupe_par_etablissement: false, formations: [{ id: FICHE.id, espace: "parcoursup", nom: FICHE.nom, chiffres: [] }] }], tableaux_remplaces: [] })
      ev({ type: "token", content: "Voici quelques pistes pour ton projet." })
      ev({ type: "done", latency_ms: 10, tour_id, ...(prochaineMemoire ? { memoire: prochaineMemoire } : {}) })
      return res.end()
    }
    res.writeHead(404).end()
  })
})
await new Promise((r) => moteur.listen(portMoteur, "127.0.0.1", r))

async function eleve(p, email) {
  if (p.url().startsWith(BASE)) await api(p, "/auth/sign-out", "POST", {})
  await p.goto(`${BASE}/`)
  await p.waitForSelector('html[data-coquille="prete"]')
  await api(p, "/auth/email-otp/send-verification-otp", "POST", { email, type: "sign-in" })
  const { corps } = await api(p, `/dev/courriels?a=${encodeURIComponent(email)}`)
  const r = await api(p, "/auth/sign-in/email-otp", "POST", { email, otp: /(\d{6})/.exec(corps.courriels[0].sujet)[1] })
  check(r.statut === 200, `${email} : connecté par code`)
  for (const champs of [{ naissance: "2008-03-14" }, { classe: "Terminale", voie: "Générale" }, { prenom: "Léa", fini: true }]) await api(p, "/v1/profil", "PATCH", champs)
}
async function capture(p, nom, cible) {
  await settle(p)
  const chemin = join(CAPTURES, `${nom}.png`)
  if (cible) await cible.screenshot({ path: chemin })
  else await p.screenshot({ path: chemin })
}

let code = 1
try {
  check(!process.env.CLAIRIERE_MEMOIRE && !process.env.CLAIRIERE_MEMOIRE_SECRET, "décor : CLAIRIERE_MEMOIRE et CLAIRIERE_MEMOIRE_SECRET absentes de l'environnement")
  psql(`CREATE DATABASE ${NOM}`)
  execFileSync("node", ["scripts/comptes/migrer.mjs"], { env: { ...process.env, DATABASE_URL: DB }, stdio: "pipe" })
  check(base("SELECT to_regclass('memoires') IS NOT NULL") === "t", "décor : migration 0014 jouée, comme en prod")
  const env = {
    ...process.env, DATABASE_URL: DB, CLAIRIERE_COMPTES: "on", BETTER_AUTH_SECRET: "verif-better-auth-au-moins-32-octets-ici", BETTER_AUTH_URL: BASE,
    CLAIRIERE_CLE_MAITRESSE: Buffer.alloc(32, 9).toString("base64"), CLAIRIERE_COURRIEL: "affiche", CLAIRIERE_DEV_COURRIELS: "1",
    CLAIRIERE_SUJET_SECRET: SECRETS.sujet, CLAIRIERE_BILLET_SECRET: SECRETS.billet, CLAIRIERE_AVIS_SECRET: SECRETS.avis,
    ORIENTIA_API_URL: `http://127.0.0.1:${portMoteur}`, CLAIRIERE_ALERTE_EMAIL: "matteo@exemple.test",
  }
  delete env.CLAIRIERE_MEMOIRE
  delete env.CLAIRIERE_MEMOIRE_SECRET
  const site = spawn("./node_modules/.bin/next", ["start", "--port", String(portSite)], { env, stdio: ["ignore", "pipe", "pipe"] })
  for (const f of [site.stdout, site.stderr]) f.on("data", (d) => { if (process.env.VERBEUX) process.stderr.write(d) })
  enfants.push(site)
  await attendre(`${BASE}/api/health`)

  for (const [cote, appareil, zone] of [["ordi", { width: 1440, height: 900 }, '[data-compte="ordi"]'], ["tel", "mobile", '[data-compte="tel"]']]) {
    // Une formation déjà enregistrée sur l'appareil : la liste doit rester locale, sans question de reprise.
    const s = await launchPage({ device: appareil, initStorage: { orientai_possibilites_v1: JSON.stringify({ version: 1, items: [{ id: "psup:32042", ajoute_le: "2026-11-01T10:00:00.000Z", maj_le: "2026-11-01T10:00:00.000Z", instantane: { nom: "Licence Informatique", espace: "parcoursup" } }] }) } })
    pages.push(s)
    const p = s.page
    const appels = []
    p.on("request", (r) => { const u = new URL(r.url()).pathname; if (u.startsWith("/api/v1/memoire") || u.startsWith("/api/v1/liste")) appels.push(`${r.method()} ${u}`) })
    await eleve(p, `eteinte-${cote}-${process.pid}@exemple.test`)

    // ─── Routes : fermées. ───
    for (const [m, c] of [["GET", "/v1/memoire"], ["POST", "/v1/memoire/gestes"], ["POST", "/v1/memoire/oublier"], ["POST", "/v1/memoire/reponse"], ["GET", "/v1/liste"], ["POST", "/v1/liste/gestes"], ["POST", "/v1/liste/import"]]) {
      const r = await api(p, c, m, m === "POST" ? {} : undefined)
      check(r.statut === 404, `${cote} : ${m} ${c} -> 404 (${r.statut})`)
    }
    const inter = await api(p, "/v1/profil", "PATCH", { memoire: false })
    check(inter.statut === 400, `${cote} : l'interrupteur (PATCH profil memoire) refusé, 400 (${inter.statut})`)
    const moi = (await api(p, "/v1/moi")).corps
    check(moi.memoire_allumee === null && moi.liste_compte === false, `${cote} : /moi, memoire_allumee null, liste_compte false (${moi.memoire_allumee}, ${moi.liste_compte})`)

    // ─── Mon compte : pas de bloc. ───
    await p.goto(`${BASE}/compte`)
    const z = p.locator(zone)
    await z.getByRole("heading", { name: /^VOUS/ }).first().waitFor({ timeout: 30_000 })
    await settle(p)
    check((await z.locator('section[aria-labelledby="g-mem"]').count()) === 0, `${cote} : Mon compte, aucun bloc mémoire`)
    check((await z.getByRole("switch", { name: "Mémoire de Claire" }).count()) === 0, `${cote} : Mon compte, aucun interrupteur « Mémoire de Claire »`)
    const texte = await z.textContent()
    check(!/CE QUE CLAIRE|Mémoire de Claire|Consulter et modifier|informations? enregistrée/.test(texte), `${cote} : Mon compte, aucun texte de la mémoire`)
    const titres = (await z.locator("h2").allTextContents()).map((t) => t.trim().split(" ")[0])
    await capture(p, `${cote}-1-mon-compte-eteinte`)
    // Témoin positif : la même page, la lecture de la mémoire interceptée en vue allumée, montre le bloc. Le contrôle ci-dessus sait le voir.
    await p.route("**/api/v1/memoire", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ allumee: true, rubriques: [], resumes: [], changements: [], retenus: 0, recents: 0, annee_differe: false }) }))
    await p.goto(`${BASE}/compte`)
    await z.locator('section[aria-labelledby="g-mem"]').waitFor({ timeout: 30_000 }).catch(() => {})
    check((await z.locator('section[aria-labelledby="g-mem"]').count()) === 1, `${cote} : témoin, une vue allumée interceptée fait paraître le bloc`)
    await p.unroute("**/api/v1/memoire")
    check(titres.length > 0, `${cote} : titres de Mon compte, mémoire éteinte : ${titres.join(", ")}`)

    // ─── Ma liste : locale, sans question de reprise ni « Ajoutée par Claire ». ───
    await p.goto(`${BASE}/mes-possibilites`)
    await p.getByText("Licence Informatique").filter({ visible: true }).first().waitFor({ timeout: 30_000 })
    await settle(p)
    const page = await p.locator("body").textContent()
    check(!page.includes("enregistrée sur cet appareil") && !page.includes("Ajoutée par Claire"), `${cote} : Mes possibilités, la formation de l'appareil, ni question de reprise ni « Ajoutée par Claire »`)
    await capture(p, `${cote}-2-ma-liste-eteinte`)

    // ─── Sous la réponse : le site n'envoie aucun bloc ; un moteur muet ne fait rien paraître. ───
    prochaineMemoire = null
    await p.goto(`${BASE}/`)
    const q = p.getByRole("textbox", { name: "Votre question" }).filter({ visible: true }).first()
    await q.fill("Quelles formations à Bordeaux ?")
    await q.press("Enter")
    await p.waitForURL(/\/conversation\//)
    await p.getByText("Voici quelques pistes").filter({ visible: true }).first().waitFor({ timeout: 30_000 })
    await settle(p)
    const dernier = recus.at(-1)
    check(dernier && !("memoire" in dernier.corps), `${cote} : le site n'envoie aucun bloc \`memoire\` au moteur (clés : ${dernier ? Object.keys(dernier.corps).join(",") : "rien reçu"})`)
    check((await p.getByLabel("Ce que Claire a noté").count()) === 0, `${cote} : sous la réponse, rien (moteur sans done.memoire)`)
    await capture(p, `${cote}-3-reponse-eteinte`)

    // ─── Constat : si le moteur rendait quand même done.memoire (contrat M-F1 : il ne le fait pas sans bloc), le site l'afficherait. ───
    prochaineMemoire = { v: 1, lue: true, blocs_ecartes: [], a_change: false, liste_ajouts: [], liste_retraits: [], propositions: [{ n: 1, champ: "commune", type: "modif", valeur: "Bordeaux", avant: "Paris" }] }
    await p.goto(`${BASE}/`)
    await q.fill("Et à Paris ?")
    await q.press("Enter")
    await p.waitForURL(/\/conversation\//)
    await p.getByText("Voici quelques pistes").filter({ visible: true }).first().waitFor({ timeout: 30_000 })
    const sous = p.getByLabel("Ce que Claire a noté").filter({ visible: true }).first()
    // Témoin du contrôle : la même réponse, `/moi` intercepté en mémoire ouverte, fait paraître les boutons (le contrôle sait les voir).
    const parait = await sous.waitFor({ timeout: 8_000 }).then(() => true, () => false)
    console.log(`CONSTAT ${cote} : moteur qui rendrait done.memoire sans bloc -> boutons ${parait ? "AFFICHÉS" : "absents"}`)
    check(!parait, `${cote} : moteur qui rendrait done.memoire malgré tout : aucun bouton (garde du site)`)
    if (parait) {
      await capture(p, `${cote}-4-constat-boutons-sans-garde-site`, sous)
      await sous.getByRole("button", { name: "Confirmer" }).first().click()
      const fin = await sous.getByText(/Modification impossible|n'est plus disponible|Profil mis à jour/).first().textContent({ timeout: 30_000 }).catch(() => "rien")
      console.log(`CONSTAT ${cote} : Confirmer -> « ${fin} »`)
      await capture(p, `${cote}-5-constat-apres-confirmer`, sous)
    }
    await p.route("**/api/v1/moi", async (r) => { const rep = await r.fetch(); const m = await rep.json(); await r.fulfill({ response: rep, json: { ...m, memoire_allumee: true } }) })
    await p.goto(`${BASE}/`)
    await q.fill("Et à Lyon ?")
    await q.press("Enter")
    await p.waitForURL(/\/conversation\//)
    const temoinSous = await sous.waitFor({ timeout: 30_000 }).then(() => true, () => false)
    check(temoinSous, `${cote} : témoin, /moi intercepté en mémoire ouverte, les boutons paraissent`)
    await p.unroute("**/api/v1/moi")
    prochaineMemoire = null

    // ─── L'envoi signé du moteur : refusé sans secret. ───
    const corpsEnvoi = JSON.stringify({ v: 1, tour_id: dernier.tour_id, le: new Date().toISOString(), depart: "memoire", profil: {}, changements: [], propositions: [], ecartes: [], liste: { ajouts: [], retraits: [] } })
    const st = (await fetch(`${BASE}/api/v1/moteur/memoire`, { method: "POST", headers: { "content-type": "application/json", "x-clairiere-copie": signer(corpsEnvoi, "nimporte") }, body: corpsEnvoi })).status
    check(st === 401, `${cote} : envoi signé du moteur refusé, 401 (${st})`)

    // ─── L'export : ce qu'il porte de la mémoire. ───
    const ex = (await api(p, "/v1/donnees/export")).corps
    const cles = Object.keys(ex ?? {})
    check(!("memoire" in ex) && !("ma_liste" in ex) && !("reprises" in ex) && "conversations" in ex, `${cote} : export, aucune clé de la mémoire (${cles.join(",")})`)
    console.log(`CONSTAT ${cote} : export, clés : ${cles.join(", ")} ; memoire = ${JSON.stringify(ex?.memoire)} ; ma_liste = ${JSON.stringify(ex?.ma_liste)} ; reprises = ${JSON.stringify(ex?.reprises)}`)

    // ─── Le lien d'un e-mail de rappel : la question écrite d'avance, rien d'envoyé. ───
    await p.goto(`${BASE}/?rappel=parcoursup-voeux-fin-2027`)
    await p.waitForSelector('html[data-coquille="prete"]')
    const qr = p.getByRole("textbox", { name: "Votre question" }).filter({ visible: true }).first()
    await settle(p)
    console.log(`CONSTAT ${cote} : /?rappel=parcoursup-voeux-fin-2027 -> champ « ${await qr.inputValue()} »`)

    console.log(`CONSTAT ${cote} : appels du navigateur vers mémoire et liste : ${[...new Set(appels)].join(" ; ") || "aucun"}`)
    console.log(`CONSTAT ${cote} : erreurs console : ${s.consoleErrors.length} (${s.consoleErrors.slice(0, 4).join(" | ")})`)
  }
  code = 0
} catch (e) {
  console.error(e)
  check(false, `exception : ${e.message.slice(0, 200)}`)
} finally {
  for (const s of pages) await s.close().catch(() => {})
  for (const c of enfants) c.kill("SIGTERM")
  moteur.close()
  killPort(portSite)
  try {
    psql(`DROP DATABASE IF EXISTS ${NOM} WITH (FORCE)`)
  } catch {}
  console.log(`captures : ${CAPTURES}`)
  if (code) process.exitCode = 1
  done()
}
