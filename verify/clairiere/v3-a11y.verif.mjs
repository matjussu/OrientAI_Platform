/**
 * Gate a11y de la V3 (ordre 2026-11-09-1225, pièce 2) : axe-core dans Chromium sur chaque page du site et chaque écran
 * dessiné du parcours, au téléphone (390 = iPhone 16e de Matteo) et à l'ordinateur (1280). Remplace l'ancien
 * `vitest --testNamePattern "a11y"`, qui jouait 0 test depuis le retrait de l'ancienne interface (run 38913750632 du
 * 16/10 : 302 tests ignorés, étape verte).
 *   BASE=http://localhost:4421 node verify/clairiere/v3-a11y.verif.mjs
 *
 * Mêmes pages et mêmes écrans que v3-telephone.verif.mjs, tirés des mêmes sources. axe tourne dans un vrai navigateur :
 * il lit les couleurs rendues (contraste), ce que jsdom ne sait pas faire. Les animations finies sont attendues avant
 * la mesure (accueil.verif.mjs, 15/10 : une bulle en fondu se lit dans un mélange de couleurs).
 *
 * Rouge si :
 *   - une violation n'est pas dans v3-a11y-exceptions.json (format, écran, règle et cible exacts) ;
 *   - une exception ne se reproduit plus (elle se retire avec son correctif, sinon elle couvrirait un défaut futur) ;
 *   - le nombre d'écrans mesurés n'est pas celui attendu, calculé depuis les sources (une preuve sur zéro écran, ou sur
 *     moins d'écrans que prévu, ne prouve rien).
 * Rapport : reports/axe.json (artefact de la CI).
 *
 * Leviers de falsification (règle 9), chacun doit rougir :
 *   SABOTAGE=axe  : pose un bouton sans nom accessible dans chaque écran (button-name) ;
 *   SABOTAGE=zero : ne mesure aucun écran (l'ancien gate vert sur rien).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"

import { chromium } from "@playwright/test"

const BASE = process.env.BASE || "http://localhost:4421"
const sabotage = process.env.SABOTAGE
const AXE = createRequire(createRequire(import.meta.url).resolve("vitest-axe")).resolve("axe-core/axe.min.js")
const TAGS = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]
const lire = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), "utf8"))
const ECRANS = Object.keys(lire("../../src/components/parcours/gen/etats-ecrans.gen.json"))
const EXCEPTIONS = lire("./v3-a11y-exceptions.json").exceptions
const cle = (format, ecran, regle, cible) => `${format}|${ecran}|${regle}|${cible}`
const MOI = { connecte: true, offre: "gratuit", reste: 5, retour_le: null, pause: null, mineur: false, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: "lea@exemple.fr", prenom: "Léa", classe: "terminale", voie: "generale", notifications: false, appareil_marque: null, relecture: true, relecture_montree: true }
const t = "2026-11-07T09:00:00.000Z"
const CONV = JSON.stringify({ version: 2, conversations: [{ id: "c1", title: "Licence ou BUT en informatique ?", createdAt: t, updatedAt: t, messages: [{ id: "m1", role: "user", content: "Licence ou BUT en informatique ?", createdAt: t }, { id: "m2", role: "assistant", content: "Les deux mènent à l'informatique.", createdAt: t }] }] })
const PAGES = ["/", "/echeances", "/mes-possibilites", "/reglages", "/rendez-vous", "/compte", "/conversation/c1"]
const FORMATS = [
  { nom: "tel", vue: { width: 390, height: 844 }, tactile: true, scenes: ECRANS.filter((e) => e.endsWith("-tel")) },
  { nom: "ordi", vue: { width: 1280, height: 860 }, tactile: false, scenes: ECRANS.filter((e) => !e.endsWith("-tel")) },
]
const ATTENDUS = FORMATS.reduce((n, f) => n + PAGES.length + f.scenes.length, 0)

let mesures = 0
const vues = new Set()
const rouges = []
const rapport = []

async function axe(page) {
  await page.evaluate((s) => {
    if (s !== "axe") return
    const b = document.createElement("button")
    b.setAttribute("data-sabotage", "")
    // Le premier conteneur VISIBLE : au téléphone, le premier `main` du document est celui de l'ordinateur, masqué, et
    // axe ignore ce qui est caché (levier aveugle sur les 7 pages du téléphone, mesuré le 09/11).
    const visible = [...document.querySelectorAll("main, .scene, [data-parcours]")].find((el) => el.checkVisibility())
    ;(visible ?? document.body).prepend(b)
  }, sabotage)
  await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished)))
  await page.addScriptTag({ path: AXE })
  return page.evaluate(async (tags) => (await window.axe.run(document, { runOnly: { type: "tag", values: tags } })).violations
    .flatMap((v) => v.nodes.map((n) => ({ regle: v.id, cible: n.target.join(" "), message: n.any[0]?.message ?? v.help }))), TAGS)
}

const nav = await chromium.launch()
for (const f of FORMATS) {
  if (sabotage === "zero") break
  const ctx = await nav.newContext({ viewport: f.vue, reducedMotion: "reduce", hasTouch: f.tactile })
  await ctx.addInitScript((c) => { try { localStorage.setItem("orientai_history_v2", c) } catch {} }, CONV)
  const p = await ctx.newPage()
  await p.route("**/api/v1/moi", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(MOI) }))
  const cibles = [
    ...PAGES.map((u) => ({ nom: u, url: `${BASE}${u}`, pret: 'html[data-coquille="prete"]', etat: "attached" })),
    ...f.scenes.map((e) => ({ nom: e, url: `${BASE}/essai-scene?ecran=${e}&nu=1`, pret: ".scene", etat: "visible" })),
  ]
  for (const c of cibles) {
    await p.goto(c.url, { waitUntil: "domcontentloaded", timeout: 180000 })
    await p.waitForSelector(c.pret, { state: c.etat, timeout: 120000 })
    await p.waitForTimeout(300)
    const violations = await axe(p)
    mesures++
    rapport.push({ format: f.nom, ecran: c.nom, violations })
    for (const v of violations) {
      const k = cle(f.nom, c.nom, v.regle, v.cible)
      if (EXCEPTIONS.some((e) => cle(e.format, e.ecran, e.regle, e.cible) === k)) vues.add(k)
      else rouges.push(`${f.nom} ${c.nom} : ${v.regle} sur ${v.cible} (${v.message})`)
    }
  }
  await ctx.close()
}
await nav.close()

mkdirSync(new URL("../../reports/", import.meta.url), { recursive: true })
writeFileSync(new URL("../../reports/axe.json", import.meta.url), JSON.stringify({ attendus: ATTENDUS, mesures, ecrans: rapport }, null, 1))

for (const e of EXCEPTIONS) {
  if (!vues.has(cle(e.format, e.ecran, e.regle, e.cible))) rouges.push(`exception périmée, à retirer de v3-a11y-exceptions.json : ${e.format} ${e.ecran} ${e.regle} ${e.cible}`)
}
if (mesures !== ATTENDUS) rouges.push(`${mesures} écrans mesurés sur ${ATTENDUS} attendus`)
for (const r of rouges) console.log(`FAIL ${r}`)
console.log(`${mesures} écrans mesurés sur ${ATTENDUS} attendus (${PAGES.length} pages et ${(ATTENDUS - 2 * PAGES.length) / 2} écrans du parcours, par format) ; ${vues.size} exceptions connues vues sur ${EXCEPTIONS.length} ; ${rouges.length} rouges`)
process.exit(rouges.length ? 1 : 0)
