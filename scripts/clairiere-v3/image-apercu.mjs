// Image d'aperçu des liens partagés (Open Graph), ordre 2026-11-10-1600 : même composition que l'en-tête des e-mails
// (entete-courriel.mjs, version « Vallon » choisie par Matteo 14723) au format 1200 x 630 attendu par les applications.
// Rend public/clairiere/apercu-liens.png : les couches du fond V3 portrait (fond-v3-portrait.gen.ts, non retouchées, recadrées
// sur la fenêtre 0 VY 600 315 du viewBox) et le lockup-sombre V3 officiel inséré tel quel (ratio 852/196), agrandi pour
// rester lisible dans une vignette.
// Usage : node scripts/clairiere-v3/image-apercu.mjs (Chromium de Playwright ; jamais WebKit sous WSL).
import { readFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { chromium } from "@playwright/test"

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")
const LARGEUR_LOGO = 176
const lockup = readFileSync(path.join(RACINE, "public/clairiere/v3/lockup-sombre.svg"), "utf8").replace(
  "<svg ",
  `<svg width="${LARGEUR_LOGO}" height="${((LARGEUR_LOGO * 196) / 852).toFixed(1)}" style="display:block" `,
)
const src = readFileSync(path.join(RACINE, "src/components/clairiere/accueil-v3/fond-v3-portrait.gen.ts"), "utf8")
const fond = JSON.parse(src.slice(src.indexOf("= {") + 2).trim().replace(/;?\s*$/, ""))
const L = 400, H = 210, VH = 315, VY = 470
const couches = fond.couches.map((c) => c.svg.replace(/viewBox="[^"]*"/, `viewBox="0 ${VY} 600 ${VH}"`).replace("<svg ", `<svg style="position:absolute;left:0;top:0" width="${L}" height="${H}" `)).join("")

const navigateur = await chromium.launch()
const page = await navigateur.newPage({ viewport: { width: L, height: H }, deviceScaleFactor: 3 })
await page.setContent(`<html><body style="margin:0"><div id="e" style="position:relative;width:${L}px;height:${H}px;background:#127A49;overflow:hidden">${couches}<div style="position:absolute;left:30px;top:26px">${lockup}</div></div></body></html>`)
await page.locator("#e").screenshot({ path: path.join(RACINE, "public/clairiere/apercu-liens.png") })
await navigateur.close()
console.log(`apercu-liens.png : ${L * 3} x ${H * 3}`)
