/**
 * Chantier téléphone, lot B (ordre 2026-10-21-0827, retours de Matteo du 21/10 sur iPhone 16e en Safari). Doigt réel par
 * CDP (Input.dispatchTouchEvent), Chromium seulement (jamais WebKit sous WSL), 390 x 844.
 *
 * B1, fiche formation ouverte depuis une carte de la conversation : « elles doivent avoir le même comportement que le
 * menu » (use-mouvement-menu.ts, mêmes seuils que menu-glisse.verif.mjs : 30 % de la hauteur ou 0,11 px/ms).
 *   1. elle monte à l'ouverture (même entrée que le menu) ;
 *   2. glissée depuis la poignée, elle suit le doigt et le voile s'éclaircit ;
 *   3. lâchée sous les seuils, elle revient en place et reste ouverte ;
 *   4. lâchée au-delà de 30 %, elle se range depuis sa position, la page redevient active, le focus revient à la carte ;
 *   5. corps défilé : un glissé vers le bas dans le corps le fait défiler, la feuille ne bouge pas ;
 *   6. corps tout en haut : le même glissé fait descendre la feuille, qui se range ;
 *   7. corps tout en haut, glissé vers le haut : le corps défile, la feuille ne bouge pas ;
 *   8. bouton Fermer, voile et Échap passent par la même sortie animée ;
 *   9. carte agrandie ouverte : un glissé dans la carte ne fait pas descendre la feuille.
 * B2, rangée « Vos questions » du menu : « qu'elles défilent jusqu'au bord du menu », défilement « peu fluide ».
 *  10. au repos, première carte à sa place (16 px du bord du menu) ;
 *  11. la rangée va d'un bord du menu à l'autre (rien ne coupe les cartes à 16 px du bord) ; en fin de course, la
 *      dernière carte finit à 16 px du bord droit ;
 *  12. défilement natif : un geste vif continue sur son élan après le lâcher ;
 *  13. un glissé vertical commencé sur la rangée range toujours le menu.
 *
 * Témoin de version : sur main 36c6319, 15 échecs (1, 2, 4, 6, 8, 11, 12 ; 21/10). Les contrôles verts sur main (3, 5,
 * 7, 9, 10, 13) gardent ce qui marchait déjà ; leurs leviers, dans ce script :
 *   SABOTAGE=corps : le corps de la fiche ne défile plus au doigt (touchmove arrêté) ; 5 et 7 doivent rougir ;
 *   SABOTAGE=carte : la carte agrandie perd data-sans-glisser ; 9 doit rougir.
 *
 *   BASE=http://localhost:4521 node verify/clairiere/telephone-gestes.verif.mjs
 */
import { launchPage, makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

import { ETATS } from "./etats-lot2.mjs"

const BASE = process.env.BASE || "http://localhost:4521"
const { check, done } = makeCheck()
const CAPTURES = process.env.CAPTURES || null
const SABOTAGE = process.env.SABOTAGE ?? null

const s = await launchPage({ device: { width: 390, height: 844 }, hasTouch: true })
const p = s.page
const cdp = await p.context().newCDPSession(p)
if (SABOTAGE === "corps")
  await p.addInitScript(() =>
    window.addEventListener("touchmove", (e) => e.target instanceof Element && e.target.closest(".fiche-corps2") && e.preventDefault(), { capture: true, passive: false }),
  )
const fin = () => p.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => null))))
const capture = async (nom) => CAPTURES && p.screenshot({ path: `${CAPTURES}/${nom}.png` })

async function glisser(x, y, dx, dy, { pas = 12, ms = 16, lacher = true } = {}) {
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] })
  for (let i = 1; i <= pas; i++) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + (dx * i) / pas, y: y + (dy * i) / pas }] })
    await p.waitForTimeout(ms)
  }
  if (lacher) await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
}
const lacher = () => cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })

// ---------- B1 : fiche ----------
const etat = ETATS["Conv-5-fiche-tel.dc.html"]
await p.clock.setFixedTime(new Date(etat.jour))
const stockage = await etat.stockage(p)
const fiche = p.locator(".cq-tel .fiche")
const etatFiche = () =>
  p.evaluate(() => {
    const f = document.querySelector(".cq-tel .fiche")
    if (!f) return null
    const v = f.previousElementSibling
    const c = f.querySelector(".fiche-corps2")
    return { ty: new DOMMatrixReadOnly(getComputedStyle(f).transform).f, voile: Number(getComputedStyle(v).opacity), h: f.getBoundingClientRect().height, haut: f.getBoundingClientRect().top, corps: c.scrollTop, corpsMax: c.scrollHeight - c.clientHeight }
  })
const pageActive = () => p.evaluate(() => !document.querySelector(".cq-tel > [data-page-tel]").inert)
// Hauteurs de la fiche image par image, du geste à son démontage.
const suivreHauts = () =>
  p.evaluate(() => {
    window.__hauts = []
    const lire = () => {
      const f = document.querySelector(".cq-tel .fiche")
      window.__hauts.push(f ? Math.round(f.getBoundingClientRect().top) : null)
      if (window.__hauts.length < 90) requestAnimationFrame(lire)
    }
    requestAnimationFrame(lire)
  })
const hauts = () => p.evaluate(() => window.__hauts)

async function ouvrirFiche({ suivre = false } = {}) {
  await p.goto(BASE + "/accessibilite")
  await p.evaluate((kv) => {
    localStorage.clear()
    for (const [k, v] of Object.entries(kv)) localStorage.setItem(k, JSON.stringify(v))
  }, stockage)
  await p.goto(BASE + etat.route)
  await p.waitForSelector('html[data-coquille="prete"]')
  if (suivre) {
    // Entrée : le geste de l'état clique la carte ; les images sont lues dès le clic.
    await p.evaluate(() => {
      window.__hauts = []
      const lire = () => {
        const f = document.querySelector(".cq-tel .fiche")
        if (f) window.__hauts.push(Math.round(f.getBoundingClientRect().top))
        if (window.__hauts.length < 40) requestAnimationFrame(lire)
      }
      requestAnimationFrame(lire)
    })
  }
  await etat.geste(p)
  await fin()
}
const poignee = async () => {
  const b = await fiche.boundingBox()
  return { x: b.x + b.width / 2, y: b.y + 14 }
}

// 1. Entrée.
await ouvrirFiche({ suivre: true })
const entree = await hauts()
let e = await etatFiche()
check(entree.length > 3 && entree[0] > e.haut + 50 && Math.abs(entree.at(-1) - e.haut) < 1, `1. la fiche monte à l'ouverture (haut ${entree[0]} à la 1re image, ${entree.at(-1)} à la fin, ${entree.length} images)`)
await capture("b1-fiche-ouverte")

// 2. Suivi du doigt.
let o = await poignee()
await glisser(o.x, o.y, 0, 120, { lacher: false })
e = await etatFiche()
check(Math.abs(e.ty - 120) <= 10, `2. la fiche suit le doigt (translateY ${e.ty.toFixed(1)} pour 120 px)`)
check(e.voile < 1 && e.voile > 0.6, `2. le voile s'éclaircit d'autant (opacité ${e.voile.toFixed(2)})`)
await capture("b1-fiche-glissee")
await lacher()
await p.waitForTimeout(600)

// 3. Sous les seuils : 10 % lentement.
await ouvrirFiche()
o = await poignee()
e = await etatFiche()
await glisser(o.x, o.y, 0, Math.round(e.h * 0.1), { pas: 20, ms: 60 })
await fin()
e = await etatFiche()
check(e !== null && Math.abs(e.ty) < 0.5 && Math.abs(e.voile - 1) < 0.01, `3. lâchée à 10 % lentement, la fiche revient en place (translateY ${e?.ty}, voile ${e?.voile})`)
check(!(await pageActive()), "3. la fiche reste ouverte, la page reste inerte")

// 4. Au-delà de 30 %.
o = await poignee()
await glisser(o.x, o.y, 0, Math.round(e.h * 0.4), { pas: 30, ms: 60, lacher: false })
const avant = await etatFiche()
await suivreHauts()
await lacher()
await fiche.waitFor({ state: "detached", timeout: 3000 }).catch(() => {})
const sortie4 = (await hauts()).filter((x) => x !== null)
check((await fiche.count()) === 0, "4. lâchée à 40 %, la fiche se range")
check(sortie4.length > 0 && Math.min(...sortie4) >= avant.haut - 1, `4. la sortie part de la position lâchée (haut ${avant.haut.toFixed(0)}, plus haut ensuite ${sortie4.length ? Math.min(...sortie4) : "aucune image"}, ${sortie4.length} images)`)
check(await pageActive(), "4. la page redevient active")
await p.waitForTimeout(100)
check(await p.evaluate(() => Boolean(document.activeElement?.closest(".carte-f"))), `4. le focus revient à la carte (${await p.evaluate(() => document.activeElement?.className || document.activeElement?.tagName)})`)

// 5. Corps défilé : le glissé vers le bas le fait remonter, la feuille reste.
await ouvrirFiche()
e = await etatFiche()
check(e.corpsMax > 100, `5. préalable : le corps de la fiche déborde (${e.corpsMax} px de course)`)
// Corps défilé jusqu'en bas (la course de la fiche de l'état : 148 px au 21/10).
const defile = await p.evaluate(() => { const c = document.querySelector(".cq-tel .fiche .fiche-corps2"); c.scrollTop = c.scrollHeight; return c.scrollTop })
const corpsBox = await p.locator(".cq-tel .fiche .fiche-corps2").boundingBox()
const cx = corpsBox.x + corpsBox.width / 2
const cy = corpsBox.y + corpsBox.height / 3
await glisser(cx, cy, 0, 150, { pas: 15, ms: 30, lacher: false })
e = await etatFiche()
await lacher()
check(e.corps < defile - 60, `5. corps défilé à ${defile} px : le glissé vers le bas le fait remonter (scrollTop ${e.corps})`)
check(Math.abs(e.ty) < 0.5, `5. la feuille ne bouge pas (translateY ${e.ty})`)
await p.waitForTimeout(800)
check((await fiche.count()) === 1, "5. la fiche reste ouverte")

// 7. Corps tout en haut, glissé vers le haut : le corps défile.
await p.evaluate(() => (document.querySelector(".cq-tel .fiche .fiche-corps2").scrollTop = 0))
await glisser(cx, cy + 150, 0, -150, { pas: 15, ms: 30, lacher: false })
e = await etatFiche()
await lacher()
check(e.corps > 60, `7. corps tout en haut, glissé vers le haut : le corps défile (scrollTop ${e.corps})`)
check(Math.abs(e.ty) < 0.5, `7. la feuille ne bouge pas (translateY ${e.ty})`)
await p.waitForTimeout(800)

// 6. Corps tout en haut, glissé vers le bas : la feuille descend et se range.
await p.evaluate(() => (document.querySelector(".cq-tel .fiche .fiche-corps2").scrollTop = 0))
await p.waitForTimeout(100)
await glisser(cx, cy, 0, 300, { pas: 20, ms: 30, lacher: false })
e = await etatFiche()
check(e.ty > 200 && e.corps === 0, `6. corps tout en haut, glissé vers le bas : la feuille descend (translateY ${e.ty.toFixed(0)} pour 300 px, scrollTop ${e.corps})`)
await lacher()
await fiche.waitFor({ state: "detached", timeout: 3000 }).catch(() => {})
check((await fiche.count()) === 0, "6. et se range au lâcher")

// 8. Bouton Fermer, voile, Échap : même sortie animée.
for (const [nom, geste] of [
  ["bouton Fermer", () => p.getByRole("button", { name: "Fermer la fiche" }).click()],
  ["voile", () => p.touchscreen.tap(195, 30)],
  ["Échap", () => p.keyboard.press("Escape")],
]) {
  await ouvrirFiche()
  await suivreHauts()
  await geste()
  await fiche.waitFor({ state: "detached", timeout: 3000 }).catch(() => {})
  const h = (await hauts()).filter((x) => x !== null)
  check((await fiche.count()) === 0 && h.length >= 4 && h.at(-1) > h[0] + 100, `8. ${nom} : la fiche sort en descendant (${h.length} images, haut ${h[0]} puis ${h.at(-1)})`)
}

// 9. Carte agrandie : le glissé y appartient à la carte.
await ouvrirFiche()
const vignette = p.locator(".cq-tel .fiche .f-carte")
if (await vignette.count()) {
  await vignette.click()
  const carte = p.locator(".cq-tel .fiche .carte-grande")
  await carte.waitFor()
  await fin()
  if (SABOTAGE === "carte") await carte.evaluate((c) => c.removeAttribute("data-sans-glisser"))
  const b = await carte.boundingBox()
  await glisser(b.x + b.width / 2, b.y + b.height / 2, 0, 200, { pas: 15, ms: 30, lacher: false })
  e = await etatFiche()
  await lacher()
  await p.waitForTimeout(600)
  check(e !== null && Math.abs(e.ty) < 0.5 && (await fiche.count()) === 1, `9. glissé dans la carte agrandie : la feuille ne bouge pas (translateY ${e?.ty ?? "fiche déjà rangée"}), la fiche reste ouverte`)
} else check(false, "9. préalable : la fiche de l'état a une vignette de carte")

// ---------- B2 : rangée « Vos questions » ----------
const t = new Date(etat.jour).toISOString()
const conversations = Array.from({ length: 6 }, (_, i) => ({ id: `c${i}`, title: `Question ${i + 1} sur les études après le bac`, createdAt: t, updatedAt: t, messages: [] }))
await p.goto(BASE + "/accessibilite")
await p.evaluate((c) => {
  localStorage.clear()
  localStorage.setItem("orientai_history_v2", JSON.stringify({ version: 2, conversations: c }))
}, conversations)
const nav = p.getByRole("navigation", { name: "Menu" })
async function ouvrirMenu() {
  await p.goto(BASE + "/")
  await p.waitForSelector('html[data-coquille="prete"]')
  await p.locator('.cq-tel button[aria-label="Menu"]').first().click()
  await nav.waitFor()
  await fin()
}
await ouvrirMenu()
const rangee = nav.getByRole("list", { name: "Vos questions récentes" })
const mesure = () =>
  rangee.evaluate((r) => {
    const n = r.closest("nav").getBoundingClientRect()
    const rb = r.getBoundingClientRect()
    const cartes = [...r.querySelectorAll("a")].map((a) => a.getBoundingClientRect())
    return { navG: n.left, navD: n.right, rG: rb.left, rD: rb.right, c0: cartes[0].left, cN: cartes.at(-1).right, sl: r.scrollLeft, max: r.scrollWidth - r.clientWidth }
  })
let m = await mesure()
check(Math.abs(m.c0 - (m.navG + 16)) < 0.5, `10. au repos, la première carte est à 16 px du bord du menu (${(m.c0 - m.navG).toFixed(1)} px)`)
await capture("b2-rangee-repos")
check(Math.abs(m.rG - m.navG) < 0.5 && Math.abs(m.rD - m.navD) < 0.5, `11. la rangée va d'un bord du menu à l'autre (gauche ${(m.rG - m.navG).toFixed(1)} px, droite ${(m.navD - m.rD).toFixed(1)} px du bord)`)
await rangee.evaluate((r) => (r.scrollLeft = r.scrollWidth))
m = await mesure()
check(Math.abs(m.navD - m.cN - 16) < 0.5, `11. en fin de course, la dernière carte finit à 16 px du bord droit (${(m.navD - m.cN).toFixed(1)} px)`)
await rangee.evaluate((r) => (r.scrollLeft = 120))
await capture("b2-rangee-defilee")
await rangee.evaluate((r) => (r.scrollLeft = 0))

// 12. Élan : geste vif, puis lecture de scrollLeft au lâcher et 400 ms plus tard.
const rb = await rangee.boundingBox()
await rangee.evaluate((r) => {
  window.__annule = 0
  r.addEventListener("pointercancel", () => window.__annule++)
})
// Geste vif : 4 pas sans attente (un pas CDP coûte environ 35 ms aller-retour, menu-glisse.verif.mjs) ; à 5 pas de 8 ms, 1
// passage sur 3 sans élan le 21/10.
await glisser(rb.x + rb.width - 30, rb.y + rb.height / 2, -220, 0, { pas: 4, ms: 0, lacher: false })
const auLacher = await rangee.evaluate((r) => r.scrollLeft)
await lacher()
await p.waitForTimeout(400)
const apres = await rangee.evaluate((r) => r.scrollLeft)
check(apres > auLacher + 30, `12. le défilement continue sur son élan après le lâcher (scrollLeft ${auLacher} au lâcher, ${apres} 400 ms après)`)
check((await p.evaluate(() => window.__annule)) > 0, "12. c'est le navigateur qui défile (pointercancel reçu : geste pris par le défilement natif)")

// 13. Glissé vertical commencé sur la rangée : le menu se range.
await ouvrirMenu()
const rb2 = await rangee.boundingBox()
await glisser(rb2.x + 120, rb2.y + rb2.height / 2, 0, 250, { pas: 15, ms: 20 })
await nav.waitFor({ state: "detached", timeout: 3000 }).catch(() => {})
check((await nav.count()) === 0, "13. un glissé vertical commencé sur la rangée range le menu")

check(s.consoleErrors.length === 0, `0 erreur console${s.consoleErrors.length ? " : " + s.consoleErrors.slice(0, 3).join(" | ") : ""}`)
await s.close()
done()
