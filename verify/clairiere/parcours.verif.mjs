/**
 * Écrans du parcours, site contre atelier version 284 rendu par son vrai moteur. Mouvement réduit des deux côtés : la scène
 * au repos, le vent ne bouge pas (0 animation mesurée, étude v2, 6.4), donc deux captures se comparent au pixel.
 *   BASE=http://localhost:4420 [ECRANS=I9-1,I10-1] [SORTIE=dossier] node verify/clairiere/parcours.verif.mjs
 * Sort rouge si un écran dépasse SEUIL pixels (0 par défaut). Levier de falsification : SABOTAGE=1 décale le titre du site de
 * 1 px, la comparaison doit rougir.
 */
import { chromium } from "/home/matteo_linux/projets/.claude/verify-kit/node_modules/@playwright/test/index.mjs"
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"

import { captureStable, compterEcarts } from "./exact.mjs"
import { ATELIER, routerAtelier, tailleEcran, urlAtelier } from "./parcours-reference.mjs"

const BASE = process.env.BASE || "http://localhost:4420"
const SEUIL = Number(process.env.SEUIL ?? 0)
const SORTIE = process.env.SORTIE
if (SORTIE) mkdirSync(SORTIE, { recursive: true })
const tous = readdirSync(ATELIER).filter((n) => /^I(9|10|11|12|13|15)-.*\.dc\.html$/.test(n)).map((n) => n.replace(".dc.html", ""))
const motifs = process.env.ECRANS?.split(",")
const ecrans = motifs ? tous.filter((e) => motifs.some((m) => e.startsWith(m))) : tous
if (!ecrans.length) throw new Error("aucun écran : une preuve sur zéro élément ne prouve rien")

const nav = await chromium.launch()
let rouges = 0
const bilan = {}
for (const e of ecrans) {
  const { w, h } = tailleEcran(e)
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce", deviceScaleFactor: 1 })
  const a = await ctx.newPage()
  await routerAtelier(a)
  await a.goto(urlAtelier(e))
  await a.waitForSelector(".scene")
  await a.evaluate(() => document.fonts.ready)
  await a.waitForTimeout(600)
  const s = await ctx.newPage()
  const erreurs = []
  s.on("pageerror", (x) => erreurs.push(String(x)))
  s.on("console", (m) => m.type() === "error" && erreurs.push(m.text()))
  await s.goto(`${BASE}/essai-scene?ecran=${e}&nu=1`, { timeout: 240000 })
  await s.waitForSelector('[data-foret="prete"]', { timeout: 60000 })
  await s.evaluate(() => document.fonts.ready)
  await s.waitForTimeout(600)
  // Le badge du serveur de développement n'existe pas dans le site construit.
  await s.addStyleTag({ content: "nextjs-portal { display: none !important }" })
  if (process.env.SABOTAGE) await s.addStyleTag({ content: "h1 { transform: translateY(1px) }" })
  const clip = { x: 0, y: 0, width: w, height: h }
  const [pa, ps] = [await captureStable(a, clip), await captureStable(s, clip)]
  const r = await compterEcarts(ctx, pa, ps)
  const n = r.pixels ?? -1
  if (SORTIE) {
    writeFileSync(join(SORTIE, `${e}.atelier.png`), pa)
    writeFileSync(join(SORTIE, `${e}.site.png`), ps)
  }
  const ok = n >= 0 && n <= SEUIL && !erreurs.length
  if (!ok) rouges++
  bilan[e] = n
  console.log(`${ok ? "OK " : "KO "} ${e} ${w}x${h} : ${n} pixels${erreurs.length ? `, ${erreurs.length} erreurs : ${erreurs[0].slice(0, 160)}` : ""}`)
  await ctx.close()
}
await nav.close()
if (SORTIE) writeFileSync(join(SORTIE, "bilan.json"), JSON.stringify(bilan, null, 1))
console.log(`${ecrans.length - rouges} verts sur ${ecrans.length}`)
process.exit(rouges ? 1 : 0)
