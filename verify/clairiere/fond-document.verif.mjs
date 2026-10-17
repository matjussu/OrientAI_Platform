/**
 * Fond du document au téléphone (recette de Matteo du 17/10, ordre 2026-10-17-1220, iphone-2a-3 et 2a-4 : bandes crème
 * autour de l'accueil vert). Safari 26 sur iPhone peint la zone de l'heure et celle de la barre flottante d'après le fond
 * du document quand aucun élément fixe ne touche le bord (sources dans src/styles/clairiere/coquille.css).
 *
 * Mesuré : couleur du canevas (fond de html, sinon celui de body, règle de propagation CSS) sur chaque page, menu fermé
 * puis ouvert ; navigation sans rechargement accueil -> Échéances -> accueil par le menu (le fond suit la page) ; aucun
 * élément fixed ou sticky collé aux bords (il prendrait la main sur le fond) ; ordinateur inchangé. Ce que Safari fait de
 * ce fond ne se mesure pas ici : Playwright WebKit n'a pas l'habillage de Safari. Recette sur iPhone.
 *
 * Témoin rouge : 7ca5963 (avant correctif), canevas crème sur l'accueil.
 *
 * Lancer depuis la racine du projet, après `next build`, serveur sur BASE (par défaut http://localhost:4410) :
 *   node verify/clairiere/fond-document.verif.mjs
 */
import { launchPage, makeCheck, settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const BASE = process.env.BASE || "http://localhost:4410"
const NAVIGATEUR = process.env.NAVIGATEUR || "webkit"
const { check, done } = makeCheck()

const VERT = "rgb(42, 70, 49)" // #2A4631
const VERT_VOILE = "rgb(31, 54, 38)" // #1F3626
const CREME = "rgb(244, 241, 232)" // #F4F1E8
const CREME_VOILE = "rgb(148, 153, 144)" // #949990

const canevas = (p) => p.evaluate(() => {
  const transparent = (c) => c === "rgba(0, 0, 0, 0)" || c === "transparent"
  const h = getComputedStyle(document.documentElement).backgroundColor
  const b = getComputedStyle(document.body).backgroundColor
  const bords = [...document.querySelectorAll("*")].filter((e) => {
    if (!["fixed", "sticky"].includes(getComputedStyle(e).position)) return false
    const r = e.getBoundingClientRect()
    return r.height > 0 && r.width > innerWidth * 0.5 && (r.top <= 8 || r.bottom >= innerHeight - 8)
  }).map((e) => e.tagName.toLowerCase() + (e.className ? "." + String(e.className).trim().split(/\s+/).join(".") : ""))
  return { couleur: transparent(h) ? b : h, bords }
})
const immobile = (p) => p.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running" || a.effect?.getTiming().iterations === Infinity), null, { timeout: 10000 })
const menu = async (p) => {
  await p.locator('.cq-tel button[aria-label="Menu"]').filter({ visible: true }).first().click()
  await p.getByRole("navigation", { name: "Menu" }).waitFor()
  await immobile(p)
}

const s = await launchPage({ navigateur: NAVIGATEUR, device: { width: 390, height: 844 }, hasTouch: true })
const p = s.page
await p.route("**/api/v2/fiches**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ fiches: [], inconnus: [] }) }))

for (const [route, attendu, voile] of [["/", VERT, VERT_VOILE], ["/echeances", CREME, CREME_VOILE], ["/rendez-vous", CREME, CREME_VOILE], ["/mes-possibilites", CREME, CREME_VOILE], ["/reglages", CREME, CREME_VOILE], ["/questions", CREME, CREME_VOILE]]) {
  await p.goto(BASE + route)
  await p.waitForSelector('html[data-coquille="prete"]')
  await settle(p)
  const c = await canevas(p)
  check(c.couleur === attendu, `tél ${route} : canevas ${c.couleur} (attendu ${attendu})`)
  check(c.bords.length === 0, `tél ${route} : aucun élément fixe collé au bord${c.bords.length ? " : " + c.bords.join(", ") : ""}`)
  await menu(p)
  const m = await canevas(p)
  check(m.couleur === voile, `tél ${route}, menu ouvert : canevas ${m.couleur} (attendu ${voile})`)
}

// Navigation sans rechargement par le menu : le fond suit la page affichée.
await p.goto(BASE + "/")
await p.waitForSelector('html[data-coquille="prete"]')
await settle(p)
await p.evaluate(() => { window.__sansRechargement = true })
await menu(p)
await p.getByRole("navigation", { name: "Menu" }).getByRole("link", { name: /Échéances/ }).click()
await p.waitForURL(/\/echeances/)
await p.getByRole("navigation", { name: "Menu" }).waitFor({ state: "detached" })
await immobile(p)
check((await canevas(p)).couleur === CREME, `accueil -> Échéances par le menu : canevas crème (${(await canevas(p)).couleur})`)
await menu(p)
await p.getByRole("navigation", { name: "Menu" }).getByRole("link", { name: "Nouvelle question" }).click()
await p.waitForURL((u) => new URL(u).pathname === "/")
await p.getByRole("navigation", { name: "Menu" }).waitFor({ state: "detached" })
await immobile(p)
check((await canevas(p)).couleur === VERT, `Échéances -> accueil par le menu : canevas vert (${(await canevas(p)).couleur})`)
check(await p.evaluate(() => window.__sansRechargement === true), "les deux navigations se sont faites sans rechargement")
check(s.consoleErrors.length === 0, `tél : 0 erreur console${s.consoleErrors.length ? " : " + s.consoleErrors.slice(0, 2).join(" | ") : ""}`)
await s.close()

// Ordinateur : rien ne change (html transparent, body crème de l'atelier).
const o = await launchPage({ navigateur: NAVIGATEUR, device: { width: 1280, height: 800 } })
await o.page.goto(BASE + "/")
await o.page.waitForSelector('html[data-coquille="prete"]')
const co = await canevas(o.page)
check(co.couleur === CREME, `ordi / : canevas crème inchangé (${co.couleur})`)
await o.close()
done()
