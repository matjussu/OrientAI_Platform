/**
 * Phase 1 de l'ordre 2026-11-16-1105 (« la réponse ne se perd plus ») : ce qui arrive à un tour quand l'élève part pendant
 * que Claire répond. GRATUIT : build du site (comptes ouverts), vrai PostgreSQL (clairiere-dev), vrai relais, vraie route
 * du moteur en `exige` avec vrai billet, vrai verrou, vrai budget et vrai avis signé ; seul le pipeline est doublé
 * (verify/reprise/moteur_double_exige.py, tour de DUREE_S secondes, coût fictif de 0,021 USD qui suit le vrai chemin).
 *
 *   flock -o /tmp/clairiere-lourd.lock sh -c 'CLAIRIERE_COMPTES=on ./node_modules/.bin/next build' && node verify/reprise/sonde-depart.verif.mjs
 *
 * Un cas par compte neuf, joués l'un après l'autre. Pour chaque cas : le moteur va-t-il au bout (journal du moteur), le
 * coût est-il compté (avis, ligne `tours`), la question est-elle décomptée (`/v1/moi` avant, pendant, après), et ce que voit
 * l'élève au retour (texte de l'écran, dernier message rangé, capture). Sortie : SORTIE (JSON) et les captures à côté.
 * Variables : MOTEUR_DIR (dépôt OrientIA, origin/main), PY, DUREE_S, CAS (liste de cas à jouer, tous par défaut).
 *
 * Lot S2 (reprise) : REPRISE=on allume la reprise au moteur (`ORIENTIA_REPRISE`) ; le site doit avoir été construit avec
 * `CLAIRIERE_REPRISE=on`. Chaque cas a alors son attendu (PLAN-VERIF.md, section 3), vérifié par `check` : la sonde devient le témoin.
 */
import { execFileSync, spawn } from "node:child_process"
import { existsSync, mkdirSync, openSync, readFileSync, writeFileSync } from "node:fs"
import { connect, createServer } from "node:net"
import { join } from "node:path"

import { freePort, launchPage, makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const { check, done } = makeCheck()
const MOTEUR_DIR = process.env.MOTEUR_DIR || "/home/matteo_linux/projets/OrientIA-wt-reprise"
const PY = process.env.PY || "/home/matteo_linux/projets/OrientIA/.venv/bin/python"
const DUREE_S = Number(process.env.DUREE_S || 40)
const TRAVAIL = process.env.TRAVAIL || `/tmp/claude-1000/sonde-depart-${process.pid}`
const SORTIE = process.env.SORTIE || join(TRAVAIL, "matrice.json")
const CAS = process.env.CAS ? process.env.CAS.split(",") : null
mkdirSync(join(TRAVAIL, "etat"), { recursive: true })

const NOM = `clairiere_sonde_${process.pid}`
const DB = `postgres://clairiere:clairiere@localhost:5433/${NOM}`
const portMoteur = await freePort(8961)
const portSite = await freePort(4530)
const portPublic = await freePort(4560)
const MOTEUR = `http://127.0.0.1:${portMoteur}`
// Le navigateur passe par un relais TCP qu'on sait couper : `ctx.setOffline` de Chromium ne coupe pas une connexion déjà
// ouverte (mesuré au premier passage du 16/11 : flux reçu en entier « hors ligne »), donc ne mesure pas une perte de réseau.
const BASE = `http://localhost:${portPublic}`
const relais = { sockets: new Set(), refuse: false, coupees: 0 }
const serveurRelais = createServer((client) => {
  if (relais.refuse) return client.destroy()
  const amont = connect(portSite, "127.0.0.1")
  relais.sockets.add(client).add(amont)
  const fermer = () => {
    client.destroy()
    amont.destroy()
    relais.sockets.delete(client)
    relais.sockets.delete(amont)
  }
  client.on("error", fermer).on("close", fermer)
  amont.on("error", fermer).on("close", fermer)
  client.pipe(amont).pipe(client)
})
await new Promise((r) => serveurRelais.listen(portPublic, "127.0.0.1", r))
/** Perte du réseau : toutes les connexions ouvertes tuées, les nouvelles refusées jusqu'à `retablir()`. */
const couper = () => {
  relais.refuse = true
  for (const s of relais.sockets) {
    s.destroy()
    relais.coupees++
  }
  relais.sockets.clear()
}
const retablir = () => (relais.refuse = false)
const CLE = `sonde-${process.pid}`
const SECRETS = { CLAIRIERE_BILLET_SECRET: "sonde-billet", CLAIRIERE_AVIS_SECRET: "sonde-avis" }
const JOURNAL_MOTEUR = join(TRAVAIL, "moteur-app.log")
const REPONSE = "Réponse du moteur doublé."
const QUESTION = "Quelles licences d'informatique près de Lille ?"

const psql = (sql) => execFileSync("docker", ["exec", "clairiere-dev", "psql", "-U", "clairiere", "-d", "postgres", "-c", sql], { stdio: "pipe" })
const lireBase = (sql) => execFileSync("docker", ["exec", "clairiere-dev", "psql", "-U", "clairiere", "-d", NOM, "-Atc", sql], { encoding: "utf8" }).trim()
const enfants = []
const lancer = (nom, commande, args, cwd, env) => {
  const sortie = openSync(join(TRAVAIL, `${nom}.log`), "a")
  const c = spawn(commande, args, { cwd, env: { ...process.env, ...env }, stdio: ["ignore", sortie, sortie] })
  enfants.push(c)
  return c
}
const REPRISE = process.env.REPRISE === "on"
const pause = (ms) => new Promise((r) => setTimeout(r, ms))
const attendre = async (url, ms = 120_000) => {
  const fin = Date.now() + ms
  while (Date.now() < fin) {
    try {
      if ((await fetch(url)).status < 500) return
    } catch {}
    await pause(500)
  }
  throw new Error(`injoignable : ${url}`)
}
const jusqua = async (f, ms) => {
  const fin = Date.now() + ms
  let v = await f()
  while (!v && Date.now() < fin) {
    await pause(500)
    v = await f()
  }
  return v
}
const api = (p, chemin, methode = "GET", corps) =>
  p.evaluate(
    async ([c, m, b]) => {
      const r = await fetch(`/api${c}`, { method: m, headers: b ? { "content-type": "application/json" } : {}, body: b ? JSON.stringify(b) : undefined })
      return { statut: r.status, corps: await r.json().catch(() => null) }
    },
    [chemin, methode, corps],
  )
/** `reste` lu par le serveur, hors de l'écran : par une requête Node avec les cookies du contexte, pour ne pas dépendre d'une page vivante. */
const resteDe = async (ctx) => {
  const cookies = (await ctx.cookies(BASE)).map((c) => `${c.name}=${c.value}`).join("; ")
  const r = await fetch(`${BASE}/api/v1/moi`, { headers: { cookie: cookies } })
  return (await r.json().catch(() => ({}))).reste ?? null
}
const connecter = async (p, email) => {
  await p.goto(`${BASE}/`)
  await p.waitForSelector('html[data-coquille="prete"]')
  await api(p, "/auth/email-otp/send-verification-otp", "POST", { email, type: "sign-in" })
  const { corps } = await api(p, `/dev/courriels?a=${encodeURIComponent(email)}`)
  await api(p, "/auth/sign-in/email-otp", "POST", { email, otp: /(\d{6})/.exec(corps.courriels[0].sujet)[1] })
  await api(p, "/v1/profil", "PATCH", { naissance: "2008-03-14", classe: "Terminale", voie: "Générale", fini: true })
}
const ligneTour = (id) => {
  const brut = lireBase(`SELECT etat, fin, commercial, cout, cout_usd, texte_envoye, rendue_introuvable_le IS NOT NULL FROM tours WHERE tour_id = '${id}'`)
  if (!brut) return null
  const [etat, fin, commercial, cout, cout_usd, texte, rendue] = brut.split("|")
  return { etat, fin: fin || null, commercial: commercial === "" ? null : Number(commercial), cout: cout === "" ? null : Number(cout), cout_usd: cout_usd === "" ? null : Number(cout_usd), texte_envoye: texte === "t", rendue_introuvable: rendue === "t" }
}
const toursDu = (email) => lireBase(`SELECT t.tour_id FROM tours t JOIN comptes c ON c.id = t.compte_id WHERE c.email = '${email}' ORDER BY t.cree_le`).split("\n").filter(Boolean)
const journalDu = (tourId) =>
  readFileSync(JOURNAL_MOTEUR, "utf8")
    .split("\n")
    .filter((l) => l.includes(tourId))
    .map((l) => {
      const j = l.indexOf("{")
      try {
        const o = JSON.parse(l.slice(j))
        return o.evenement ?? (o.route ? `ligne_de_tour${o.erreur ? `:${o.erreur}` : ""}` : null)
      } catch {
        return null
      }
    })
    .filter(Boolean)
/** Ce que voit l'élève : texte de la zone de lecture, réponse doublée présente, ligne de panne, et le dernier message rangé. */
const observer = async (p, cid) =>
  p.evaluate(
    ([rep, id]) => {
      const zone = document.querySelector(".cq-ordi") ?? document.body
      const texte = zone.innerText
      const h = JSON.parse(localStorage.getItem("orientai_history_v2") ?? "{}")
      const conv = h.conversations?.find((c) => c.id === id)
      const derniers = (conv?.messages ?? []).map((m) => m.role)
      const panne = [...zone.querySelectorAll('[class*="panne"], [role="status"], [role="alert"]')].map((e) => e.innerText.trim()).filter(Boolean)
      return {
        url: location.pathname,
        reponse_visible: texte.includes(rep),
        attente_visible: /Claire (lit|travaille|termine|réfléchit|prépare sa réponse)/.test(texte) || [...zone.querySelectorAll("button")].some((b) => b.innerText.trim() === "Arrêter"),
        sauvegardee_visible: texte.includes("votre question est sauvegardée"),
        connexion_perdue_visible: texte.includes("Connexion perdue"),
        panne: panne.slice(0, 3),
        messages_ranges: derniers,
      }
    },
    [REPONSE, cid],
  )

/** Pose la question depuis l'accueil, rend la conversation et l'instant d'envoi. */
async function poser(p) {
  await p.goto(`${BASE}/`)
  await p.waitForSelector('html[data-coquille="prete"]')
  const z = p.locator(".cq-ordi")
  await z.getByLabel("Votre question").fill(QUESTION)
  await z.getByRole("button", { name: "Envoyer" }).click()
  const t0 = Date.now()
  await p.waitForURL(/\/conversation\//)
  return { cid: new URL(p.url()).pathname.split("/").at(-1), t0 }
}
const depuis = (t0) => Math.round((Date.now() - t0) / 100) / 10
const jusquA = async (t0, s) => pause(Math.max(0, t0 + s * 1000 - Date.now()))

/**
 * Chaque cas : `geste(contexte)` joue le départ et rend la page sur laquelle l'élève revient (ou null), à l'instant voulu.
 * Les instants sont relatifs à l'envoi ; le moteur doublé finit à DUREE_S.
 */
const DEPART = 8
const RETOUR_TARD = DUREE_S + 15
const RETOUR_TOT = 20
const cas = {
  temoin_reste_sur_la_page: async ({ p, t0 }) => {
    await jusquA(t0, RETOUR_TARD)
    return p
  },
  autre_page_clairiere_retour_apres_la_fin: async ({ p, t0 }) => {
    await jusquA(t0, DEPART)
    await p.locator('.side .nav a[href="/echeances"]').first().click()
    await p.waitForURL(/\/echeances/)
    await jusquA(t0, RETOUR_TARD)
    await p.goBack()
    await p.waitForURL(/\/conversation\//)
    return p
  },
  autre_page_clairiere_retour_avant_la_fin: async ({ p, t0 }) => {
    await jusquA(t0, DEPART)
    await p.locator('.side .nav a[href="/echeances"]').first().click()
    await p.waitForURL(/\/echeances/)
    await jusquA(t0, RETOUR_TOT)
    await p.goBack()
    await p.waitForURL(/\/conversation\//)
    return p
  },
  autre_onglet_au_premier_plan: async ({ ctx, p, t0 }) => {
    await jusquA(t0, DEPART)
    const autre = await ctx.newPage()
    await autre.goto(`${BASE}/echeances`)
    await autre.bringToFront()
    const visibilite = await p.evaluate(() => document.visibilityState)
    await jusquA(t0, RETOUR_TARD)
    await p.bringToFront()
    await autre.close()
    return Object.assign(p, { _note: `visibilité de l'onglet de la conversation pendant le départ : ${visibilite}` })
  },
  gel_de_la_page_proxy_ios: async ({ ctx, p, t0 }) => {
    // NON DISCRIMINANT (mesuré le 16/11) : le gel CDP ne gèle rien en mode sans écran. Gardé pour relire la passe 1 de la phase 1.
    const cdp = await ctx.newCDPSession(p)
    await jusquA(t0, DEPART)
    await cdp.send("Page.setWebLifecycleState", { state: "frozen" })
    await jusquA(t0, RETOUR_TARD)
    await cdp.send("Page.setWebLifecycleState", { state: "active" })
    return p
  },
  gel_et_reseau_coupe_proxy_ios: async ({ ctx, p, t0 }) => {
    // Proxy de l'iPhone qui ferme les connexions d'une page en arrière-plan : gel, puis coupure du réseau, puis retour.
    const cdp = await ctx.newCDPSession(p)
    await jusquA(t0, DEPART)
    await cdp.send("Page.setWebLifecycleState", { state: "frozen" })
    await ctx.setOffline(true)
    await jusquA(t0, RETOUR_TARD)
    await ctx.setOffline(false)
    await cdp.send("Page.setWebLifecycleState", { state: "active" })
    return p
  },
  rechargement: async ({ p, t0 }) => {
    await jusquA(t0, DEPART)
    await p.reload()
    await p.waitForSelector('html[data-coquille="prete"]')
    await jusquA(t0, RETOUR_TARD)
    return p
  },
  fermeture_puis_reouverture: async ({ ctx, p, t0, cid }) => {
    await jusquA(t0, DEPART)
    await p.close()
    await jusquA(t0, RETOUR_TARD)
    const q = await ctx.newPage()
    await q.goto(`${BASE}/conversation/${cid}`)
    await q.waitForSelector('html[data-coquille="prete"]')
    return q
  },
  reseau_coupe_20s_puis_revenu: async ({ ctx, p, t0 }) => {
    await jusquA(t0, DEPART)
    await ctx.setOffline(true)
    await jusquA(t0, DEPART + 20)
    await ctx.setOffline(false)
    await jusquA(t0, RETOUR_TARD)
    return p
  },
  arret_a_8s: async ({ p, t0 }) => {
    await jusquA(t0, DEPART)
    await p.locator(".cq-ordi").getByRole("button", { name: "Arrêter" }).click()
    await jusquA(t0, RETOUR_TARD)
    return p
  },
  connexion_tuee_20s_puis_revenue: async ({ p, notes, t0 }) => {
    await jusquA(t0, DEPART)
    const avant = relais.coupees
    couper()
    notes.connexions_tuees = relais.coupees - avant
    await jusquA(t0, DEPART + 20)
    retablir()
    await jusquA(t0, RETOUR_TARD)
    return p
  },
  gel_et_connexion_tuee_proxy_ios: async ({ ctx, p, t0, notes }) => {
    // Proxy de l'iPhone qui passe une autre appli au premier plan : la page devient cachée, ses connexions sont fermées, puis elle
    // redevient visible après la fin du tour. Mesuré le 16/11 (scratchpad sonde-resume.mjs) : `Page.setWebLifecycleState frozen` ne gèle
    // rien en mode sans écran (minuteries vivantes, ni `freeze` ni `resume`). La visibilité est donc simulée par un `visibilitychange`
    // synthétique, le signal documenté de Safari ; la coupure, elle, est réelle (relais TCP). Ce que fait vraiment Safari : test iPhone.
    const cacher = (etat) => p.evaluate((e) => {
      Object.defineProperty(document, "visibilityState", { configurable: true, get: () => e })
      Object.defineProperty(document, "hidden", { configurable: true, get: () => e === "hidden" })
      document.dispatchEvent(new Event("visibilitychange"))
    }, etat)
    await jusquA(t0, DEPART)
    await cacher("hidden")
    const avant = relais.coupees
    couper()
    notes.connexions_tuees = relais.coupees - avant
    await jusquA(t0, RETOUR_TARD)
    retablir()
    await cacher("visible")
    return p
  },
  moteur_redemarre_pendant_le_tour: async ({ p, t0 }) => {
    // Une mise en prod du moteur pendant le tour : le fil meurt, aucun avis ne viendra. Contrat 6.1 : la question est rendue tout de suite.
    await jusquA(t0, RETOUR_TOT)
    await redemarrerMoteur()
    await jusquA(t0, RETOUR_TARD)
    return p
  },
  moteur_redemarre_apres_la_fin_eleve_parti: async ({ ctx, p, t0, cid }) => {
    // L'élève ferme l'onglet, le tour finit (compté, choix 1 A), puis le moteur redémarre avant son retour : la réponse est perdue, la question rendue.
    await jusquA(t0, DEPART)
    await p.close()
    await jusquA(t0, DUREE_S + 8)
    await redemarrerMoteur()
    await jusquA(t0, RETOUR_TARD)
    const q = await ctx.newPage()
    await q.goto(`${BASE}/conversation/${cid}`)
    await q.waitForSelector('html[data-coquille="prete"]')
    return q
  },
  deux_onglets_le_premier_reste: async ({ ctx, p, t0, cid, notes }) => {
    const second = await ctx.newPage()
    await second.goto(`${BASE}/conversation/${cid}`)
    await second.waitForSelector('html[data-coquille="prete"]')
    await jusquA(t0, DEPART + 4)
    notes.second_pendant = await observer(second, cid)
    await jusquA(t0, RETOUR_TARD)
    notes.premier_apres = await observer(p, cid)
    return second
  },
  deux_onglets_le_premier_ferme: async ({ ctx, p, t0, cid, notes }) => {
    const second = await ctx.newPage()
    await second.goto(`${BASE}/conversation/${cid}`)
    await second.waitForSelector('html[data-coquille="prete"]')
    await jusquA(t0, DEPART)
    await p.close()
    await pause(2000)
    notes.second_apres_fermeture = await observer(second, cid)
    await jusquA(t0, RETOUR_TARD)
    return second
  },
}

let moteur = null
async function demarrerMoteur() {
  const poses = existsSync(JOURNAL_MOTEUR) ? readFileSync(JOURNAL_MOTEUR, "utf8").split("service_double_pose").length : 1
  moteur = lancer("moteur", PY, ["-I", join(process.cwd(), "verify/reprise/moteur_double_exige.py"), String(portMoteur), JOURNAL_MOTEUR], MOTEUR_DIR, {
    DUREE_S: String(DUREE_S), ORIENTIA_BILLET: "exige", ORIENTIA_BUDGET_JOUR_USD: "2", ORIENTIA_ETAT_DIR: join(TRAVAIL, "etat"),
    ORIENTIA_SIGNALEMENTS_DIR: join(TRAVAIL, "etat"), ORIENTIA_API_KEY: CLE, CLAIRIERE_SITE_URL: BASE, ...SECRETS,
    ORIENTIA_REPRISE: REPRISE ? "on" : "",
  })
  await attendre(`${MOTEUR}/health`)
  // Le service doublé est posé 2,5 s après le démarrage : avant, le moteur répond 503 V2_INDISPONIBLE.
  await jusqua(() => existsSync(JOURNAL_MOTEUR) && readFileSync(JOURNAL_MOTEUR, "utf8").split("service_double_pose").length > poses, 20_000)
}
/** Une mise en prod du moteur : le processus meurt, avec sa mémoire vive (tours gardés, état de travail). */
async function redemarrerMoteur() {
  const ancien = moteur
  await new Promise((r) => {
    ancien.once("exit", r)
    ancien.kill("SIGKILL")
  })
  await demarrerMoteur()
}

/** PLAN-VERIF.md, section 3 : l'attendu de chaque cas, reprise allumée des deux côtés. `reste` : avant / pendant / après. */
const ATTENDUS = {
  temoin_reste_sur_la_page: { reste: [5, 4, 4], reponse: true },
  autre_page_clairiere_retour_apres_la_fin: { reste: [5, 4, 4], reponse: true },
  autre_page_clairiere_retour_avant_la_fin: { reste: [5, 4, 4], attente: true },
  rechargement: { reste: [5, 4, 4], reponse: true },
  fermeture_puis_reouverture: { reste: [5, 4, 4], reponse: true },
  connexion_tuee_20s_puis_revenue: { reste: [5, 4, 4], reponse: true },
  gel_et_connexion_tuee_proxy_ios: { reste: [5, 4, 4], reponse: true },
  deux_onglets_le_premier_reste: { reste: [5, 4, 4], reponse: true },
  deux_onglets_le_premier_ferme: { reste: [5, 4, 4], reponse: true },
  arret_a_8s: { reste: [5, 4, 5], panne: "Vous avez arrêté la réponse." },
  // La question est rendue (contrat 6.1) : la ligne le dit, et seulement parce que le site l'a vérifié (`compte` faux).
  moteur_redemarre_pendant_le_tour: { reste: [5, 4, 5], panne: "Cette réponse n'a pas pu être retrouvée. Cette question ne compte pas." },
  moteur_redemarre_apres_la_fin_eleve_parti: { reste: [5, 4, 5], panne: "Cette réponse n'a pas pu être retrouvée. Cette question ne compte pas." },
}
function verifierAttendu(nom, l) {
  const a = ATTENDUS[nom]
  if (!a) return
  const r = l.au_retour ?? {}
  check(!l.erreur_sonde, `${nom} : la sonde a joué le cas`, l.erreur_sonde)
  check(JSON.stringify([l.reste_avant, l.reste_pendant, l.reste_apres]) === JSON.stringify(a.reste), `${nom} : reste ${a.reste.join(" / ")}`, JSON.stringify([l.reste_avant, l.reste_pendant, l.reste_apres]))
  check(!r.connexion_perdue_visible || nom.startsWith("connexion"), `${nom} : jamais « Connexion perdue » à tort`)
  if (a.reponse) check(r.reponse_visible === true, `${nom} : la réponse est là au retour`, JSON.stringify(r))
  // « Jamais rendue si lue » (contrat 6.1) : une réponse revenue à l'élève est notée livrée, et le reste après l'avis (relu 3 s plus tard).
  if (a.reponse) check(l.texte_envoye_relu === true, `${nom} : le texte est noté livré (texte_envoye vrai)`, String(l.texte_envoye_relu))
  if (a.attente) check(r.attente_visible === true, `${nom} : Claire répond encore au retour`, JSON.stringify(r))
  if (a.panne) check((r.panne ?? []).some((t) => t.includes(a.panne)), `${nom} : ligne « ${a.panne} »`, JSON.stringify(r.panne))
  if (nom.startsWith("deux_onglets_le_premier_reste")) check(l.notes.second_pendant?.attente_visible === true && !l.notes.second_pendant?.connexion_perdue_visible, `${nom} : le second onglet montre l'attente pendant le tour`, JSON.stringify(l.notes.second_pendant))
}

const matrice = { duree_s: DUREE_S, depart_s: DEPART, retour_tard_s: RETOUR_TARD, retour_tot_s: RETOUR_TOT, cas: {} }
let code = 1
try {
  const tete = execFileSync("git", ["-C", MOTEUR_DIR, "rev-parse", "--short=8", "HEAD"], { encoding: "utf8" }).trim()
  const site = execFileSync("git", ["rev-parse", "--short=8", "HEAD"], { encoding: "utf8" }).trim()
  matrice.commits = { moteur: tete, site }
  psql(`CREATE DATABASE ${NOM}`)
  execFileSync("node", ["scripts/comptes/migrer.mjs"], { env: { ...process.env, DATABASE_URL: DB }, stdio: "pipe" })
  await demarrerMoteur()
  check(Boolean(await jusqua(() => readFileSync(JOURNAL_MOTEUR, "utf8").includes("service_double_pose"), 15_000)), "moteur doublé posé derrière la vraie route")
  const sante = await (await fetch(`${MOTEUR}/health`)).json()
  check(sante.billet?.etat === "exige", "moteur en `exige`", JSON.stringify(sante.billet))
  lancer("site", "./node_modules/.bin/next", ["start", "--port", String(portSite)], process.cwd(), {
    ORIENTIA_API_URL: MOTEUR, ORIENTIA_API_KEY: CLE, CLAIRIERE_SUJET_SECRET: "sonde-sujet", DATABASE_URL: DB, BETTER_AUTH_SECRET: "sonde-better-auth-au-moins-32-octets-ici", BETTER_AUTH_URL: BASE,
    CLAIRIERE_CLE_MAITRESSE: Buffer.alloc(32, 9).toString("base64"), CLAIRIERE_COURRIEL: "affiche", CLAIRIERE_DEV_COURRIELS: "1", ...SECRETS,
  })
  await attendre(`${BASE}/api/health`)

  for (const [nom, geste] of Object.entries(cas)) {
    if (CAS && !CAS.includes(nom)) continue
    const s = await launchPage({ device: { width: 1280, height: 860 } })
    const email = `sonde-${nom.replace(/_/g, "-")}-${process.pid}@exemple.test`
    const ligne = { notes: {} }
    try {
      await connecter(s.page, email)
      ligne.reste_avant = await resteDe(s.ctx)
      const { cid, t0 } = await poser(s.page)
      await jusquA(t0, 4)
      ligne.reste_pendant = await resteDe(s.ctx)
      const retour = await geste({ ctx: s.ctx, p: s.page, t0, cid, notes: ligne.notes })
      ligne.retour_a_s = depuis(t0)
      if (retour?._note) ligne.notes.geste = retour._note
      await pause(5000)
      ligne.au_retour = await observer(retour, cid)
      await retour.screenshot({ path: join(TRAVAIL, `${nom}.png`) })
      const tours = toursDu(email)
      ligne.tours = tours.length
      const id = tours[0]
      ligne.solde = id ? await jusqua(() => { const l = ligneTour(id); return l?.etat === "solde" || l?.etat === "rendu" || l?.etat === "panne" ? l : null }, 60_000) ?? ligneTour(id) : null
      ligne.moteur = id ? journalDu(id) : []
      // `texte_envoye` relu après coup : la note du relais (« jamais rendue si lue ») part pendant que le flux de la reprise passe.
      if (id) {
        await pause(3000)
        ligne.texte_envoye_relu = ligneTour(id)?.texte_envoye ?? null
      }
      ligne.reste_apres = await resteDe(s.ctx)
      ligne.erreurs_console = s.consoleErrors.slice(0, 5)
    } catch (e) {
      ligne.erreur_sonde = String(e).slice(0, 300)
    } finally {
      await s.close().catch(() => {})
    }
    matrice.cas[nom] = ligne
    console.log(nom, JSON.stringify(ligne))
    if (REPRISE) verifierAttendu(nom, ligne)
    writeFileSync(SORTIE, JSON.stringify(matrice, null, 2))
  }
  const t = matrice.cas.temoin_reste_sur_la_page
  if (t) check(t.au_retour?.reponse_visible && t.solde?.fin === "normale" && t.solde?.commercial === 1, "témoin : élève resté, réponse à l'écran, tour soldé normal et compté", JSON.stringify(t.solde))
  code = 0
} finally {
  serveurRelais.close()
  for (const s of relais.sockets) s.destroy()
  for (const e of enfants) e.kill("SIGTERM")
  await pause(1000)
  try {
    psql(`DROP DATABASE IF EXISTS ${NOM} WITH (FORCE)`)
  } catch {}
  console.log(`matrice : ${SORTIE}`)
}
if (code) process.exit(code)
done()
