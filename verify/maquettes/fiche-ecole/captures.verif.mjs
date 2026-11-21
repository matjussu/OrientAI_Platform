/**
 * MAQUETTE (ordre 2026-11-21-1500, B593 à B595) : captures de la fiche d'école, état actuel et variantes A et B, sur 3 fiches
 * réelles de la base servie (donnees.json, écrit par generer_donnees.py ; base 6c6761484548).
 *
 * Le harness injecte la maquette dans la réponse de /api/v2/fiches : `maquette_ecole` (données de la base) et
 * `maquette_variante` (« A » ou « B »). Pour l'état actuel, ces deux blocs sont retirés : la fiche est celle que la route
 * sert aujourd'hui. Le flux de conversation est simulé dans la page ; aucun modèle, aucun tour payant.
 *
 * Ordinateur 1280 px : la fiche entière (fenêtre agrandie à la hauteur du contenu), 3 fiches x 3 états.
 * Téléphone 390 x 844 : le haut de la feuille et la section de l'école, bachelor de l'ESSEC, variantes A et B.
 * Contrôles : 0 erreur de page ni de console ; titre sans « Formation des écoles de commerce » dans les variantes ; aucun
 * « RNCP » lu hors de la ligne des sources dans les variantes ; les quatre sujets présents (diplôme, prix, places, après).
 *
 *   BASE=http://localhost:4410 CAPTURES=dossier node verify/maquettes/fiche-ecole/captures.verif.mjs
 */
import { mkdirSync, readFileSync } from "node:fs"

import { launchPage, makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

import { fluxOuvert } from "../../clairiere/etats-lot1.mjs"

const BASE = process.env.BASE || "http://localhost:4410"
const CAPTURES = process.env.CAPTURES || "verify/maquettes/fiche-ecole/captures"
mkdirSync(CAPTURES, { recursive: true })
const { check, done } = makeCheck()
const D = JSON.parse(readFileSync(new URL("./donnees.json", import.meta.url), "utf8"))
const NOMS = { "psup:26156": "essec-bachelor", "psup:26129": "psb-titre-generique", "psup:12043": "egc-sans-devenir" }
const TRAMES = [
  { type: "sources", sources: [] },
  { type: "formations", ...D.trame },
  { type: "token", content: "Voici trois écoles de commerce pour comparer.\n\nSources :\n" },
  { type: "done", latency_ms: 1200, conversation_id: "6a1f2c3d-4e5b-4c7d-8e9f-0a1b2c3d4e5f", version: "v2w", secours: "aucun",
    court_circuit: false, aide: null, tour_id: "tour-maquette" },
]
const fichesPour = (variante) =>
  D.fiches.map((f) => {
    const { maquette_ecole, ...reste } = f
    return variante === "actuel" ? reste : { ...reste, maquette_ecole, maquette_variante: variante }
  })
const finies = (page) =>
  page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => null))))

async function session(variante, vue) {
  const taille = vue === "ordi" ? { width: 1280, height: 800 } : { width: 390, height: 844 }
  const s = await launchPage({ device: taille, hasTouch: vue === "tel", navigateur: "chromium" })
  const p = s.page
  p.setDefaultTimeout(30000)
  const erreurs = []
  p.on("console", (m) => m.type() === "error" && erreurs.push(m.text()))
  p.on("pageerror", (e) => erreurs.push(`page : ${e}`))
  await fluxOuvert(p, TRAMES)
  await p.route("**/api/v1/titre", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ titre: "Écoles de commerce" }) }))
  const fiches = fichesPour(variante)
  await p.route("**/api/v2/fiches**", (r) => {
    const ids = new URL(r.request().url()).searchParams.get("ids").split(",")
    const rendues = fiches.filter((f) => ids.includes(f.id))
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ fiches: rendues, inconnus: ids.filter((i) => !rendues.some((f) => f.id === i)) }) })
  })
  const mise = vue === "ordi" ? ".cq-ordi" : ".cq-tel"
  await p.goto(BASE + "/")
  await p.waitForSelector('html[data-coquille="prete"]')
  await p.locator(mise).getByLabel("Votre question").fill("Quelles écoles de commerce après le bac ?")
  await p.locator(mise).getByRole("button", { name: "Envoyer" }).click()
  await p.waitForURL(/\/conversation\//)
  await p.locator(`${mise} a[href^="#fiche-"]`).first().waitFor()
  return { s, p, mise, erreurs }
}

async function ouvrir(p, mise, id) {
  const fiche = p.locator(`${mise} .fiche`)
  if (await fiche.count()) {
    await p.keyboard.press("Escape")
    await fiche.waitFor({ state: "detached" }).catch(() => {})
  }
  await p.locator(`${mise} a[href="#fiche-${id}"]`).click()
  await fiche.locator(".fiche-pied").waitFor()
  await finies(p)
  await p.mouse.move(0, 0)
  await p.evaluate(() => document.activeElement?.blur())
  return fiche
}

async function controler(fiche, variante, id) {
  const titre = (await fiche.locator("h3").innerText()).trim()
  const texte = await fiche.evaluate((el) => {
    const c = el.cloneNode(true)
    c.querySelectorAll(".mq-sources").forEach((n) => n.remove())
    return c.innerText
  })
  if (variante === "actuel") {
    check(!(await fiche.locator("[data-maquette]").count()), `actuel ${id} : aucune maquette (titre « ${titre} »)`)
    return
  }
  check(!/Formation des écoles de commerce/.test(titre), `${variante} ${id} : titre « ${titre} »`)
  check(!/RNCP/.test(texte), `${variante} ${id} : aucun « RNCP » lu hors de la ligne des sources`)
  check(/RNCP\d+/.test(await fiche.locator(".mq-sources").innerText()), `${variante} ${id} : la fiche RNCP reste citée dans les sources`)
  for (const sujet of [/diplôme/i, /PRIX|COÛT/i, /PLACES/i, /APRÈS/i]) check(sujet.test(texte), `${variante} ${id} : sujet ${sujet} présent`)
}

for (const variante of ["actuel", "A", "B"]) {
  const { s, p, mise, erreurs } = await session(variante, "ordi")
  for (const id of Object.keys(NOMS)) {
    const fiche = await ouvrir(p, mise, id)
    await controler(fiche, variante, id)
    // Fiche entière : la fenêtre grandit à la hauteur du contenu (corps sans défilement), puis revient à 800.
    const h = await fiche.evaluate((el) => {
      const c = el.querySelector(".fiche-corps2")
      return Math.ceil(el.getBoundingClientRect().top + el.scrollHeight - c.clientHeight + c.scrollHeight + 40)
    })
    await p.setViewportSize({ width: 1280, height: Math.max(800, h) })
    await finies(p)
    // La colonne suit la hauteur de la fenêtre : on retire le vide qui reste sous le contenu du corps.
    const vide = await fiche.evaluate((el) => {
      const c = el.querySelector(".fiche-corps2")
      const dernier = c.lastElementChild.getBoundingClientRect().bottom
      return Math.floor(c.getBoundingClientRect().bottom - dernier - 24)
    })
    if (vide > 0) await p.setViewportSize({ width: 1280, height: Math.max(800, Math.max(800, h) - vide) })
    await finies(p)
    await fiche.screenshot({ path: `${CAPTURES}/ordi-${NOMS[id]}-${variante}.png` })
    await p.setViewportSize({ width: 1280, height: 800 })
  }
  check(erreurs.length === 0, `ordi ${variante} : 0 erreur de page ni de console (${erreurs.slice(0, 2).join(" | ")})`)
  await s.close()
}

for (const variante of ["A", "B"]) {
  const { s, p, mise, erreurs } = await session(variante, "tel")
  const fiche = await ouvrir(p, mise, "psup:26156")
  await controler(fiche, variante, "psup:26156 (tel)")
  await p.screenshot({ path: `${CAPTURES}/tel-essec-bachelor-${variante}-haut.png` })
  await fiche.locator('[data-section="selon-ecole"]').evaluate((el) => el.scrollIntoView({ block: "start" }))
  await finies(p)
  await p.screenshot({ path: `${CAPTURES}/tel-essec-bachelor-${variante}-ecole.png` })
  const deborde = await fiche.evaluate((el) => el.querySelector(".fiche-corps2").scrollWidth - el.querySelector(".fiche-corps2").clientWidth)
  check(deborde <= 0, `tel ${variante} : aucun débordement horizontal (${deborde} px)`)
  check(erreurs.length === 0, `tel ${variante} : 0 erreur de page ni de console (${erreurs.slice(0, 2).join(" | ")})`)
  await s.close()
}
done()
