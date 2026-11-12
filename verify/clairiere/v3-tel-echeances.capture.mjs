/**
 * Captures des états d'Échéances et de Rendez-vous (chantier B1, ordre 2026-11-07-2016), même forme que
 * v3-telephone.capture.mjs : doublure de /api/v1/**, horloge fixe, mouvement réduit (MOUVEMENT=normal pour le mouvement).
 *   node verify/clairiere/v3-tel-echeances.capture.mjs <BASE> <LxH[,LxH...]> <sortie> <JEU>
 * Copie rejouable de travail/captures-tel.mjs (_orientai-ref/v3-telephone-2026-11-07/agents/echeances/).
 * JEU : "ouverts" (Échéances et « Bientôt », build comptes ouverts) ou "fermes" (page de réservation, build comptes fermés).
 * ETATS=<regex> restreint la liste. Par capture : image, DOM visible, erreurs de la console (sans filtre), débordement.
 * Aucune attente d'animation : rien ne bloque sur une boucle (incident de la nuit, chantier A2).
 */
import { chromium } from "/home/matteo_linux/projets/.claude/verify-kit/node_modules/@playwright/test/index.mjs"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"

const [BASE, TAILLES, OUT, JEU] = process.argv.slice(2)
const MOUV = process.env.MOUVEMENT === "normal" ? "no-preference" : "reduce"
const seulement = process.env.ETATS ? new RegExp(process.env.ETATS) : null

const moiDe = (o) => ({ connecte: true, offre: "gratuit", reste: 5, retour_le: null, pause: null, mineur: false, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: "camille.martin@exemple.fr", prenom: "camille", classe: "terminale", voie: "generale", notifications: false, appareil_marque: null, relecture: !o?.mineur, relecture_montree: !o?.mineur, ...o })
const VISITEUR = { connecte: false, offre: "gratuit", reste: 1, retour_le: null, pause: null, mineur: null, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: null, prenom: null, classe: null, voie: null, notifications: false, appareil_marque: null, relecture: false, relecture_montree: false }
const OFFRES = { prix: { mois: null, pack_parcoursup: null, pack_monmaster: null }, fin: { pack_parcoursup: "2027-09-09", pack_monmaster: null } }
const FAITES = JSON.stringify({ version: 1, completions: { "parcoursup-voeux-2027": { completedAt: "2026-11-06T10:00:00.000Z" } } })

// Rendez-vous : harnais de rendez-vous.verif.mjs (jour fictif 10/02/2027, résumé de l'atelier, deux conversations).
const RESUME = JSON.parse(readFileSync(new URL("../../src/lib/clairiere/rendez-vous-atelier.json", import.meta.url), "utf8")).resume
const t = "2027-02-10T10:00:00.000Z"
const msg = (c) => [{ id: `${c}0`, role: "user", content: `Question ${c}`, createdAt: t }, { id: `${c}1`, role: "assistant", content: "Réponse.", createdAt: t }]
const HISTOIRE = JSON.stringify({ version: 2, conversations: [
  { id: "c0", title: "Informatique après le bac à Toulouse", messages: msg("a"), createdAt: t, updatedAt: t },
  { id: "c1", title: "Devenir kiné : le parcours", messages: msg("b"), createdAt: t, updatedAt: "2027-02-09T10:00:00.000Z" },
] })
const H = { orientai_history_v2: HISTOIRE }

// [nom, chemin, moi, stockage, gestes, options]
const ETATS = JEU === "ouverts" ? [
  ["ech-terminale", "/echeances", moiDe({}), {}, []],
  ["ech-visiteur", "/echeances", VISITEUR, {}, []],
  ["ech-licence2", "/echeances", moiDe({ classe: "licence2" }), {}, []],
  ["ech-fait", "/echeances", moiDe({}), {}, ["fait"]],
  ["ech-coche", "/echeances", moiDe({}), {}, ["coche"]],
  ["ech-filtre", "/echeances", moiDe({}), {}, ["filtre"]],
  ["ech-bas", "/echeances", moiDe({}), { orientai_calendar_completions_v1: FAITES }, ["bas"]],
  ["rdv-bientot", "/rendez-vous", moiDe({}), {}, []],
  ["rdv-prevenu", "/rendez-vous", moiDe({}), {}, ["prevenir"]],
] : [
  ["rdv-reserver", "/rendez-vous", moiDe({}), H, ["resume"]],
  ["rdv-reserver-bas", "/rendez-vous", moiDe({}), H, ["resume", "bas"]],
  ["rdv-choix", "/rendez-vous", moiDe({}), H, ["resume", "choix"]],
  ["rdv-mois", "/rendez-vous", moiDe({}), H, ["resume", "mois"]],
  ["rdv-modifier", "/rendez-vous", moiDe({}), H, ["resume", "modifier"]],
  ["rdv-rien", "/rendez-vous", moiDe({}), H, ["resume", "rien"]],
  ["rdv-email-invalide", "/rendez-vous", moiDe({}), H, ["resume", "choix", "invalide", "bas"]],
  ["rdv-confirme", "/rendez-vous", moiDe({}), H, ["resume", "choix", "reserver"]],
  ["rdv-retour", "/rendez-vous", moiDe({}), H, ["resume", "choix", "reserver", "recharger"]],
  ["rdv-deplacer", "/rendez-vous", moiDe({}), H, ["resume", "choix", "reserver", "deplacer", "bas"]],
  ["rdv-sans-conversation", "/rendez-vous", moiDe({}), {}, []],
  ["rdv-resume-echec", "/rendez-vous", moiDe({}), H, [], { echec: true }],
]
const JOUR = JEU === "ouverts" ? new Date("2026-11-07T10:00:00+01:00") : new Date("2027-02-10T12:00:00+01:00")

async function geste(page, g, tel, erreurs) {
  const r = tel ? ".cq-tel" : ".cq-ordi"
  const T = { timeout: 6000 }
  const faire = async (f) => { try { await f() } catch (e) { erreurs.push(`geste ${g}: ${e.message.split("\n")[0]}`) } }
  if (g === "fait") await faire(() => page.locator(`${r} .btn-pe.creux`).first().click(T))
  if (g === "coche") await faire(() => page.locator(`${r} .mois-e .ech-ligne .coche`).first().click(T))
  if (g === "filtre") await faire(() => page.locator(`${r} .filtre`).nth(1).click(T))
  if (g === "prevenir") await faire(() => page.locator(`${tel ? '[data-rdv="tel"]' : '[data-rdv="ordi"]'} button:has-text("Me prévenir")`).first().click(T))
  if (g === "resume") await faire(() => page.locator(`${r} .resume-r`, { hasText: "L'élève cherche" }).waitFor(T))
  if (g === "choix") await faire(async () => { await page.locator(`${r} .jour[aria-label="jeu. 18 février"]`).click(T); await page.locator(`${r} .heure`, { hasText: "18 h 00" }).click(T) })
  if (g === "mois") await faire(() => page.locator(`${r} .lien-r`).first().click(T))
  if (g === "modifier") await faire(() => page.locator(`${r} .btn-r`).first().click(T))
  if (g === "rien") await faire(() => page.locator(`${r} .btn-lien`, { hasText: "Ne rien transmettre" }).click(T))
  if (g === "invalide") await faire(async () => { await page.locator(`${r} input[type="email"]`).fill("camille", T); await page.locator(`${r} .btn-reserver`).click(T) })
  if (g === "reserver") await faire(async () => { await page.locator(`${r} input[type="email"]`).fill("camille.martin@exemple.fr", T); await page.locator(`${r} .btn-reserver`).click(T); await page.locator(`${r} .prochaine`).waitFor(T) })
  if (g === "recharger") await faire(async () => { await page.reload({ waitUntil: "networkidle", timeout: 15000 }); await page.waitForSelector('html[data-coquille="prete"]', { state: "attached", timeout: 10000 }); await page.locator(`${r} .prochaine`).waitFor(T) })
  if (g === "deplacer") await faire(() => page.locator(`${r} .btn-pe.creux`).click(T))
  if (g === "bas") await faire(() => page.evaluate((r) => { const d = document.querySelector(`${r} .ech-defile, ${r} .rdv-defile`); if (d) d.scrollTop = d.scrollHeight }, r))
  await page.waitForTimeout(g === "resume" ? 300 : 800)
}

async function capturer(nav, w, h, out, [nom, chemin, moi, stockage, gestes, opts = {}]) {
  const tel = w < 768
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, reducedMotion: MOUV, deviceScaleFactor: 1, hasTouch: tel, isMobile: false })
  const page = await ctx.newPage()
  page.setDefaultTimeout(10000)
  await page.clock.setFixedTime(JOUR)
  const erreurs = []
  page.on("pageerror", (e) => erreurs.push(String(e)))
  page.on("console", (m) => m.type() === "error" && erreurs.push(m.text()))
  const json = (r, s, c) => r.fulfill({ status: s, contentType: "application/json", body: JSON.stringify(c) })
  await page.route("**/api/v1/**", async (r) => {
    const u = new URL(r.request().url()).pathname
    if (u === "/api/v1/moi") return json(r, 200, moi)
    if (u === "/api/v1/offres") return json(r, 200, OFFRES)
    if (u === "/api/v1/paiement/etat") return json(r, 200, { etat: "" })
    if (u === "/api/v1/summarize") {
      if (opts.echec) return json(r, 503, { error: "indisponible", code: "GATEWAY_UNAVAILABLE" })
      await new Promise((ok) => setTimeout(ok, 200))
      return json(r, 200, { summary: RESUME, model: "test", latency_ms: 1 })
    }
    return json(r, 200, { ok: true })
  })
  await page.addInitScript((s) => { try { for (const [k, v] of Object.entries(s)) if (!localStorage.getItem(k)) localStorage.setItem(k, v) } catch {} }, stockage)
  await page.goto(BASE + chemin, { waitUntil: "networkidle", timeout: 20000 }).catch((e) => erreurs.push("goto: " + e.message.split("\n")[0]))
  await page.waitForSelector('html[data-coquille="prete"]', { state: "attached", timeout: 10000 }).catch((e) => erreurs.push("prete: " + e.message.split("\n")[0]))
  await page.waitForTimeout(1200)
  for (const g of gestes) await geste(page, g, tel, erreurs)
  const dom = await page.evaluate(() => {
    const out = []
    const visite = (n, prof) => {
      if (n.nodeType === 3) { const t = n.textContent.replace(/\s+/g, " ").trim(); if (t) out.push(" ".repeat(prof) + JSON.stringify(t)); return }
      if (n.nodeType !== 1) return
      const tag = n.tagName.toLowerCase()
      if (["script", "style", "link", "meta", "noscript", "next-route-announcer", "template"].includes(tag)) return
      if (getComputedStyle(n).display === "none") return
      const attrs = [...n.attributes].filter((a) => !(tag === "iframe" && a.name === "name")).map((a) => `${a.name}=${JSON.stringify(a.value.replace(/localhost(%3A|:)\d+/g, "localhost"))}`).sort().join(" ")
      out.push(" ".repeat(prof) + `<${tag} ${attrs}>`)
      for (const c of n.childNodes) visite(c, prof + 1)
    }
    visite(document.body, 0)
    return out.join("\n")
  })
  const deborde = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth))
  await page.screenshot({ path: `${out}/${nom}.png` })
  writeFileSync(`${out}/${nom}.dom.txt`, dom)
  await ctx.close()
  return { etat: nom, erreurs, deborde }
}

const nav = await chromium.launch()
for (const taille of TAILLES.split(",")) {
  const [w, h] = taille.split("x").map(Number)
  const out = `${OUT}/${taille}`
  mkdirSync(out, { recursive: true })
  const res = []
  for (const e of ETATS) {
    if (seulement && !seulement.test(e[0])) continue
    const r = await capturer(nav, w, h, out, e)
    res.push(r)
    console.log(taille, e[0], "| erreurs:", r.erreurs.length, r.erreurs.join(" ; ").slice(0, 300), "| déborde:", r.deborde)
  }
  if (!res.length) throw new Error("aucun état capturé : une preuve sur zéro état ne prouve rien")
  writeFileSync(`${out}/resultats.json`, JSON.stringify(res, null, 2))
}
await nav.close()
