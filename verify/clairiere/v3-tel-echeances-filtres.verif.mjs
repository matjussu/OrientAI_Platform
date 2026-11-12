/**
 * Rangée des filtres d'Échéances au téléphone : défile-t-elle au doigt ? (demande du coordinateur, B1, 07/11)
 *   node verify/clairiere/v3-tel-echeances-filtres.verif.mjs <BASE> [sortie.json]
 * Copie rejouable de travail/filtres-doigt.mjs (_orientai-ref/v3-telephone-2026-11-07/agents/echeances/).
 * Instrument de verify/clairiere/v3-tel-accueil.verif.mjs (chantier A1) : Input.dispatchTouchEvent (touchStart, dix
 * touchMove de 22 px, touchEnd), puis molette horizontale (second instrument). Par largeur (375, 390, 430), élève de
 * Terminale : la rangée déborde (sinon la preuve porte sur zéro défilement et elle échoue), le doigt et la molette font
 * avancer scrollLeft d'au moins 40 px (ou de toute la course si elle est plus courte), la page ne défile pas de côté, aucune barre visible, et le dernier filtre
 * (« Rentrée ») est dans un conteneur qui défile de côté (overflow-x auto ou scroll, critère de v3-telephone.verif.mjs).
 * Levier : SABOTAGE=filtres remet la rangée en overflow: hidden (la propriété protégée) ; le contrôle doit rougir.
 */
import { chromium } from "/home/matteo_linux/projets/.claude/verify-kit/node_modules/@playwright/test/index.mjs"
import { writeFileSync } from "node:fs"

const [BASE, SORTIE] = process.argv.slice(2)
const MOI = { connecte: true, offre: "gratuit", reste: 5, retour_le: null, pause: null, mineur: false, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: "camille.martin@exemple.fr", prenom: "camille", classe: "terminale", voie: "generale", notifications: false, appareil_marque: null, relecture: true, relecture_montree: true }
const RANGEE = ".cq-tel .filtres"
const etat = (page) => page.evaluate((sel) => {
  const r = document.querySelector(sel)
  const der = r?.querySelector(".filtre:last-child")
  const b = der?.getBoundingClientRect()
  return {
    overflowX: r && getComputedStyle(r).overflowX, touchAction: r && getComputedStyle(r).touchAction,
    scrollWidth: r?.scrollWidth, clientWidth: r?.clientWidth, scrollLeft: r?.scrollLeft, barre: r ? r.offsetHeight - r.clientHeight : null,
    rentree: b ? [Math.round(b.left), Math.round(b.right)] : null,
    page: [document.scrollingElement.scrollLeft, document.querySelector(".cq-tel")?.scrollLeft, document.querySelector(".cq-tel > [data-page-tel]")?.scrollLeft, document.querySelector("#main-tel")?.scrollLeft, document.querySelector(".cq-tel .ech-defile")?.scrollLeft],
  }
}, RANGEE)

const nav = await chromium.launch()
const res = []
let echecs = 0
for (const [w, h] of [[375, 812], [390, 844], [430, 932]]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: false })
  const page = await ctx.newPage()
  await page.clock.setFixedTime(new Date("2026-11-07T10:00:00+01:00"))
  await page.route("**/api/v1/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(new URL(r.request().url()).pathname === "/api/v1/moi" ? MOI : { ok: true }) }))
  await page.goto(BASE + "/echeances", { waitUntil: "networkidle", timeout: 20000 }).catch(() => {})
  await page.waitForSelector('html[data-coquille="prete"]', { state: "attached", timeout: 15000 }).catch(() => {})
  await page.waitForTimeout(1200)
  if (process.env.SABOTAGE === "filtres") await page.evaluate((s) => document.querySelector(s)?.style.setProperty("overflow", "hidden", "important"), RANGEE)
  const avant = await etat(page)
  const bo = await page.locator(RANGEE).boundingBox()
  const cdp = await ctx.newCDPSession(page)
  const x0 = Math.round(bo.x + bo.width * 0.7), y0 = Math.round(bo.y + bo.height / 2)
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x0, y: y0 }] })
  for (let i = 1; i <= 10; i++) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x0 - i * 22, y: y0 }] }); await page.waitForTimeout(16) }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
  await page.waitForTimeout(400)
  const doigt = await etat(page)
  await page.evaluate((s) => { document.querySelector(s).scrollLeft = 0 }, RANGEE)
  await page.mouse.move(x0, y0)
  await page.mouse.wheel(200, 0)
  await page.waitForTimeout(400)
  const molette = await etat(page)
  const defile = await page.evaluate((s) => { const r = document.querySelector(s); const der = r?.querySelector(".filtre:last-child"); for (let p = der?.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === "auto" || o === "scroll") return true } return false }, RANGEE)
  const ctrl = {
    deborde: avant.scrollWidth > avant.clientWidth,
    // Course possible : scrollWidth - clientWidth (16 px seulement à 430, l'élément de fin de rangée) ; seuil 40 px ou la
    // course entière si elle est plus courte, jamais zéro.
    doigt: doigt.scrollLeft - avant.scrollLeft >= Math.max(1, Math.min(40, avant.scrollWidth - avant.clientWidth)),
    molette: molette.scrollLeft >= Math.max(1, Math.min(40, avant.scrollWidth - avant.clientWidth)),
    pageImmobile: [...doigt.page, ...molette.page].every((v) => !v),
    sansBarre: avant.barre === 0,
    conteneurDefilant: defile,
  }
  const ok = Object.values(ctrl).every(Boolean)
  echecs += !ok
  res.push({ taille: `${w}x${h}`, ok, ctrl, avant, doigt, molette })
  console.log(`${ok ? "OK  " : "FAIL"} ${w}x${h}`, JSON.stringify(ctrl), "| avant", JSON.stringify(avant), "| doigt", doigt.scrollLeft, "| molette", molette.scrollLeft)
  await ctx.close()
}
await nav.close()
if (SORTIE) writeFileSync(SORTIE, JSON.stringify(res, null, 2))
process.exit(echecs ? 1 : 0)
