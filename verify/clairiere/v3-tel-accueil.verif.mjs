/**
 * Suggestions de l'accueil du téléphone : elles défilent au doigt (ordre 2026-11-07-2016, chantier A1, point 4).
 *   node verify/clairiere/v3-tel-accueil.verif.mjs <BASE> [sortie.json]
 *
 * Défaut signalé par Matteo : la rangée de suggestions (« Licence ou BUT en informatique ? »...) ne défilait pas au
 * doigt. Mesure sur main (3d15289, le 07/11) : la rangée porte overflow: hidden en style en ligne, elle déborde
 * (scrollWidth plus grand que clientWidth) et un glissé tactile ne change pas scrollLeft.
 *
 * Par largeur de téléphone (375, 390, 430), visiteur sans compte, accueil :
 *  1. la rangée déborde (sinon la preuve porte sur zéro défilement possible, et elle échoue) ;
 *  2. un glissé tactile (Input.dispatchTouchEvent : touchStart, dix touchMove de 22 px, touchEnd) fait avancer
 *     scrollLeft d'au moins 40 px ;
 *  3. la molette horizontale fait de même (second instrument, indépendant du premier) ;
 *  4. la page ne défile pas de côté (document, .cq-tel, conteneur de la page, main) ;
 *  5. aucune barre de défilement visible (offsetHeight égal à clientHeight sur la rangée).
 *
 * Levier de falsification : SABOTAGE=puces remet la rangée en overflow: hidden (la propriété protégée) ; le contrôle
 * doit rougir. Code de sortie 1 au moindre échec.
 */
import { chromium } from "/home/matteo_linux/projets/.claude/verify-kit/node_modules/@playwright/test/index.mjs"
import { writeFileSync } from "node:fs"

const [BASE, SORTIE] = process.argv.slice(2)
if (!BASE) throw new Error("usage : v3-tel-accueil.verif.mjs <BASE> [sortie.json]")
const SABOTAGE = process.env.SABOTAGE
const VISITEUR = { connecte: false, offre: "gratuit", reste: 1, retour_le: null, pause: null, mineur: null, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: null, prenom: null, classe: null, voie: null, notifications: false, appareil_marque: null }
const TAILLES = [[375, 812], [390, 844], [430, 932]]
const RANGEE = ".cq-tel #main-tel .puces"

const etat = (page) => page.evaluate((sel) => {
  const r = document.querySelector(sel)
  const cote = (el) => (el ? el.scrollLeft : null)
  return {
    trouvee: !!r,
    overflowX: r && getComputedStyle(r).overflowX,
    scrollWidth: r?.scrollWidth, clientWidth: r?.clientWidth,
    scrollLeft: r?.scrollLeft,
    barre: r ? r.offsetHeight - r.clientHeight : null,
    page: {
      document: document.scrollingElement.scrollLeft,
      cqTel: cote(document.querySelector(".cq-tel")),
      pageTel: cote(document.querySelector(".cq-tel > [data-page-tel]")),
      main: cote(document.querySelector("#main-tel")),
    },
  }
}, RANGEE)

const nav = await chromium.launch()
const resultats = []
let echecs = 0
for (const [w, h] of TAILLES) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: false })
  const page = await ctx.newPage()
  await page.clock.setFixedTime(new Date("2026-11-07T10:00:00+01:00"))
  await page.route("**/api/v1/**", (r) => {
    const u = new URL(r.request().url()).pathname
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(u === "/api/v1/moi" ? VISITEUR : { ok: true }) })
  })
  await page.goto(BASE + "/", { waitUntil: "networkidle" }).catch(() => {})
  await page.waitForSelector("html[data-coquille=\"prete\"]", { state: "attached", timeout: 15000 }).catch(() => {})
  await page.waitForTimeout(1200)
  // Style en ligne avec !important : il l'emporte sur toute feuille (une règle ajoutée par addStyleTag perdait contre celle
  // de accueil-v3.css, plus spécifique : levier resté vert le 07/11, passe A2).
  if (SABOTAGE === "puces") await page.evaluate((sel) => document.querySelector(sel)?.style.setProperty("overflow", "hidden", "important"), RANGEE)
  const avant = await etat(page)
  const boite = await page.locator(RANGEE).boundingBox()
  const cdp = await ctx.newCDPSession(page)
  // Glissé du doigt de droite à gauche sur la rangée : vrais événements tactiles (Input.dispatchTouchEvent), que Chromium
  // transforme en défilement comme un doigt. Témoin de l'instrument (07/11, page statique, travail/essais/sonde-doigt.mjs) :
  // 286 px sur une rangée en overflow-x: auto, 0 en overflow: hidden. Input.synthesizeScrollGesture (source « touch »),
  // essayé d'abord, rendait 0 dans les deux cas : aveugle, écarté.
  const x0 = Math.round(boite.x + boite.width * 0.7), y0 = Math.round(boite.y + boite.height / 2)
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x0, y: y0 }] })
  for (let i = 1; i <= 10; i++) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x0 - i * 22, y: y0 }] })
    await page.waitForTimeout(16)
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
  await page.waitForTimeout(400)
  const apresDoigt = await etat(page)
  await page.evaluate((sel) => { document.querySelector(sel).scrollLeft = 0 }, RANGEE)
  await page.mouse.move(boite.x + boite.width * 0.5, boite.y + boite.height / 2)
  await page.mouse.wheel(200, 0)
  await page.waitForTimeout(400)
  const apresMolette = await etat(page)
  await ctx.close()

  const pageImmobile = (e) => Object.values(e.page).every((v) => v === 0 || v === null)
  const controles = {
    deborde: avant.trouvee && avant.scrollWidth > avant.clientWidth,
    doigt: apresDoigt.scrollLeft - avant.scrollLeft >= 40,
    molette: apresMolette.scrollLeft >= 40,
    pageImmobile: pageImmobile(apresDoigt) && pageImmobile(apresMolette),
    sansBarre: avant.barre === 0,
  }
  const ok = Object.values(controles).every(Boolean)
  if (!ok) echecs++
  resultats.push({ taille: `${w}x${h}`, ok, controles, avant, apresDoigt, apresMolette })
  console.log(`${w}x${h}`, ok ? "VERT" : "ROUGE", JSON.stringify(controles), `| overflow-x ${avant.overflowX}, ${avant.scrollWidth}/${avant.clientWidth}, doigt ${avant.scrollLeft} -> ${apresDoigt.scrollLeft}, molette -> ${apresMolette.scrollLeft}, barre ${avant.barre}`)
}
await nav.close()
if (SORTIE) writeFileSync(SORTIE, JSON.stringify({ base: BASE, sabotage: SABOTAGE ?? null, resultats }, null, 2))
if (!resultats.length) throw new Error("aucune taille mesurée")
console.log(echecs ? `ROUGE : ${echecs} taille(s) en échec` : "VERT : les suggestions défilent au doigt aux trois largeurs")
process.exit(echecs ? 1 : 0)
