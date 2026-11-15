/**
 * La mémoire de l'élève à l'écran (ordre 2026-11-14-1855, lots 2, 5 et 6), jouée dans Chromium sur un build, à l'ordinateur et au téléphone :
 * Textes au ton d'entreprise (ordre 2026-11-15-1330, validés par Matteo, 15470).
 * - Mon compte : les deux lignes entre VOUS et la suite, la feuille « Ce que Claire sait de vous » (changements, profil, Supprimer et son
 *   Annuler, Modifier, Ajouter, aucune phrase santé sous les champs, « Effacer la mémoire de Claire ? » confirmé), Désactiver confirmé ;
 * - sous la réponse de Claire : propositions Confirmer et Ignorer (Confirmer attend l'envoi signé : 409, « Enregistrement… », puis écrit),
 *   « Votre profil a été mis à jour », « Ajouté à votre liste » ; rien de `memoire` dans l'historique rangé, plus rien après un rechargement (M-PR15) ;
 * - Ma liste (lot 2) : « Ajoutée par Claire » dans Mes possibilités, et la question de reprise d'un appareil sans marque ;
 * - break-ui : la feuille et les lignes sous la réponse au pire (valeurs de 120 caractères sans espace, 20 intérêts par lecture interceptée,
 *   une rubrique vide, une ligne ouverte, 10 vœux, 20 changements,
 *   3 propositions au plus long) à 320 px et à 1024 px : rien ne déborde.
 * Vrai PostgreSQL, vraie session, routes réelles. Le moteur est doublé par un petit serveur local (flux, fiches) ; l'avis et l'envoi signé
 * sont postés par ce script avec les secrets de la vérif. Aucun appel payant.
 *   flock -o /tmp/clairiere-lourd.lock sh -c 'CLAIRIERE_COMPTES=on ./node_modules/.bin/next build && node verify/memoire.verif.mjs'
 * Variable : CAPTURES (dossier des captures).
 */
import { execFileSync, spawn } from "node:child_process"
import { createHmac } from "node:crypto"
import { mkdirSync, readFileSync } from "node:fs"
import { createServer } from "node:http"
import { join } from "node:path"

import { freePort, killPort, launchPage, makeCheck, settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const { check, done } = makeCheck()
const NOM = `clairiere_memoire_${process.pid}`
const DB = `postgres://clairiere:clairiere@localhost:5433/${NOM}`
const portSite = await freePort(4580)
const portMoteur = await freePort(4680)
const BASE = `http://localhost:${portSite}`
const CAPTURES = process.env.CAPTURES || `/tmp/clairiere-memoire-${process.pid}`
mkdirSync(CAPTURES, { recursive: true })
const SECRETS = { avis: "verif-avis", memoire: "verif-memoire", billet: "verif-billet", sujet: "verif-sujet" }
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
const poster = async (chemin, entete, secret, corps) => {
  const texte = JSON.stringify(corps)
  return (await fetch(`${BASE}/api${chemin}`, { method: "POST", headers: { "content-type": "application/json", [entete]: signer(texte, secret) }, body: texte })).status
}
const avisSur = (tour_id) => poster("/v1/moteur/avis", "x-clairiere-avis", SECRETS.avis, { v: 2, tour_id, sujet: null, fin: "normale", court_circuit: false, erreur: null, secours: "aucun", sensible: false, texte_envoye: true, cout_usd: 0, version: "v2w", latence_s: 1, theme: "chances", sante_ecartee: false, outils: [], fiches_lues: 0, rien_trouve: false, reformulation: false })
const envoi = (tour_id, champs) => poster("/v1/moteur/memoire", "x-clairiere-copie", SECRETS.memoire, { v: 1, tour_id, le: new Date().toISOString(), depart: "memoire", profil: {}, changements: [], propositions: [], ecartes: [], liste: { ajouts: [], retraits: [] }, ...champs })

// ─── Le moteur doublé : flux d'une réponse avec `done.memoire`, route des fiches. ───
const tours = []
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
    if (u.pathname === "/v2/court") {
      res.writeHead(200, { "content-type": "application/json" })
      return res.end(JSON.stringify({ texte: "Formations à Bordeaux", modele: "doublure", cout_usd: 0 }))
    }
    if (u.pathname === "/v2/answer/stream") {
      const billet = req.headers["x-clairiere-billet"]
      const tour_id = JSON.parse(Buffer.from(String(billet).split(".")[1], "base64url").toString("utf8")).tour_id
      tours.push(tour_id)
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

/** Un élève inscrit jusqu'au bout de l'onboarding, par les vraies routes. */
async function eleve(p, email) {
  if (p.url().startsWith(BASE)) await api(p, "/auth/sign-out", "POST", {})
  await p.goto(`${BASE}/`)
  await p.waitForSelector('html[data-coquille="prete"]')
  await api(p, "/auth/email-otp/send-verification-otp", "POST", { email, type: "sign-in" })
  const { corps } = await api(p, `/dev/courriels?a=${encodeURIComponent(email)}`)
  const r = await api(p, "/auth/sign-in/email-otp", "POST", { email, otp: /(\d{6})/.exec(corps.courriels[0].sujet)[1] })
  check(r.statut === 200, `${email} : connecté par code`)
  for (const champs of [{ naissance: "2008-03-14" }, { classe: "Terminale", voie: "Générale" }, { prenom: "Léa", fini: true }]) await api(p, "/v1/profil", "PATCH", champs)
  return base(`SELECT id FROM comptes WHERE email = '${email}'`)
}
const geste = (p, g) => api(p, "/v1/memoire/gestes", "POST", g)
async function capture(p, nom, cible) {
  await settle(p)
  const chemin = join(CAPTURES, `${nom}.png`)
  if (cible) await cible.screenshot({ path: chemin })
  else await p.screenshot({ path: chemin })
  return chemin
}
/** Débordement horizontal : un élément plus large que sa boîte, ou la page plus large que la fenêtre. */
const deborde = (loc) => loc.evaluate((el) => {
  const bad = []
  for (const x of [el, ...el.querySelectorAll("*")]) {
    // Un champ fait défiler sa valeur en lui-même (scrollWidth y est la largeur du texte saisi, mesuré le 15/11 : 565>232 sur un champ qui
    // tenait dans sa boîte) : pour lui, c'est sa boîte contre celle de son parent qui compte. Témoin positif plus bas (champ forcé à 2000 px).
    if (["INPUT", "SELECT", "TEXTAREA"].includes(x.tagName)) {
      const r = x.getBoundingClientRect()
      const q = x.parentElement.getBoundingClientRect()
      if (r.left < q.left - 1 || r.right > q.right + 1) bad.push(`${x.tagName}.${x.className} boîte ${Math.round(r.width)} hors de son parent ${Math.round(q.width)}`)
      continue
    }
    if (x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).overflowX !== "auto" && getComputedStyle(x).overflowX !== "scroll") bad.push(`${x.tagName}.${x.className} ${x.scrollWidth}>${x.clientWidth} « ${(x.textContent ?? "").slice(0, 24)} »`.slice(0, 90))
  }
  if (document.documentElement.scrollWidth > window.innerWidth + 1) bad.push("page")
  return bad
})

let code = 1
try {
  psql(`CREATE DATABASE ${NOM}`)
  execFileSync("node", ["scripts/comptes/migrer.mjs"], { env: { ...process.env, DATABASE_URL: DB }, stdio: "pipe" })
  const site = spawn("./node_modules/.bin/next", ["start", "--port", String(portSite)], {
    env: {
      ...process.env, DATABASE_URL: DB, CLAIRIERE_COMPTES: "on", CLAIRIERE_MEMOIRE: "on", BETTER_AUTH_SECRET: "verif-better-auth-au-moins-32-octets-ici", BETTER_AUTH_URL: BASE,
      CLAIRIERE_CLE_MAITRESSE: Buffer.alloc(32, 9).toString("base64"), CLAIRIERE_COURRIEL: "affiche", CLAIRIERE_DEV_COURRIELS: "1",
      CLAIRIERE_SUJET_SECRET: SECRETS.sujet, CLAIRIERE_BILLET_SECRET: SECRETS.billet, CLAIRIERE_AVIS_SECRET: SECRETS.avis, CLAIRIERE_MEMOIRE_SECRET: SECRETS.memoire,
      ORIENTIA_API_URL: `http://127.0.0.1:${portMoteur}`, CLAIRIERE_ALERTE_EMAIL: "matteo@exemple.test",
    },
    stdio: ["ignore", "pipe", "pipe"],
  })
  for (const f of [site.stdout, site.stderr]) f.on("data", (d) => { if (process.env.VERBEUX) process.stderr.write(d) })
  enfants.push(site)
  await attendre(`${BASE}/api/health`)

  for (const [cote, appareil, zone] of [["ordi", { width: 1440, height: 900 }, '[data-compte="ordi"]'], ["tel", "mobile", '[data-compte="tel"]']]) {
    const s = await launchPage({ device: appareil })
    pages.push(s)
    const p = s.page
    const enErreur = []
    p.on("response", (r) => { if (r.status() >= 400) enErreur.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`) })
    await eleve(p, `memoire-${cote}-${process.pid}@exemple.test`)
    for (const g of [
      { geste: "ajouter", champ: "commune", valeur: "Lyon" },
      { geste: "modifier", champ: "commune", valeur: "Paris" },
      { geste: "ajouter", champ: "interets", valeur: "informatique" },
      { geste: "ajouter", champ: "interets", valeur: "jeux vidéo" },
      { geste: "ajouter", champ: "interets", valeur: "robotique" },
      { geste: "ajouter", champ: "voeux", valeur: "BUT Informatique à Nantes" },
      { geste: "ajouter", champ: "projet", valeur: "développeur web" },
      { geste: "ajouter", champ: "a_eviter", valeur: "la chimie" },
      { geste: "retirer", champ: "a_eviter", valeur: "la chimie" },
    ]) check((await geste(p, g)).statut === 200, `${cote} : geste ${g.geste} ${g.champ}`)

    // ─── Mon compte : les deux lignes. ───
    await p.goto(`${BASE}/compte`)
    const z = p.locator(zone)
    const bloc = z.locator('section[aria-labelledby="g-mem"]')
    await bloc.waitFor({ timeout: 30_000 })
    check(await bloc.getByText("6 informations enregistrées").isVisible(), `${cote} : ligne 2, « 6 informations enregistrées »`)
    check(await bloc.getByRole("switch", { name: "Mémoire de Claire" }).isVisible(), `${cote} : ligne 1, « Mémoire de Claire » et son interrupteur`)
    const titres = await z.locator("h2").allTextContents()
    const i = titres.findIndex((t) => t.trim().startsWith("CE QUE CLAIRE"))
    check(i > 0 && titres[i - 1].trim().startsWith("VOUS"), `${cote} : le bloc suit VOUS (${titres.map((t) => t.trim().split(" ")[0]).join(", ")})`)
    await capture(p, `${cote}-1-mon-compte`, bloc)

    // ─── La feuille. ───
    await bloc.getByRole("button", { name: "Consulter et modifier" }).click()
    const f = p.getByRole("dialog", { name: "Ce que Claire sait de vous" }).filter({ visible: true })
    await f.waitFor()
    // Version A (ordre 2026-11-15-1137) : au repos, aucun lien sur les lignes, les changements repliés.
    check((await f.getByRole("button", { name: /^(Modifier|Retirer|Supprimer)$/ }).count()) === 0, `${cote} : aucun lien « Modifier » ou « Supprimer » nu sur les lignes`)
    check((await f.textContent()).includes("N'indiquez pas de données de santé."), `${cote} : l'introduction porte la phrase santé`)
    check((await f.getByRole("button", { name: "Modifier robotique" }).count()) === 1, `${cote} : la ligne est un bouton nommé « Modifier robotique »`)
    check(!(await f.textContent()).includes("Votre année, selon Claire"), `${cote} : pas de « Votre année, selon Claire » (rien ne diffère)`)
    check((await f.getByRole("region", { name: "Ce que vous voulez éviter" }).textContent()).includes("Aucune information."), `${cote} : la rubrique vidée se montre, « Aucune information. »`)
    await capture(p, `${cote}-2-feuille`, f)
    const replie = f.getByRole("button", { name: /^Modifications récentes/ })
    check((await replie.getAttribute("aria-expanded")) === "false", `${cote} : changements repliés à l'ouverture`)
    await replie.click()
    for (const t of ["Ville : Lyon remplacé par Paris (modifié)", "Ce que vous voulez éviter : « la chimie » supprimé", "Terminale, voie générale", "BUT Informatique à Nantes"]) check((await f.textContent()).includes(t), `${cote} : feuille, « ${t} »`)
    await replie.click()
    await f.getByRole("button", { name: "Modifier robotique" }).click()
    const ouverte = f.getByRole("textbox", { name: "Ce qui vous intéresse : robotique" })
    await ouverte.waitFor()
    check((await f.getByText("N'écrivez pas ici").count()) === 0, `${cote} : aucune phrase santé sous le champ de la ligne ouverte`)
    await capture(p, `${cote}-2b-ligne-ouverte`, f)
    await f.getByRole("button", { name: "Supprimer robotique" }).click()
    const toast = f.getByRole("status").filter({ hasText: "Supprimé" })
    await toast.waitFor()
    await capture(p, `${cote}-3-retire-toast`, f)
    await toast.getByRole("button", { name: "Annuler" }).click()
    await f.getByText("robotique", { exact: true }).waitFor()
    check(true, `${cote} : Supprimer en deux gestes, puis Annuler, « robotique » revenu`)
    await f.getByRole("button", { name: "Modifier développeur web" }).click()
    const champ = f.getByRole("textbox", { name: "Votre projet : développeur web" })
    await champ.fill("développeur de jeux")
    await champ.press("Enter")
    await f.getByText("développeur de jeux", { exact: true }).waitFor()
    check(true, `${cote} : Modifier, enregistré à Entrée`)
    await f.getByRole("button", { name: "Ajouter dans Ce que vous voulez éviter" }).click()
    check((await f.getByText("N'écrivez pas ici").count()) === 0, `${cote} : aucune phrase santé sous le champ d'ajout`)
    await capture(p, `${cote}-4-ajouter`, f)
    await f.getByRole("button", { name: "Annuler l'ajout" }).click()
    await f.getByRole("button", { name: "Effacer la mémoire" }).click()
    const oubli = p.getByRole("dialog", { name: "Effacer la mémoire de Claire ?" }).filter({ visible: true })
    await oubli.waitFor()
    await capture(p, `${cote}-5-tout-oublier`, oubli)
    await oubli.getByRole("button", { name: "Annuler" }).click()
    await f.getByRole("button", { name: "Fermer" }).click()

    // ─── Éteindre, puis rallumer. ───
    await bloc.getByRole("switch", { name: "Mémoire de Claire" }).click()
    const eteindre = p.getByRole("dialog", { name: "Désactiver la mémoire ?" }).filter({ visible: true })
    await eteindre.waitFor()
    await capture(p, `${cote}-6-eteindre`, eteindre)
    await eteindre.getByRole("button", { name: "Annuler" }).click()
    check((await bloc.getByRole("switch").getAttribute("aria-checked")) === "true", `${cote} : Annuler laisse la mémoire allumée`)

    // ─── Sous la réponse : propositions, mise à jour, ajout à Ma liste. ───
    prochaineMemoire = { v: 1, lue: true, blocs_ecartes: [], a_change: true, liste_ajouts: [FICHE.id], liste_retraits: [], propositions: [{ n: 1, champ: "commune", type: "modif", valeur: "Bordeaux", avant: "Paris" }, { n: 2, champ: "interets", type: "retrait", valeur: "jeux vidéo" }] }
    await p.goto(`${BASE}/`)
    const q = p.getByRole("textbox", { name: "Votre question" }).filter({ visible: true }).first()
    await q.fill("Quelles formations à Bordeaux ?")
    await q.press("Enter")
    await p.waitForURL(/\/conversation\//)
    const sous = p.getByLabel("Ce que Claire a noté").filter({ visible: true }).first()
    await sous.waitFor({ timeout: 30_000 })
    const tour = tours.at(-1)
    await capture(p, `${cote}-7-sous-la-reponse`, sous)
    check(await sous.getByText("Remplacer Paris par Bordeaux dans votre profil ?").isVisible(), `${cote} : « Remplacer Paris par Bordeaux dans votre profil ? »`)
    await sous.getByRole("button", { name: "Confirmer" }).first().click()
    await sous.getByText("Enregistrement…").waitFor()
    check(true, `${cote} : Confirmer avant l'envoi : « Enregistrement… »`)
    check((await avisSur(tour)) === 200, `${cote} : avis du tour, 200`)
    check((await envoi(tour, { propositions: prochaineMemoire.propositions.map((x) => ({ n: x.n, champ: x.champ, type: x.type, valeur: x.valeur })), liste: { ajouts: [FICHE.id], retraits: [] }, changements: [] })) === 204, `${cote} : envoi signé, 204`)
    await sous.getByText(/Profil mis à jour\./).waitFor({ timeout: 15_000 })
    check((await sous.getByText("Votre profil a été mis à jour.", { exact: false }).count()) === 0, `${cote} : après Confirmer, « Votre profil a été mis à jour. » se tait (pas de redite)`)
    await sous.getByRole("button", { name: "Ignorer" }).click()
    await sous.getByText("Aucune modification.").waitFor()
    check(!/C'est noté|D'accord|Un instant|Claire a ajouté|Claire a mis à jour/.test(await sous.textContent()), `${cote} : sous la réponse, aucun texte au ton de conversation`)
    await capture(p, `${cote}-8-oui-non`, sous)
    const vue = (await api(p, "/v1/memoire")).corps
    check(JSON.stringify(vue.rubriques).includes("Bordeaux"), `${cote} : le Oui a écrit Bordeaux dans la mémoire`)
    const histo = await p.evaluate(() => window.localStorage.getItem("orientai_history_v2") ?? "")
    check(!histo.includes("propositions") && !histo.includes("Bordeaux\",\"avant"), `${cote} : rien de \`memoire\` dans orientai_history_v2 (M-PR15)`)
    await p.reload()
    await p.getByText("Voici quelques pistes").filter({ visible: true }).first().waitFor()
    check((await p.getByLabel("Ce que Claire a noté").count()) === 0, `${cote} : après rechargement, plus de boutons`)

    // ─── Ma liste : « Ajoutée par Claire ». ───
    await p.goto(`${BASE}/mes-possibilites`)
    await p.getByText("Ajoutée par Claire").filter({ visible: true }).first().waitFor({ timeout: 30_000 })
    await capture(p, `${cote}-9-ajoutee-par-claire`)
    check(true, `${cote} : Mes possibilités, « Ajoutée par Claire »`)

    // ─── break-ui : la feuille au pire, puis les lignes sous la réponse au pire, à 320 px au téléphone et 1024 px à l'ordinateur. ───
    await p.setViewportSize(cote === "tel" ? { width: 320, height: 700 } : { width: 1024, height: 768 })
    const pire = "é".repeat(120)
    await geste(p, { geste: "modifier", champ: "projet", valeur: pire })
    for (let k = 0; k < 9; k++) await geste(p, { geste: "ajouter", champ: "voeux", valeur: `${String(k)}${"é".repeat(119)}` })
    // 3 intérêts déjà là : 7 de plus pour arriver au plafond de 10, sans un refus de trop.
    for (let k = 0; k < 7; k++) await geste(p, { geste: "ajouter", champ: "interets", valeur: `${String(k)}${"é".repeat(59)}` })
    for (let k = 0; k < 6; k++) await geste(p, { geste: "modifier", champ: "commune", valeur: `${k}${"é".repeat(79)}` })
    // Le serveur plafonne les intérêts à 10 (memoire.ts, LISTES) : les 20 de l'ordre 2026-11-15-1137 passent par une lecture interceptée de la vue,
    // la seule doublure de ce script ; tout le reste est la vraie base.
    await p.route("**/api/v1/memoire", async (route) => {
      const r = await route.fetch()
      const vue = await r.json()
      const interets = vue.rubriques.find((x) => x.champ === "interets")
      if (interets) interets.elements = Array.from({ length: 20 }, (_, k) => ({ valeur: `${k}${"é".repeat(59)}`, libelle: `${k}${"é".repeat(59)}`, origine: "eleve", le: new Date().toISOString() }))
      vue.rubriques = vue.rubriques.filter((x) => x.champ !== "a_eviter")
      await route.fulfill({ response: r, json: vue })
    })
    await p.goto(`${BASE}/compte`)
    await bloc.getByRole("button", { name: "Consulter et modifier" }).click()
    await f.waitFor()
    // 59 « é » : les intérêts seuls (les vœux du pire en ont 119).
    check((await f.getByRole("button", { name: /^Modifier \d+é{59}$/ }).count()) === 20, `${cote} : break-ui, 20 intérêts affichés`)
    check((await f.getByRole("region", { name: "Ce que vous voulez éviter" }).textContent()).includes("Aucune information."), `${cote} : break-ui, rubrique vide montrée`)
    const bad = await deborde(f)
    check(bad.length === 0, `${cote} : break-ui, feuille au pire sans débordement${bad.length ? ` (${bad.slice(0, 4).join(", ")})` : ""}`)
    await capture(p, `${cote}-10-feuille-pire`, f)
    await f.getByRole("button", { name: /^Modifications récentes/ }).click()
    await f.getByRole("button", { name: /^Modifier 0é{59}$/ }).click()
    const champPire = f.getByRole("textbox", { name: /^Ce qui vous intéresse : 0é/ })
    await champPire.scrollIntoViewIfNeeded()
    const bad3 = await deborde(f)
    check(bad3.length === 0, `${cote} : break-ui, ligne ouverte et changements dépliés au pire sans débordement${bad3.length ? ` (${bad3.slice(0, 4).join(", ")})` : ""}`)
    // Témoin positif du contrôle des champs : le même champ forcé à 2000 px doit être vu.
    await champPire.evaluate((x) => { x.style.width = "2000px" })
    const temoin = await deborde(f)
    await champPire.evaluate((x) => { x.style.width = "" })
    check(temoin.some((x) => x.startsWith("INPUT")), `${cote} : témoin, un champ forcé à 2000 px est vu débordant (${temoin.length})`)
    await capture(p, `${cote}-10b-ligne-ouverte-pire`, champPire.locator(".."))
    await p.unroute("**/api/v1/memoire")
    await f.getByRole("button", { name: "Fermer" }).click()
    prochaineMemoire = { v: 1, lue: true, blocs_ecartes: [], a_change: true, liste_ajouts: [FICHE.id], liste_retraits: [], propositions: [1, 2, 3].map((n) => ({ n, champ: "voeux", type: "retrait", valeur: `${n}${"é".repeat(119)}` })) }
    await p.goto(`${BASE}/`)
    await q.fill("Et pour mes vœux ?")
    await q.press("Enter")
    await p.waitForURL(/\/conversation\//)
    await sous.waitFor({ timeout: 30_000 })
    const bad2 = await deborde(sous)
    check(bad2.length === 0, `${cote} : break-ui, trois propositions au plus long sans débordement${bad2.length ? ` (${bad2.slice(0, 4).join(", ")})` : ""}`)
    await capture(p, `${cote}-11-sous-la-reponse-pire`, sous)

    // Le navigateur journalise chaque statut d'erreur (« Failed to load resource ») : ceux des deux réponses attendues ci-dessous ne comptent pas.
    const consoleInattendue = s.consoleErrors.filter((x) => !/status of (409|423) /.test(x))
    check(consoleInattendue.length === 0, `${cote} : 0 erreur console hors 409 et 423 attendus${consoleInattendue.length ? ` (${consoleInattendue.slice(0, 2).join(" | ")})` : ""}`)
    // Attendus : le 409 du Oui avant l'envoi ; le 423 de l'écriture de la conversation tant que l'avis du tour n'est pas arrivé (conversations.ts,
    // `en_attente`), que ce script poste à la main après le clic.
    const inattendues = enErreur.filter((x) => !x.startsWith("409 POST /api/v1/memoire/reponse") && !/^423 PUT \/api\/v1\/conversations\//.test(x))
    check(inattendues.length === 0, `${cote} : aucune réponse en erreur hors le 409 attendu${inattendues.length ? ` (${inattendues.slice(0, 3).join(", ")})` : ""}`)
  }

  // ─── La question de reprise (lot 2) : un appareil sans marque, avec une formation enregistrée sans compte. ───
  const s = await launchPage({ device: "mobile", initStorage: { orientai_possibilites_v1: JSON.stringify({ version: 1, items: [{ id: "psup:32042", ajoute_le: "2026-11-01T10:00:00.000Z", maj_le: "2026-11-01T10:00:00.000Z", instantane: { nom: "Licence Informatique", espace: "parcoursup" } }] }) } })
  pages.push(s)
  await eleve(s.page, `memoire-reprise-${process.pid}@exemple.test`)
  await s.page.goto(`${BASE}/mes-possibilites`)
  const question = s.page.getByText("1 formation est enregistrée sur cet appareil. L'ajouter à votre liste ?", { exact: true }).filter({ visible: true }).first()
  await question.waitFor({ timeout: 30_000 })
  await capture(s.page, "tel-12-question-de-reprise")
  // Une seule fois à l'écran : le bloc de la page, pas un toast en plus (défaut trouvé à la lecture des captures du 15/11).
  check((await s.page.getByText("1 formation est enregistrée sur cet appareil. L'ajouter à votre liste ?", { exact: true }).filter({ visible: true }).count()) === 1, "lot 2 : la question n'apparaît qu'une fois sur Mes possibilités")
  check(true, "lot 2 : la question de reprise s'affiche sur un appareil sans marque")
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
