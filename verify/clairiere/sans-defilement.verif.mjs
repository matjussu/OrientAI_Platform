/**
 * Plus aucun défilement sur un écran d'ordinateur courant (Matteo 14319, 14320, 05/11) : tous les écrans dessinés du parcours, plus
 * les vraies pages du site, à trois tailles (Mon compte en est sorti le 07/11, décision 6 : voir plus bas). La taille de Matteo vient de ses captures, 1536 x 695 (écran 1536 x 864 à 125 %).
 *   BASE=http://localhost:4421 [TAILLES=1536x695] [ECRANS=I9-1,I10] node verify/clairiere/sans-defilement.verif.mjs
 * Levier de falsification : SABOTAGE=hauteur remet la scène à 790 px, la hauteur fixe d'avant ; SABOTAGE=barre remet la barre de progression à 84 px ;
 * SABOTAGE=focus retire le focus d'arrivée. Chacun doit rougir. Une preuve sur zéro écran échoue.
 */
import { readFileSync } from "node:fs"

import { chromium } from "@playwright/test"

import { defauts, repos } from "./fenetre.mjs"

const BASE = process.env.BASE || "http://localhost:4421"
const TAILLES = (process.env.TAILLES || "1536x695,1366x650,1280x720").split(",").map((t) => t.split("x").map(Number))
const motifs = process.env.ECRANS?.split(",")
const garde = (e) => !motifs || motifs.some((m) => e.startsWith(m))
const lire = (f) => JSON.parse(readFileSync(new URL(`../../src/components/parcours/gen/${f}`, import.meta.url), "utf8"))
const ecrans = Object.keys(lire("etats-ecrans.gen.json")).filter((e) => e.endsWith("-ordi") && garde(e))
// Échéances n'y est pas : une liste de 1 451 px (mesuré le 05/11), qui défile par nature et que ce lot ne touche pas.
const PAGES = motifs ? [] : ["/reglages", "/rendez-vous", "/mes-possibilites"]
const SABOTAGES = {
  hauteur: ".bas-scene { height: 790px !important }",
  barre: '.scene [role="img"][aria-label^="Étape"] { top: 84px !important }',
}
const sabotage = process.env.SABOTAGE

let total = 0
let rouges = 0
const dire = (ok, nom, detail = "") => {
  total++
  if (!ok) rouges++
  if (!ok) console.log(`FAIL ${nom}${detail ? " : " + detail : ""}`)
}
const MOI = { connecte: true, offre: "gratuit", reste: 5, retour_le: null, pause: null, mineur: false, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: "lea@exemple.fr", prenom: "Léa", classe: "Terminale", voie: "Générale", notifications: false, appareil_marque: null, relecture: true, relecture_montree: true }
const nav = await chromium.launch()
for (const [w, h] of TAILLES) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce" })
  const p = await ctx.newPage()
  // Les pages du site lues sans serveur de comptes : ce contrôle regarde la mise en page, pas les données.
  await p.route("**/api/v1/moi", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(MOI) }))
  const passer = async (nom, url, attente) => {
    await p.goto(`${BASE}${url}`, { waitUntil: "domcontentloaded", timeout: 180000 })
    await p.waitForSelector(attente, { timeout: 120000 })
    await p.waitForTimeout(280)
    if (SABOTAGES[sabotage]) await p.addStyleTag({ content: SABOTAGES[sabotage] })
    await repos(p)
    const d = await defauts(p)
    dire(d.length === 0, `${w}x${h} ${nom}`, d.slice(0, 4).join(" | "))
  }
  for (const e of ecrans) await passer(e, `/essai-scene?ecran=${e}&nu=1`, ".scene")
  // Mon compte n'y est plus : en V3 à l'ordinateur, il passe en deux colonnes et peut défiler (décision 6 de Matteo, 14570,
  // ordre 2026-11-07-1603 : « le zéro défilement ne valait que pour l'onboarding »). Mesuré le 07/11 : 714 à 843 px de contenu
  // pour 671 à 1536 x 695 avec Premium ou un pack. Les écrans du parcours et les pages du site restent gardés.
  for (const u of PAGES) await passer(u, u, "main")
  // Le curseur est prêt dès l'arrivée, sans clic : e-mail, code, date, prénom (recette du 05/11, 2.png).
  for (const [e, attendu] of [["I13-3-ordi", "courriel"], ["I13-5-ordi", "otp-champ"], ["I9-1-ordi", "otp-champ"], ["I9-4-ordi", "prenom"]]) {
    if (!garde(e)) continue
    await p.goto(`${BASE}/essai-scene?ecran=${e}&nu=1`, { waitUntil: "domcontentloaded", timeout: 180000 })
    await p.waitForSelector(".scene", { timeout: 120000 })
    await p.waitForTimeout(500)
    if (sabotage === "focus") await p.evaluate(() => document.activeElement?.blur())
    const actif = await p.evaluate(() => `${document.activeElement?.id} ${document.activeElement?.className}`)
    dire(actif.includes(attendu), `${w}x${h} ${e} : curseur prêt dans ${attendu}`, actif)
  }
  // Le retour au bord gauche de la colonne de contenu, sur la ligne du logo (1.png).
  for (const [e, colonne] of [["I13-3-ordi", ".pile .action"], ["I9-2-ordi", ".ca-tout"], ["I10-1-ordi", ".of-esc[data-o=mois]"], ["I10-3-ordi", ".of-esc[data-o=pack]"]]) {
    if (!garde(e)) continue
    await p.goto(`${BASE}/essai-scene?ecran=${e}&nu=1`, { waitUntil: "domcontentloaded", timeout: 180000 })
    await p.waitForSelector(".scene .retour", { timeout: 120000 })
    await p.waitForTimeout(900)
    const r = await p.evaluate((c) => {
      const b = (s) => document.querySelector(s)?.getBoundingClientRect()
      const ret = b(".retour")
      const logo = b('.scene img[alt="Clairière"]')
      return { ecart: Math.abs(ret.left - b(c).left), ligne: Math.abs(ret.top + ret.height / 2 - (logo.top + logo.height / 2)) }
    }, colonne)
    dire(r.ecart <= 6 && r.ligne <= 2, `${w}x${h} ${e} : retour au bord de la colonne`, JSON.stringify(r))
  }
  await ctx.close()
}
// Là où le défilement reste : la colonne du téléphone dans une fenêtre étroite. Avant, la carte sous le pointeur se soulevait et penchait pendant le défilement (mesuré le 05/11, 10 px de plus que ses voisines).
if (!motifs) {
  const ctx = await nav.newContext({ viewport: { width: 1100, height: 600 }, reducedMotion: "reduce" })
  const p = await ctx.newPage()
  await p.goto(`${BASE}/essai-scene?ecran=I9-5-tel&nu=1`, { waitUntil: "domcontentloaded", timeout: 180000 })
  await p.waitForSelector(".scene .of-esc", { timeout: 120000 })
  await p.waitForTimeout(1500)
  const b = await p.evaluate(() => { const r = document.querySelector(".of-esc").getBoundingClientRect(); return { x: r.left + r.width / 2, y: Math.min(r.top + 80, 560) } })
  await p.mouse.move(b.x, b.y)
  await p.waitForTimeout(100)
  await p.mouse.wheel(0, 60)
  await p.waitForTimeout(70)
  await p.mouse.move(b.x + 1, b.y)
  await p.waitForTimeout(30)
  const r = await p.evaluate(() => ({ s: document.querySelector(".bas-defile").scrollTop, survol: document.querySelector(".of-esc:hover")?.dataset.o ?? null }))
  dire(r.s > 0 && r.survol === null, "fenêtre étroite : aucune carte ne se soulève pendant le défilement", JSON.stringify(r))
  await ctx.close()
}
await nav.close()
if (!total) throw new Error("aucun contrôle joué : une preuve sur zéro élément ne prouve rien")
console.log(`${total - rouges} verts sur ${total}`)
process.exit(rouges ? 1 : 0)
