/**
 * Fond du document au téléphone (recette de Matteo du 17/10, ordre 2026-10-17-1220, iphone-2a-3 et 2a-4 : bandes crème
 * autour de l'accueil vert). Safari 26 sur iPhone peint la zone de l'heure et celle de la barre flottante d'après le fond
 * du document quand aucun élément fixe ne touche le bord (sources dans src/styles/clairiere/coquille.css).
 *
 * Mesuré : couleur du canevas (fond de html, sinon celui de body, règle de propagation CSS) sur chaque page, menu fermé
 * puis ouvert ; navigation sans rechargement accueil -> Échéances -> accueil par le menu (le fond suit la page) ; aucun
 * élément fixed ou sticky collé aux bords (il prendrait la main sur le fond), sauf sur l'accueil les deux bandes du lot A
 * (une par bord, chacune de la couleur de son bord) ; ordinateur inchangé. Ce que Safari fait de
 * ce fond ne se mesure pas ici : Playwright WebKit n'a pas l'habillage de Safari. Recette sur iPhone.
 *
 * Témoin rouge : 7ca5963 (avant correctif), canevas crème sur l'accueil. Lot A du téléphone (21/10) : main 36c6319,
 * canevas crème hors de l'accueil et aucune bande fixe sur l'accueil (15 échecs).
 *
 * Lancer depuis la racine du projet, après `next build`, serveur sur BASE (par défaut http://localhost:4410) :
 *   node verify/clairiere/fond-document.verif.mjs
 */
import { readFileSync } from "node:fs"

import { launchPage, makeCheck, settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const BASE = process.env.BASE || "http://localhost:4410"
const NAVIGATEUR = process.env.NAVIGATEUR || "webkit"
const { check, done } = makeCheck()

const VERT = "rgb(42, 70, 49)" // #2A4631
const VERT_VOILE = "rgb(31, 54, 38)" // #1F3626
// Papier de .lecture depuis le lot A du téléphone (ordre 2026-10-21-0826) : sur les captures Safari de Matteo, chaque
// bande avait la couleur du canevas, alors crème (#F4F1E8, body), sur des pages au papier.
const PAPIER = "rgb(251, 249, 243)" // #FBF9F3
const PAPIER_VOILE = "rgb(152, 157, 150)" // #989D96
const CREME_ORDI = "rgb(244, 241, 232)" // #F4F1E8, body de l'atelier, ordinateur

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

for (const [route, attendu, voile] of [["/", VERT, VERT_VOILE], ["/echeances", PAPIER, PAPIER_VOILE], ["/rendez-vous", PAPIER, PAPIER_VOILE], ["/mes-possibilites", PAPIER, PAPIER_VOILE], ["/reglages", PAPIER, PAPIER_VOILE], ["/questions", PAPIER, PAPIER_VOILE]]) {
  await p.goto(BASE + route)
  await p.waitForSelector('html[data-coquille="prete"]')
  await settle(p)
  const c = await canevas(p)
  check(c.couleur === attendu, `tél ${route} : canevas ${c.couleur} (attendu ${attendu})`)
  // Accueil : les deux bandes fixes du lot A (coquille.css, « Bords de l'accueil »), aucune autre ; ailleurs, aucune.
  const bordsAttendus = route === "/" ? ["div.bord-safari.haut", "div.bord-safari.bas"] : []
  check(JSON.stringify(c.bords) === JSON.stringify(bordsAttendus), `tél ${route} : éléments fixes collés au bord ${c.bords.join(", ") || "aucun"} (attendu ${bordsAttendus.join(", ") || "aucun"})`)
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
check((await canevas(p)).couleur === PAPIER, `accueil -> Échéances par le menu : canevas papier (${(await canevas(p)).couleur})`)
await menu(p)
await p.getByRole("navigation", { name: "Menu" }).getByRole("link", { name: "Nouvelle question" }).click()
await p.waitForURL((u) => new URL(u).pathname === "/")
await p.getByRole("navigation", { name: "Menu" }).waitFor({ state: "detached" })
await immobile(p)
check((await canevas(p)).couleur === VERT, `Échéances -> accueil par le menu : canevas vert (${(await canevas(p)).couleur})`)
check(await p.evaluate(() => window.__sansRechargement === true), "les deux navigations se sont faites sans rechargement")
check(s.consoleErrors.length === 0, `tél : 0 erreur console${s.consoleErrors.length ? " : " + s.consoleErrors.slice(0, 2).join(" | ") : ""}`)
await s.close()

// Parcours de la précision de Matteo (Telegram 12980, 17/10) : accueil, question posée (accueil -> conversation, avec
// sa transition de page), menu sur la conversation (papier), retour à l'accueil par « Nouvelle question », menu sur l'accueil.
// Relevé à chaque image pendant le passage : couleur du canevas, accueil encore dans le DOM, transition de page active.
// Le canevas doit suivre le DOM à chaque image (vert tant que l'accueil y est, papier dès qu'il n'y est plus).
{
  const tour = readFileSync(new URL("../../src/lib/api/__fixtures__/trames_palier0_v2f.jsonl", import.meta.url), "utf8")
    .split("\n").filter(Boolean).map((l) => JSON.parse(l)).find((t) => t.id === "F-R16" && t.turn === 0)
  const sse = tour.trames.map((t) => `data: ${JSON.stringify(t)}\n\n`).join("")
  const s = await launchPage({ navigateur: NAVIGATEUR, device: { width: 390, height: 844 }, hasTouch: true })
  const p = s.page
  await p.route("**/api/v2/fiches**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ fiches: [], inconnus: [] }) }))
  await p.route("**/api/v1/titre", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ titre: "Titre simulé" }) }))
  await p.route("**/api/v1/ask/stream**", (r) => r.fulfill({ status: 200, contentType: "text/event-stream", body: sse }))
  await p.addInitScript(() => {
    window.__trace = []
    const releve = () => {
      const h = getComputedStyle(document.documentElement).backgroundColor
      window.__trace.push({
        t: performance.now(),
        c: h === "rgba(0, 0, 0, 0)" ? getComputedStyle(document.body).backgroundColor : h,
        heros: Boolean(document.querySelector(".cq-tel .heros")),
        vt: document.documentElement.matches(":active-view-transition"),
      })
      if (window.__trace.length < 3000) requestAnimationFrame(releve)
    }
    window.__releve = () => { window.__trace = []; requestAnimationFrame(releve) }
  })
  await p.goto(BASE + "/")
  await p.waitForSelector('html[data-coquille="prete"]')
  await settle(p)
  check((await canevas(p)).couleur === VERT, "parcours, accueil : canevas vert")
  await p.evaluate(() => window.__releve())
  await p.locator(".cq-tel").getByLabel("Votre question").fill(tour.question ?? "Quelles licences d'informatique près de Lyon ?")
  await p.locator(".cq-tel").getByRole("button", { name: "Envoyer" }).click()
  await p.waitForURL(/\/conversation\//)
  await p.waitForFunction(() => !document.documentElement.matches(":active-view-transition"), null, { timeout: 15000 })
  await p.waitForTimeout(300)
  const trace = await p.evaluate(() => window.__trace)
  const incoherentes = trace.filter((r) => r.c !== (r.heros ? VERT : PAPIER))
  check(trace.length > 10, `parcours, accueil -> conversation : ${trace.length} images relevées`)
  check(trace.some((r) => r.heros) && trace.some((r) => !r.heros), "parcours : le relevé couvre l'accueil puis la conversation")
  check(incoherentes.length === 0, `parcours, accueil -> conversation : canevas conforme à la page dans le DOM à chaque image (${trace.length - incoherentes.length} sur ${trace.length})`)
  const bascule = trace.findIndex((r) => !r.heros)
  const debutVt = trace.findIndex((r) => r.vt), finVt = trace.findLastIndex((r) => r.vt)
  const ms = (i) => (i < 0 ? "jamais" : `${Math.round(trace[i].t - trace[0].t)} ms`)
  console.log(`  relevé : canevas papier à ${ms(bascule)} après l'envoi ; transition de page de ${ms(debutVt)} à ${ms(finVt)}`)
  check((await canevas(p)).couleur === PAPIER, `parcours, conversation : canevas papier (${(await canevas(p)).couleur})`)
  await menu(p)
  check((await canevas(p)).couleur === PAPIER_VOILE, `parcours, conversation, menu ouvert : canevas papier voilé (${(await canevas(p)).couleur})`)
  await p.getByRole("navigation", { name: "Menu" }).getByRole("link", { name: "Nouvelle question" }).click()
  await p.waitForURL((u) => new URL(u).pathname === "/")
  await p.getByRole("navigation", { name: "Menu" }).waitFor({ state: "detached" })
  await immobile(p)
  check((await canevas(p)).couleur === VERT, `parcours, retour à l'accueil : canevas vert (${(await canevas(p)).couleur})`)
  await menu(p)
  check((await canevas(p)).couleur === VERT_VOILE, `parcours, accueil, menu ouvert : canevas vert voilé (${(await canevas(p)).couleur})`)
  check(s.consoleErrors.length === 0, `parcours : 0 erreur console${s.consoleErrors.length ? " : " + s.consoleErrors.slice(0, 2).join(" | ") : ""}`)
  await s.close()
}

// Ordinateur : rien ne change (html transparent, body crème de l'atelier).
const o = await launchPage({ navigateur: NAVIGATEUR, device: { width: 1280, height: 800 } })
await o.page.goto(BASE + "/")
await o.page.waitForSelector('html[data-coquille="prete"]')
const co = await canevas(o.page)
check(co.couleur === CREME_ORDI, `ordi / : canevas crème inchangé (${co.couleur})`)
await o.close()
done()
