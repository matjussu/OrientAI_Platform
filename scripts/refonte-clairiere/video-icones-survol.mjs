/**
 * Vidéo Chromium de la démo des survols d'icônes (ordre 2026-10-17-1430, docs/refonte-clairiere/icones-survol).
 * Usage, serveur sur BASE, sortie webm dans DIR (puis ffmpeg : scale=1440:810:flags=lanczos, libx264) :
 *   node scripts/refonte-clairiere/video-icones-survol.mjs http://localhost:4473 /chemin/dossier
 */
import { launchPage, settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"
const [BASE, DIR] = process.argv.slice(2)
const s = await launchPage({ device: { width: 960, height: 540 } })
// Contexte du tournage : 960 x 540, agrandi ensuite par ffmpeg (Playwright ne met pas la densité à l'échelle).
const ctx = await s.browser.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1, recordVideo: { dir: DIR, size: { width: 960, height: 540 } } })
const p = await ctx.newPage()
// Pointeur visible dans la vidéo (Playwright n'enregistre pas le curseur) : injecté pour le tournage seulement.
await p.addInitScript(() => addEventListener("DOMContentLoaded", () => {
  const c = document.createElement("div")
  c.style.cssText = "position:fixed;left:0;top:0;width:12px;height:12px;margin:-6px 0 0 -6px;border-radius:50%;background:rgba(232,176,75,.55);box-shadow:0 0 0 2px #fff;pointer-events:none;z-index:99999;transition:transform 60ms linear"
  document.body.appendChild(c)
  addEventListener("mousemove", (e) => { c.style.transform = `translate(${e.clientX}px,${e.clientY}px)` })
}))
await p.goto(BASE + "/demo/icones-survol")
await settle(p)
await p.waitForTimeout(1500)
const passe = async (attente) => {
  for (const g of ["g-envoyer", "g-micro", "g-possibilites", "g-echeances", "g-rdv", "g-loupe"]) {
    await p.locator(`#${g}`).evaluate((e) => e.closest("section").scrollIntoView({ block: "center" }))
    await p.waitForTimeout(500)
    const cartes = p.locator(`section[aria-labelledby="${g}"] [data-variante]`)
    for (let i = 0; i < await cartes.count(); i++) {
      const cible = cartes.nth(i).locator(".di-scene").locator("button, a").first()
      const b = await cible.boundingBox()
      // Pointeur posé à côté de l'icône, pas dessus : bord gauche d'Envoyer, coin des boutons ronds, droite des liens.
      const classe = await cible.getAttribute("class")
      const [x, y] = classe === "envoyer" ? [b.x + 12, b.y + b.height - 8] : classe === "micro" || classe === "ico" ? [b.x + b.width - 4, b.y + b.height - 4] : [b.x + b.width - 30, b.y + b.height / 2]
      await p.mouse.move(x, y, { steps: 12 })
      await p.waitForTimeout(attente)
      await p.mouse.move(b.x + b.width / 2, b.y - 60, { steps: 6 })
      await p.waitForTimeout(250)
    }
  }
}
await passe(900)
await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(600)
await p.getByLabel("Ralentir quatre fois, pour bien voir").check()
await p.waitForTimeout(900)
await passe(2000)
await p.waitForTimeout(800)
const v = p.video()
await ctx.close()
await s.close()
console.log(await v.path())
