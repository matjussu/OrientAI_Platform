/**
 * Comptes fermés, le site est celui de `main` (décision 14333 de Matteo, question 14). Comparaison réelle de deux builds dans Chromium : écrans, appels du navigateur, en-têtes, et ce que le moteur reçoit.
 * Le build fermé tourne avec une `DATABASE_URL` posée sur un port fermé : la moindre lecture de la base changerait le billet.
 * Faux moteur derrière un relais qui note ce qu'il reçoit. Rien de payant. Doit rougir sur un build ouvert.
 *   MAIN=<dossier du build de main> node verify/comptes-ferme.verif.mjs   (racine du projet, build fait sans CLAIRIERE_COMPTES)
 * `ATTENDU=rouge` : le contrôle positif, sur un build fait avec CLAIRIERE_COMPTES=on.
 */
import { execFileSync, spawn } from "node:child_process"
import { createHash } from "node:crypto"
import { createServer } from "node:http"
import { createRequire } from "node:module"

import { freePort, killPort, launchPage, makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const { check, done } = makeCheck()
// `sharp` n'est pas une dépendance directe : pnpm le range à côté de Next, qui le demande pour ses images.
const racine = createRequire(`${process.cwd()}/`)
const sharp = createRequire(racine.resolve("next/package.json"))("sharp")
const MAIN = process.env.MAIN
if (!MAIN) throw new Error("MAIN : le dossier du build de main")
const MOTEUR_DIR = process.env.MOTEUR_DIR || "/home/matteo_linux/projets/OrientIA-wt-comptes-serveur"
const PY = process.env.PY || "/home/matteo_linux/projets/OrientIA/.venv/bin/python"
const SORTIE = process.env.SORTIE || `/tmp/clairiere-ferme-${process.pid}`
execFileSync("mkdir", ["-p", SORTIE])
const SECRETS = { CLAIRIERE_BILLET_SECRET: "verif-billet", CLAIRIERE_AVIS_SECRET: "verif-avis" }
const PAGES = ["/", "/reglages", "/echeances", "/mes-possibilites", "/rendez-vous", "/accessibilite", "/calendrier", "/questions", "/?question=une%20question&mur=PAUSE&motif=budget", "/reglages?vide=1"]
const ABSENTES = ["/compte", "/connexion", "/connexion/code", "/inscription", "/bienvenue/naissance", "/offres", "/offres/parent", "/paiement", "/paiement/merci", "/parent/abc", "/essai-scene", "/essai-scene/compte", "/essai-scene/paiement"]
const API_ABSENTES = [["GET", "/api/v1/moi"], ["GET", "/api/auth/get-session"], ["GET", "/api/v1/conversations"], ["GET", "/api/v1/taches/quotidienne"], ["POST", "/api/v1/moteur/avis"], ["POST", "/api/v1/paiement/session"], ["GET", "/api/dev/courriels"], ["GET", "/api/v1/rappels/desinscription"], ["POST", "/api/essai-stripe"]]
const ENTETES = ["content-security-policy", "permissions-policy", "x-frame-options", "x-content-type-options", "referrer-policy", "strict-transport-security", "access-control-allow-origin"]
const VUES = [["ordi", { width: 1280, height: 860 }], ["tel", { width: 390, height: 844 }]]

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

/** Ce qui change d'un build à l'autre sans rien dire de l'écran : scripts, chemins hachés, identifiants de React, identifiants tirés au sort, heures. */
const normaliser = (html) =>
  html
    .replace(/<script\b[\s\S]*?<\/script>/g, "")
    .replace(/<link\b[^>]*>/g, "")
    .replace(/<next-route-announcer[\s\S]*?<\/next-route-announcer>/g, "")
    .replace(/\/_next\/[^"' )]+/g, "/_next/x")
    .replace(/(_R_|«r|:r|_r_)[A-Za-z0-9]+(_|»|:)/g, "ID")
    .replace(/\/conversation\/[A-Za-z0-9_-]+/g, "/conversation/CID")
    .replace(/\b\d{1,2}:\d{2}\b/g, "HH:MM")
    .replace(/\s+/g, " ")
    .trim()
const premierEcart = (a, b) => {
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  return `à ${i} : « ${a.slice(Math.max(0, i - 50), i + 70)} » contre « ${b.slice(Math.max(0, i - 50), i + 70)} »`
}
const sha = (b) => createHash("sha256").update(b).digest("hex")
async function pixelsDifferents(a, b) {
  if (sha(a) === sha(b)) return 0
  const [x, y] = await Promise.all([a, b].map((i) => sharp(i).raw().ensureAlpha().toBuffer({ resolveWithObject: true })))
  if (x.info.width !== y.info.width || x.info.height !== y.info.height) return `tailles ${x.info.width}x${x.info.height} et ${y.info.width}x${y.info.height}`
  let n = 0, max = 0
  for (let i = 0; i < x.data.length; i += 4) {
    const e = Math.max(Math.abs(x.data[i] - y.data[i]), Math.abs(x.data[i + 1] - y.data[i + 1]), Math.abs(x.data[i + 2] - y.data[i + 2]))
    if (e) n++
    if (e > max) max = e
  }
  return { n, max }
}
/**
 * Le bruit du rendu, mesuré le 05/11 en comparant `main` à lui-même : 2 écrans sur 24, 40 et 34 pixels, écart de 8/255 au plus, les mêmes écrans que contre le build fermé.
 * La structure ne passe pas par là : le DOM se compare à l'identique, à part.
 */
const BRUIT_PIXELS = 100
const BRUIT_ECART = 10

/** Le relais : note ce que le moteur reçoit, sans valeur tirée au sort. `mur` : répond lui-même la trame de pause. */
function relais(cible, carnet, options) {
  return createServer(async (req, res) => {
    const morceaux = []
    for await (const m of req) morceaux.push(m)
    const corps = Buffer.concat(morceaux)
    if (req.url.startsWith("/v2/")) {
      let json = null
      try {
        json = JSON.parse(corps.toString("utf8"))
      } catch {}
      const b = req.headers["x-clairiere-billet"]
      const charge = b ? JSON.parse(Buffer.from(b.split(".")[1], "base64url").toString("utf8")) : null
      carnet.push({ route: `${req.method} ${req.url}`, cles_corps: json ? Object.keys(json).sort() : null, billet_cles: charge ? Object.keys(charge).sort() : null, classe: charge?.classe ?? null, mode: charge?.mode ?? null, motif: charge?.motif_pause ?? null, sans_cerveau: charge?.sans_cerveau ?? null })
    }
    if (options.mur && req.url === "/v2/answer/stream") {
      res.writeHead(200, { "content-type": "text/event-stream" })
      res.end(`data: ${JSON.stringify({ type: "mur", code: "PAUSE", motif: "budget", aide: false, request_id: "r" })}\n\n`)
      return
    }
    const entetes = { ...req.headers }
    delete entetes.host
    delete entetes["content-length"]
    const r = await fetch(cible + req.url, { method: req.method, headers: entetes, body: corps.length ? corps : undefined })
    res.writeHead(r.status, Object.fromEntries([...r.headers].filter(([k]) => !["content-encoding", "transfer-encoding", "content-length"].includes(k))))
    if (r.body) for await (const m of r.body) res.write(m)
    res.end()
  })
}

/** Tout ce qu'on relève sur un build, dans le même ordre pour les deux. */
async function releve(nom, dossier, envSite) {
  const carnet = []
  const options = { mur: false }
  const portMoteur = await freePort(8951)
  const portRelais = await freePort(8961)
  const portSite = await freePort(4530)
  const BASE = `http://localhost:${portSite}`
  const etat = `${SORTIE}/etat-${nom}`
  const enfants = []
  const lancer = (c, a, cwd, env) => {
    const p = spawn(c, a, { cwd, env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] })
    for (const f of [p.stdout, p.stderr]) f.on("data", (d) => { if (process.env.VERBEUX) process.stderr.write(d) })
    enfants.push(p)
  }
  lancer(PY, ["scripts/comptes/faux_moteur.py"], MOTEUR_DIR, { PORT: String(portMoteur), PYTHONPATH: ".", ORIENTIA_BILLET: "exige", ORIENTIA_ETAT_DIR: etat, ORIENTIA_SIGNALEMENTS_DIR: etat, ORIENTIA_API_KEY: "", ...SECRETS })
  await attendre(`http://127.0.0.1:${portMoteur}/health`)
  const srv = relais(`http://127.0.0.1:${portMoteur}`, carnet, options)
  await new Promise((r) => srv.listen(portRelais, "127.0.0.1", r))
  lancer("./node_modules/.bin/next", ["start", "--port", String(portSite)], dossier, { ORIENTIA_API_URL: `http://127.0.0.1:${portRelais}`, CLAIRIERE_SUJET_SECRET: "verif-sujet", ...SECRETS, ...envSite })
  await attendre(`${BASE}/api/health`)

  const r = { pages: {}, absentes: {}, api: {}, tours: {} }
  try {
    for (const c of ABSENTES) r.absentes[c] = (await fetch(BASE + c, { redirect: "manual" })).status
    for (const [m, c] of API_ABSENTES) r.api[`${m} ${c}`] = (await fetch(BASE + c, { method: m, redirect: "manual", ...(m === "POST" ? { headers: { "content-type": "application/json" }, body: "{}" } : {}) })).status

    for (const [vue, device] of VUES) {
      const s = await launchPage({ device, reducedMotion: "reduce" })
      const p = s.page
      const appels = []
      p.on("request", (q) => {
        const u = new URL(q.url())
        if (u.pathname.startsWith("/api/")) appels.push(`${q.method()} ${u.pathname}`)
      })
      const capturer = async (cle, attente = 1_200) => {
        await p.waitForTimeout(attente)
        const img = await p.screenshot({ animations: "disabled" })
        return { dom: normaliser(await p.evaluate(() => document.documentElement.outerHTML)), img, appels: [...appels].sort(), cle }
      }
      for (const c of PAGES) {
        appels.length = 0
        const rep = await p.goto(BASE + c)
        const e = {}
        for (const h of ENTETES) e[h] = rep.headers()[h] ?? null
        await p.waitForSelector('html[data-coquille="prete"]', { timeout: 20_000 }).catch(() => {})
        r.pages[`${vue} ${c}`] = { statut: rep.status(), entetes: e, url: new URL(p.url()).pathname + new URL(p.url()).search, ...(await capturer(c)) }
      }
      // Une vraie question : la conversation, et ce que le moteur reçoit.
      appels.length = 0
      carnet.length = 0
      await p.goto(`${BASE}/`)
      await p.waitForSelector('html[data-coquille="prete"]')
      const z = p.locator(vue === "ordi" ? ".cq-ordi" : ".cq-tel")
      await z.getByLabel("Votre question").fill("Quelles licences d'informatique près de Lille ?")
      await z.getByRole("button", { name: "Envoyer" }).click()
      await p.waitForURL(/\/conversation\//)
      // Pas de réponse : c'est une mesure, qui rougira à la comparaison, pas un arrêt du témoin.
      await z.getByText("Réponse du faux moteur").first().waitFor({ timeout: 30_000 }).catch(() => {})
      r.pages[`${vue} conversation`] = { statut: 200, entetes: {}, url: "/conversation/CID", ...(await capturer("conversation", 2_500)) }
      r.tours[`${vue} question`] = [...carnet]
      const cookies = (await p.context().cookies()).map((k) => k.name).sort()
      r.tours[`${vue} cookies`] = cookies

      // Le moteur en pause : la ligne de panne de L1, la question reste.
      options.mur = true
      appels.length = 0
      carnet.length = 0
      await p.goto(`${BASE}/`)
      await p.waitForSelector('html[data-coquille="prete"]')
      await z.getByLabel("Votre question").fill("Et un BUT informatique ?")
      await z.getByRole("button", { name: "Envoyer" }).click()
      await p.waitForURL(/\/conversation\//).catch(() => {})
      r.pages[`${vue} mur du moteur`] = { statut: 200, entetes: {}, url: new URL(p.url()).pathname.replace(/\/conversation\/.*/, "/conversation/CID"), ...(await capturer("mur", 3_000)) }
      options.mur = false
      r.tours[`${vue} console`] = s.consoleErrors.filter((x) => !/Failed to load resource/.test(x)).length
      await s.close()
    }
  } finally {
    srv.close()
    for (const c of enfants) c.kill("SIGTERM")
    killPort(portMoteur)
    killPort(portSite)
    killPort(portRelais)
  }
  return r
}

const stable = (o) => JSON.stringify(o)
let code = 1
try {
  const a = await releve("main", MAIN, {})
  const b = await releve("ferme", process.cwd(), { DATABASE_URL: "postgres://x:x@localhost:1/rien", BETTER_AUTH_SECRET: "verif-better-auth-au-moins-32-octets-ici", BETTER_AUTH_URL: "http://localhost:1", CLAIRIERE_CLE_MAITRESSE: Buffer.alloc(32, 9).toString("base64") })

  // Une comparaison sur zéro élément ne prouverait rien.
  check(Object.keys(a.pages).length === (PAGES.length + 2) * VUES.length, `${Object.keys(a.pages).length} écrans relevés sur main`)
  check(a.tours["ordi question"].some((t) => t.route === "POST /v2/answer/stream" && t.billet_cles), "contrôle : sur main, le moteur reçoit bien une question avec un billet")
  check(Object.values(a.pages).some((p) => p.dom.includes("faux moteur")), "contrôle : la réponse est bien dans l'écran relevé")
  check(Object.values(a.pages).some((p) => p.appels.length), "contrôle : les appels du navigateur sont bien relevés")

  for (const c of ABSENTES) check(a.absentes[c] === b.absentes[c] && b.absentes[c] === 404, `${c} : ${b.absentes[c]} (main ${a.absentes[c]})`)
  for (const k of Object.keys(a.api)) check(a.api[k] === b.api[k], `${k} : ${b.api[k]} (main ${a.api[k]})`)

  let totalPixels = 0
  for (const k of Object.keys(a.pages)) {
    const x = a.pages[k], y = b.pages[k]
    check(x.statut === y.statut && x.url === y.url, `${k} : statut ${y.statut}, adresse ${y.url} (main ${x.statut}, ${x.url})`)
    check(stable(x.entetes) === stable(y.entetes), `${k} : en-têtes${stable(x.entetes) === stable(y.entetes) ? "" : ` ${stable(y.entetes).slice(0, 200)} contre ${stable(x.entetes).slice(0, 200)}`}`)
    check(stable(x.appels) === stable(y.appels), `${k} : appels du navigateur (${y.appels.join(", ") || "aucun"})${stable(x.appels) === stable(y.appels) ? "" : ` contre main (${x.appels.join(", ") || "aucun"})`}`)
    check(x.dom === y.dom, `${k} : même page${x.dom === y.dom ? "" : ` ; écart ${premierEcart(x.dom, y.dom)}`}`)
    const d = await pixelsDifferents(x.img, y.img)
    const nombre = typeof d === "object" ? d.n : d
    if (typeof d === "object") totalPixels += d.n
    const dansLeBruit = d === 0 || (typeof d === "object" && d.n <= BRUIT_PIXELS && d.max <= BRUIT_ECART)
    const nomFichier = k.replace(/[^a-z0-9]+/gi, "-")
    if (d !== 0) {
      execFileSync("mkdir", ["-p", `${SORTIE}/ecarts`])
      await sharp(x.img).toFile(`${SORTIE}/ecarts/${nomFichier}-main.png`)
      await sharp(y.img).toFile(`${SORTIE}/ecarts/${nomFichier}-ferme.png`)
    }
    check(dansLeBruit, `${k} : ${nombre} pixel(s) différent(s)${typeof d === "object" ? `, écart ${d.max}/255` : ""}`)
  }
  for (const k of Object.keys(a.tours)) check(stable(a.tours[k]) === stable(b.tours[k]), `${k} : ${stable(b.tours[k]).slice(0, 260)}${stable(a.tours[k]) === stable(b.tours[k]) ? "" : ` contre main ${stable(a.tours[k]).slice(0, 260)}`}`)
  console.log(`pixels différents au total : ${totalPixels}`)
  code = 0
} catch (e) {
  console.error(e)
  throw e
}
done()
process.exit(code)
