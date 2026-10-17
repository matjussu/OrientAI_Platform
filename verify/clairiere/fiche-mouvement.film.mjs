/**
 * Film du morceau 4 (ordre Jarvis 2026-10-17-1615) : depuis la conversation, ouvrir la fiche, la garder (marque-page),
 * appuyer sur un bouton, la fermer, puis garder une carte. Chromium 1280 x 800, souris.
 * Écrit SORTIE (webm) coupé au début du geste (le décor de la scène est retiré du film), à vitesse réelle ou ralentie
 * par --lent (mouvement.css).
 *   BASE=http://localhost:4431 LENT=1|4 SORTIE=fichier.webm node verify/clairiere/fiche-mouvement.film.mjs
 */
import { execFileSync } from "node:child_process"
import { mkdtempSync, renameSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { ouvrirScene } from "./fiche-mouvement.mesure.mjs"

const LENT = Number(process.env.LENT || 1)
const SORTIE = process.env.SORTIE
if (!SORTIE) throw new Error("SORTIE manquant")
const dossier = mkdtempSync(join(tmpdir(), "film-fiche-"))
const t0 = Date.now()
const { s, p, ouvrir } = await ouvrirScene({ entree: "conversation", lent: LENT, video: dossier })
const depart = (Date.now() - t0) / 1000
const pause = (ms) => p.waitForTimeout(ms * LENT)
// Curseur visible : Playwright ne filme pas le pointeur.
await p.addStyleTag({ content: "#curseur{position:fixed;z-index:99999;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:rgba(232,176,75,.55);border:2px solid #1F3D2B;pointer-events:none;transition:transform .08s}#curseur.bas{transform:scale(.7)}" })
await p.evaluate(() => {
  const c = Object.assign(document.createElement("div"), { id: "curseur" })
  document.body.append(c)
  addEventListener("mousemove", (e) => { c.style.left = e.clientX + "px"; c.style.top = e.clientY + "px" })
  addEventListener("mousedown", () => c.classList.add("bas"))
  addEventListener("mouseup", () => c.classList.remove("bas"))
})
const viser = async (loc) => {
  const b = await loc.boundingBox()
  await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 12 })
  return b
}
const appuyer = async (loc, tenir = 250) => {
  await viser(loc)
  await p.mouse.down()
  await pause(tenir)
  await p.mouse.up()
}
await p.mouse.move(640, 400)
await pause(600)
await appuyer(ouvrir, 150)
await pause(1400)
await appuyer(p.locator(".cq-ordi .fiche .btn-f.plein"), 150)
await pause(1200)
await appuyer(p.getByRole("button", { name: "Fermer la fiche" }), 150)
await pause(1400)
await appuyer(p.locator(".cq-ordi .carte-f .garder").nth(1), 150)
await pause(1200)
const v = await s.close()
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", String(Math.max(0, depart - 0.2)), "-i", v, "-c:v", "libvpx-vp9", "-b:v", "2M", SORTIE])
renameSync(v, join(dossier, "brut.webm"))
console.log(`film : ${SORTIE} (coupé à ${depart.toFixed(1)} s ; brut ${join(dossier, "brut.webm")})`)
