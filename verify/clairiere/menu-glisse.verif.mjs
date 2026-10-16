/**
 * Menu du téléphone rangé en glissant vers le bas (retour de Matteo du 16/10, mobile n° 3 ; ordre 2026-10-16-2115 ;
 * use-mouvement-menu.ts, useGlisserFeuille). Doigt réel par CDP (Input.dispatchTouchEvent), Chromium, 390 x 844.
 *
 *   1. la feuille suit le doigt (translateY égal au déplacement) et le voile s'éclaircit d'autant ;
 * Seuils de la charte et du prototype (prototype-clairiere.html, l. 1193-1207) : 30 % de la hauteur, ou vitesse moyenne
 * sur tout le geste au-delà de 0,11 px/ms ; vers le haut, 20 % du geste.
 *   2. vers le haut, elle résiste (20 % du geste) ;
 *   3. lâchée sous les deux seuils (15 % de sa hauteur, lentement, vitesse relevée) : elle revient en place, menu
 *      toujours ouvert ;
 *   4. lâchée au-delà de 30 % de sa hauteur : le menu se range, la page redevient active, et la sortie part de là où
 *      était la feuille (aucune image où elle remonte) ;
 *   5. geste vif et court (80 px, sous les 30 %, vitesse relevée au-delà de 0,11 px/ms) : le menu se range ;
 *   6. un glissé qui commence sur une tuile n'ouvre pas son lien ; un toucher simple l'ouvre toujours ;
 *   7. un geste horizontal sur la rangée « Vos questions » fait défiler la rangée, la feuille ne bouge pas.
 * Témoin de version : sur main (2c18ffe), 1, 2, 4 et 5 rougissent (aucun glissé ; 6 échecs, verdict complet, 16/10).
 *
 *   BASE=http://localhost:4410 node verify/clairiere/menu-glisse.verif.mjs
 */
import { launchPage, makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const BASE = process.env.BASE || "http://localhost:4410"
const { check, done } = makeCheck()

const t = new Date().toISOString()
const conversations = Array.from({ length: 5 }, (_, i) => ({ id: `c${i}`, title: `Question ${i + 1} sur les études`, createdAt: t, updatedAt: t, messages: [] }))
const s = await launchPage({ device: { width: 390, height: 844 }, hasTouch: true, initStorage: { orientai_history_v2: JSON.stringify({ version: 2, conversations }) } })
const p = s.page
const cdp = await p.context().newCDPSession(p)
const nav = p.getByRole("navigation", { name: "Menu" })

async function ouvrir() {
  await p.goto(BASE + "/")
  await p.waitForSelector('html[data-coquille="prete"]')
  await p.locator('.cq-tel button[aria-label="Menu"]').first().click()
  await nav.waitFor()
  await p.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => null))))
}

/** Doigt posé en (x, y), déplacé de (dx, dy) en `pas` mouvements espacés de `ms` ; `lacher` false le laisse posé. */
async function glisser(x, y, dx, dy, { pas = 12, ms = 16, lacher = true } = {}) {
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] })
  for (let i = 1; i <= pas; i++) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + (dx * i) / pas, y: y + (dy * i) / pas }] })
    await p.waitForTimeout(ms)
  }
  if (lacher) await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
}
const lacher = () => cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
const etat = () =>
  p.evaluate(() => {
    const n = document.querySelector('nav[aria-label="Menu"]')
    const v = document.querySelector('button[aria-label="Fermer le menu"]')
    return n ? { ty: new DOMMatrixReadOnly(getComputedStyle(n).transform).f, voile: Number(getComputedStyle(v).opacity), h: n.getBoundingClientRect().height, haut: n.getBoundingClientRect().top } : null
  })
// La page par sa place dans la coquille (premier enfant de .cq-tel) : même sélecteur sur main, témoin de version.
const pageActive = () => p.evaluate(() => !document.querySelector(".cq-tel > div:first-child").inert)

// Point de départ : la poignée, en haut de la feuille.
const poignee = async () => {
  const b = await nav.boundingBox()
  return { x: b.x + b.width / 2, y: b.y + 12 }
}

// 1 et 2 : suivi du doigt, résistance vers le haut.
await ouvrir()
let o = await poignee()
await glisser(o.x, o.y, 0, 100, { lacher: false })
let e = await etat()
check(Math.abs(e.ty - (100 - 0)) <= 10, `1. la feuille suit le doigt (translateY ${e.ty.toFixed(1)} pour 100 px, à 10 px près : seuil d'axe de 8 px)`)
check(e.voile < 1 && e.voile > 0.6, `1. le voile s'éclaircit d'autant (opacité ${e.voile.toFixed(2)})`)
// Lâchée là, à environ 0,24 px/ms de moyenne, elle se range (seuil 0,11) : on rouvre pour la suite.
await lacher()
await nav.waitFor({ state: "detached", timeout: 3000 }).catch(() => {})
await ouvrir()
o = await poignee()
await glisser(o.x, o.y, 0, -80, { lacher: false })
e = await etat()
check(e.ty < 0 && e.ty >= -25, `2. vers le haut, la feuille résiste (translateY ${e.ty.toFixed(1)} pour -80 px)`)
await lacher()
await p.waitForTimeout(400)

// 3 : sous les deux seuils, retour en place. Vitesse moyenne relevée sur les événements reçus par la page.
e = await etat()
const vitesseGeste = () =>
  p.evaluate(() => {
    const ev = window.__ev
    return ev.length > 1 ? (ev.at(-1)[0] - ev[0][0]) / (ev.at(-1)[1] - ev[0][1]) : NaN
  })
const suivreGeste = () =>
  p.evaluate(() => {
    window.__ev = []
    const n = document.querySelector('nav[aria-label="Menu"]')
    for (const t of ["pointerdown", "pointermove", "pointerup"]) n.addEventListener(t, (x) => window.__ev.push([x.clientY, x.timeStamp]), true)
  })
await suivreGeste()
await glisser(o.x, o.y, 0, Math.round(e.h * 0.15), { pas: 20, ms: 60 })
const lente = await vitesseGeste()
await p.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => null))))
e = await etat()
check(lente < 0.11 && e !== null && Math.abs(e.ty) < 0.5 && Math.abs(e.voile - 1) < 0.01, `3. lâchée à 15 % à ${lente.toFixed(3)} px/ms (seuil 0,11), la feuille revient en place (translateY ${e?.ty}, voile ${e?.voile})`)
check(!(await pageActive()), "3. le menu reste ouvert, la page reste inerte")

// 4 : au-delà du quart, rangée, sortie depuis la position lâchée.
o = await poignee()
await suivreGeste()
await glisser(o.x, o.y, 0, Math.round(e.h * 0.4), { pas: 30, ms: 70, lacher: false })
const avantLacher = await etat()
await p.evaluate(() => {
  window.__hauts = []
  const n = document.querySelector('nav[aria-label="Menu"]')
  const lire = () => {
    const x = document.querySelector('nav[aria-label="Menu"]')
    if (!x) return
    window.__hauts.push(x.getBoundingClientRect().top)
    requestAnimationFrame(lire)
  }
  if (n) requestAnimationFrame(lire)
})
const lente4 = await vitesseGeste()
await lacher()
await nav.waitFor({ state: "detached", timeout: 3000 }).catch(() => {})
const hauts = await p.evaluate(() => window.__hauts)
check(lente4 < 0.11 && (await nav.count()) === 0, `4. lâchée à 40 % (seuil 30 %), lentement (${lente4.toFixed(3)} px/ms : la distance seule), le menu se range`)
check(await pageActive(), "4. la page redevient active")
check(hauts.length > 0 && Math.min(...hauts) >= avantLacher.haut - 1, `4. la sortie part de la position lâchée, la feuille ne remonte pas (haut au lâcher ${avantLacher.haut.toFixed(0)}, plus haut ensuite ${hauts.length ? Math.min(...hauts).toFixed(0) : "aucune image"}, ${hauts.length} images)`)

// 5 : geste vif et court, sous les 30 % (un pas du doigt par CDP coûte environ 35 ms aller-retour, mesuré le 16/10).
await ouvrir()
o = await poignee()
const hFeuille = (await etat()).h
await suivreGeste()
await glisser(o.x, o.y, 0, 80, { pas: 2, ms: 0 })
const vive = await vitesseGeste()
await nav.waitFor({ state: "detached", timeout: 3000 }).catch(() => {})
check(vive > 0.11 && 80 < hFeuille * 0.3 && (await nav.count()) === 0, `5. un geste vif de 80 px (${vive.toFixed(2)} px/ms, seuil 0,11 ; 80 px sous les 30 % d'une feuille de ${hFeuille.toFixed(0)} px) range le menu`)

// 6 : glissé sur une tuile sans ouvrir le lien ; toucher simple qui l'ouvre.
await ouvrir()
const tuile = nav.getByRole("link", { name: /Échéances/ })
let b = await tuile.boundingBox()
await glisser(b.x + b.width / 2, b.y + b.height / 2, 0, 40, { pas: 10, ms: 30 })
await p.waitForTimeout(500)
check(new URL(p.url()).pathname === "/", `6. un glissé commencé sur la tuile Échéances n'ouvre pas son lien (${new URL(p.url()).pathname})`)
b = await tuile.boundingBox()
await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2)
await p.waitForURL(/\/echeances$/, { timeout: 5000 }).catch(() => {})
check(new URL(p.url()).pathname === "/echeances", `6. un toucher simple sur la tuile l'ouvre toujours (${new URL(p.url()).pathname})`)

// 7 : rangée horizontale.
await ouvrir()
const rangee = nav.getByRole("list", { name: "Vos questions récentes" })
b = await rangee.boundingBox()
const gaucheAvant = await rangee.evaluate((r) => r.scrollLeft)
await glisser(b.x + b.width - 30, b.y + b.height / 2, -160, 0, { pas: 12, ms: 20, lacher: false })
e = await etat()
const gaucheApres = await rangee.evaluate((r) => r.scrollLeft)
await lacher()
check(gaucheApres - gaucheAvant > 100, `7. la rangée défile au doigt (scrollLeft ${gaucheAvant} -> ${gaucheApres})`)
check(Math.abs(e.ty) < 0.5, `7. la feuille ne bouge pas pendant un geste horizontal (translateY ${e.ty})`)

check(s.consoleErrors.length === 0, `0 erreur console${s.consoleErrors.length ? " : " + s.consoleErrors.slice(0, 3).join(" | ") : ""}`)
await s.close()
done()
