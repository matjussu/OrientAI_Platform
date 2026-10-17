/**
 * Logo et bouton de la barre, barre ouverte et repliée, sur les 6 pages de l'ordinateur (retour de Matteo du 17/10,
 * 13002 : « réaligner bien comme il faut pour que ça soit clean, vraiment c'est important »). Référence unique : le
 * symbole du lockup de la barre ouverte, (32 ; 36,5), 27 px, et la ligne du bouton « Replier le menu », y 30 sur 40 px
 * (coquille.css, « Ligne du titre barre repliée »). Pour chaque page :
 *   A. barre ouverte, le symbole du lockup (ses 27 premiers pixels) est à la référence ;
 *   B. barre repliée, le symbole est au même endroit, à 0,5 px près, et de même taille ;
 *   C. barre repliée, le bouton « Afficher le menu » est en (71 ; 30), 40 px, après le symbole ;
 *   D. Échéances, Mes possibilités, Rendez-vous, Réglages : le titre est centré sur la ligne du bouton (1 px près), et
 *      un sous-titre d'en-tête commence au même x que le titre ;
 *   E. 0 erreur console.
 * Chromium seul (décision Matteo 12995). SORTIE=<dossier> écrit une planche du coin haut gauche, ouverte et repliée.
 * Levier (règle 9) : VK_TEMOIN=decale décale le symbole replié de 2 px ; B doit rougir.
 *   BASE=http://localhost:4410 [SORTIE=<dossier>] [VK_TEMOIN=decale] node verify/clairiere/logo-alignement.verif.mjs
 */
import { execFileSync } from "node:child_process"
import { join } from "node:path"

import { launchPage, makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const BASE = process.env.BASE || "http://localhost:4410"
const SORTIE = process.env.SORTIE || ""
const TEMOIN = process.env.VK_TEMOIN || ""
const { check, done } = makeCheck()
const STOCKAGE = { orientai_profile_v1: JSON.stringify({ version: 1, profile: { firstName: "Camille", audience: "lyceen" } }) }
const SYMBOLE = { x: 32, y: 36.5, t: 27 }
const BOUTON = { x: 71, y: 30, t: 40 }
const flux = [
  { type: "sources", sources: [] },
  { type: "token", content: "Réponse de test." },
  { type: "done", latency_ms: 1, conversation_id: "x", version: "v2l", secours: "aucun", court_circuit: false, aide: null },
]
  .map((e) => `data: ${JSON.stringify(e)}\n\n`)
  .join("")

const rect = (p, sel) =>
  p.evaluate((s) => {
    const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length)
    if (!e) return null
    const b = e.getBoundingClientRect()
    return { x: b.x, y: b.y, l: b.width, h: b.height }
  }, sel)
const pres = (a, b, tol = 0.5) => a && Math.abs(a.x - b.x) <= tol && Math.abs(a.y - b.y) <= tol && Math.abs(a.l - b.t) <= tol && Math.abs(a.h - b.t) <= tol
const ecrit = (r) => (r ? `${r.x} ; ${r.y} ; ${r.l} x ${r.h}` : "absent")
const finScene = (p) => p.waitForSelector("html:not([data-scene-barre])", { state: "attached" })

const vignettes = []
for (const [nom, route] of [["accueil", "/"], ["conversation", null], ["echeances", "/echeances"], ["possibilites", "/mes-possibilites"], ["rendez-vous", "/rendez-vous"], ["reglages", "/reglages"]]) {
  const s = await launchPage({ device: { width: 1280, height: 800 }, initStorage: STOCKAGE })
  const p = s.page
  await p.route("**/api/v1/ask/stream", (r) => r.fulfill({ status: 200, contentType: "text/event-stream", body: flux }))
  await p.route("**/api/v1/titre", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ titre: "Titre simulé" }) }))
  if (TEMOIN === "decale") await p.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.append(Object.assign(document.createElement("style"), { textContent: ".logo-coin { translate: 2px 0 }" }))))
  await p.goto(BASE + (route ?? "/"), { waitUntil: "networkidle" })
  await p.waitForSelector('html[data-coquille="prete"]')
  if (!route) {
    await p.locator(".cq-ordi").getByLabel("Votre question").fill("Quelles licences d'informatique près de Lyon ?")
    await p.locator(".cq-ordi").getByRole("button", { name: "Envoyer" }).click()
    await p.waitForURL(/\/conversation\//)
    await p.locator(".cq-ordi .essentiel").getByText("Réponse de test.").waitFor({ timeout: 15000 })
  }
  // A : le symbole du lockup occupe ses 27 premiers pixels (lockup de 117 x 27, viewBox du symbole carré).
  const lockup = await rect(p, ".cq-ordi .side-haut img")
  const symOuvert = lockup && { x: lockup.x, y: lockup.y, l: lockup.h, h: lockup.h }
  check(pres(symOuvert, SYMBOLE), `${nom} : barre ouverte, symbole du lockup à la référence (${ecrit(symOuvert)})`)
  if (SORTIE) await p.screenshot({ path: join(SORTIE, `${nom}-ouverte.png`), clip: { x: 0, y: 0, width: 420, height: 100 } })
  await p.locator(".cq-ordi").getByRole("button", { name: "Replier le menu" }).click()
  await finScene(p)
  // Animations finies, sauf les infinies (la conversation en porte une) : sans ce filtre, l'attente ne finit jamais.
  await p.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => null))))
  // B, C
  // Symbole commun de la coquille (SymboleReplie) : l'image de la teinte affichée, et réellement visible.
  const sym = await rect(p, ".cq-ordi .logo-coin img")
  const opacite = await p.evaluate(() => { const e = document.querySelector(".cq-ordi .logo-coin"); return e ? [getComputedStyle(e).opacity, getComputedStyle(e).visibility].join(" ") : "absent" })
  check(opacite === "1 visible", `${nom} : barre repliée, symbole affiché (${opacite})`)
  const bouton = await p.evaluate(() => {
    const e = [...document.querySelectorAll('.cq-ordi [aria-label="Afficher le menu"]')].find((x) => getComputedStyle(x).visibility === "visible")
    if (!e) return null
    const b = e.getBoundingClientRect()
    return { x: b.x, y: b.y, l: b.width, h: b.height }
  })
  check(pres(sym, SYMBOLE), `${nom} : barre repliée, symbole au même endroit et de même taille (${ecrit(sym)})`)
  check(pres(bouton, BOUTON), `${nom} : barre repliée, bouton en (71 ; 30), 40 px (${ecrit(bouton)})`)
  // D
  if (route && route !== "/") {
    const h1 = await rect(p, ".cq-ordi h1:not(.vh)")
    const centre = h1 && h1.y + h1.h / 2
    check(h1 && Math.abs(centre - (BOUTON.y + BOUTON.t / 2)) <= 1, `${nom} : titre centré sur la ligne du bouton (centre ${centre})`)
    // Sous-titre d'en-tête (Rendez-vous) aligné sur le texte du titre, pas sur le bord du contenu.
    const sous = await p.evaluate(() => { const e = document.querySelector(".cq-ordi .poss-tete > div > p"); const t = document.querySelector(".cq-ordi .titre-ligne h1"); return e && t ? [e.getBoundingClientRect().x + parseFloat(getComputedStyle(e).paddingLeft), t.getBoundingClientRect().x] : null })
    if (sous) check(Math.abs(sous[0] - sous[1]) <= 0.5, `${nom} : sous-titre aligné sur le titre (${sous[0]} contre ${sous[1]})`)
  }
  if (SORTIE) {
    await p.mouse.move(640, 790)
    await p.screenshot({ path: join(SORTIE, `${nom}-repliee.png`), clip: { x: 0, y: 0, width: 420, height: 100 } })
    vignettes.push(nom)
  }
  check(s.consoleErrors.length === 0, `${nom} : 0 erreur console (${s.consoleErrors.slice(0, 2).join(" | ")})`)
  await s.close()
}

// Planche : une ligne par page, barre ouverte à gauche, repliée à droite, et deux repères rouges à x 32 et y 36,5.
if (SORTIE && vignettes.length) {
  const entrees = vignettes.flatMap((n) => ["-i", join(SORTIE, `${n}-ouverte.png`), "-i", join(SORTIE, `${n}-repliee.png`)])
  const lignes = vignettes.map((_, i) => `[${2 * i}:v][${2 * i + 1}:v]hstack=inputs=2[l${i}]`).join(";")
  const pile = vignettes.map((_, i) => `[l${i}]`).join("") + `vstack=inputs=${vignettes.length}`
  // Repères à x 32 et y 36,5 (pixels CSS ; captures au DPR du harnais), répétés sur chaque vignette.
  const dpr = await (async () => { const s = await launchPage({ device: { width: 1280, height: 800 } }); const d = await s.page.evaluate(() => devicePixelRatio); await s.close(); return d })()
  const reperes = [0, 420].map((dx) => `drawbox=x=${(dx + 32) * dpr}:y=0:w=1:h=ih:color=red@0.6:t=fill`).concat(vignettes.map((_, i) => `drawbox=x=0:y=${(i * 100 + 36.5) * dpr}:w=iw:h=1:color=red@0.6:t=fill`)).join(",")
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...entrees, "-filter_complex", `${lignes};${pile},${reperes}`, join(SORTIE, "planche-alignement.png")])
  console.log(join(SORTIE, "planche-alignement.png"))
}
done()
