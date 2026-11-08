// En-tête des e-mails V3, version B « Vallon » (ordre 2026-11-08-1420, choix de Matteo 14723).
// Rend public/clairiere/courriel/entete-vallon.png : les couches du fond V3 portrait (fond-v3-portrait.gen.ts, non retouchées,
// recadrées sur la fenêtre 0 470 600 300 du viewBox) et le lockup-sombre V3 officiel inséré tel quel (130 x 29,9, ratio 852/196).
// Image OPAQUE à 3x (1170 x 585) : le logo reste sur son vert même si un client inverse les couleurs autour en mode sombre.
// Usage : node scripts/clairiere-v3/entete-courriel.mjs (Chromium de Playwright ; jamais WebKit sous WSL).
import { readFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { chromium } from "@playwright/test"

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")
const lockup = readFileSync(path.join(RACINE, "public/clairiere/v3/lockup-sombre.svg"), "utf8").replace("<svg ", '<svg width="130" height="29.9" style="display:block" ')
const src = readFileSync(path.join(RACINE, "src/components/clairiere/accueil-v3/fond-v3-portrait.gen.ts"), "utf8")
const fond = JSON.parse(src.slice(src.indexOf("= {") + 2).trim().replace(/;?\s*$/, ""))
const L = 390, VY = 470, VH = 300, H = Math.round((L * VH) / 600)
const couches = fond.couches.map((c) => c.svg.replace(/viewBox="[^"]*"/, `viewBox="0 ${VY} 600 ${VH}"`).replace("<svg ", `<svg style="position:absolute;left:0;top:0" width="${L}" height="${H}" `)).join("")

const navigateur = await chromium.launch()
const page = await navigateur.newPage({ viewport: { width: L, height: H }, deviceScaleFactor: 3 })
await page.setContent(`<html><body style="margin:0"><div id="e" style="position:relative;width:${L}px;height:${H}px;background:#127A49;overflow:hidden">${couches}<div style="position:absolute;left:28px;top:22px">${lockup}</div></div></body></html>`)
await page.locator("#e").screenshot({ path: path.join(RACINE, "public/clairiere/courriel/entete-vallon.png") })
await navigateur.close()
console.log(`entete-vallon.png : ${L * 3} x ${H * 3}`)
