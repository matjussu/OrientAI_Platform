/**
 * Mesure image par image de l'ouverture et de la fermeture de la fiche sur ordinateur (ordre Jarvis
 * 2026-10-17-1615, morceau 4 de la fluidité). Pour chaque image (requestAnimationFrame) pendant 900 ms après le clic :
 * intervalle depuis l'image précédente, position et opacité de la fiche, largeur de la page à côté d'elle, largeur de
 * la barre latérale, remplissage de l'anneau et des barres. Plus les décalages de mise en page (layout-shift, y compris
 * ceux que le CLS excuse après un clic) et les tâches longues.
 *
 * Ne juge rien : sort un JSON (SORTIE) et, si VIDEO est posé, une vidéo du geste. Les contrôles sont dans
 * fiche-mouvement.verif.mjs.
 *   BASE=http://localhost:4431 ENTREE=possibilites|conversation [LENT=4] [VIDEO=dossier] [SORTIE=fichier.json]
 *   [REDUIT=1] node verify/clairiere/fiche-mouvement.mesure.mjs
 * LENT pose --lent sur :root (mouvement.css) : 4 = ralenti x4 pour filmer. Sans effet sur une version sans mouvement.
 */
import { readFileSync, writeFileSync } from "node:fs"

import { launchPage, settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

import { ETATS } from "./etats-lot2.mjs"

const BASE = process.env.BASE || "http://localhost:4431"
const ENTREE = process.env.ENTREE || "possibilites"
const LENT = Number(process.env.LENT || 1)
const FENETRE = 900 * LENT

export async function ouvrirScene({ entree = ENTREE, lent = LENT, video = process.env.VIDEO || null, reduit = Boolean(process.env.REDUIT), avant = null } = {}) {
  const s = await launchPage({ device: { width: 1280, height: 800 }, video, reducedMotion: reduit ? "reduce" : "no-preference" })
  const p = s.page
  // Levier d'un contrôle (fiche-mouvement.verif.mjs), posé avant toute navigation.
  if (avant) await avant(p)
  if (lent !== 1) await p.addInitScript((l) => document.addEventListener("DOMContentLoaded", () => document.documentElement.style.setProperty("--lent", String(l))), lent)
  // Décalages de mise en page, tous (le CLS écarte ceux qui suivent un clic : ici ce sont eux qu'on veut voir).
  await p.addInitScript(() => {
    window.__decalages = []
    window.__longues = []
    new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__decalages.push({ t: e.startTime, v: e.value, apresClic: e.hadRecentInput }))).observe({ type: "layout-shift", buffered: true })
    new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__longues.push({ t: e.startTime, d: e.duration }))).observe({ type: "longtask", buffered: true })
  })
  let ouvrir
  if (entree === "possibilites") {
    const C5 = JSON.parse(readFileSync(new URL("../../docs/refonte-clairiere/contrats/vecteurs/C5-fiche.json", import.meta.url), "utf8"))
    const f = { ...C5.vecteurs.find((x) => x.id === "C5-V1").fiche, id: "psup:c5-v1" }
    const t = "2027-02-10T10:00:00.000Z"
    await p.route("**/api/v2/fiches**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ fiches: [f], inconnus: [] }) }))
    await p.goto(BASE + "/accessibilite")
    await p.evaluate((it) => { localStorage.clear(); localStorage.setItem("orientai_possibilites_v1", JSON.stringify({ version: 1, items: it })) },
      [{ id: f.id, ajoute_le: t, maj_le: t, instantane: { nom: f.nom, etablissement: f.etablissement, commune: f.commune, espace: f.espace, type: f.type, type_libelle: f.type_libelle, domaine: f.domaine } }])
    await p.goto(BASE + "/mes-possibilites")
    await p.waitForSelector('html[data-coquille="prete"]')
    ouvrir = p.locator(".cq-ordi .frise-p button.barre").first()
  } else {
    const etat = ETATS["Conv-5-fiche-ordi.dc.html"]
    await p.clock.setFixedTime(new Date(etat.jour))
    const stockage = await etat.stockage(p)
    await p.goto(BASE + "/accessibilite")
    await p.evaluate((kv) => { localStorage.clear(); for (const [k, v] of Object.entries(kv)) localStorage.setItem(k, JSON.stringify(v)) }, stockage)
    await p.goto(BASE + etat.route)
    await p.waitForSelector('html[data-coquille="prete"]')
    // Le geste de l'état ouvre la fiche : on le rejoue jusqu'à la conversation affichée, puis on referme pour mesurer.
    await etat.geste(p)
    await p.getByRole("button", { name: "Fermer la fiche" }).click()
    await p.waitForSelector("html:not([data-scene-barre])", { state: "attached" })
    await p.waitForTimeout(600 * lent)
    ouvrir = p.locator(".cq-ordi .cartes-f .carte-f a").first()
  }
  await settle(p)
  return { s, p, ouvrir, page: entree === "possibilites" ? ".cq-ordi section.poss" : ".cq-ordi section.lecture" }
}

/** Arme l'enregistreur au prochain clic (phase de capture), pour `fenetre` ms. */
export const armer = (p, page, fenetre = FENETRE) =>
  p.evaluate(([sel, fen]) => {
    window.__images = []
    document.addEventListener("click", () => {
      // Largeur de la page au clic : un saut qui précède la 1re image se voit entre elle et cette valeur.
      window.__page0 = document.querySelector(sel).getBoundingClientRect().width
      const t0 = performance.now()
      let prec = t0
      const f = (t) => {
        const fi = document.querySelector(".cq-ordi .fiche")
        const r = fi?.getBoundingClientRect()
        const cs = fi ? getComputedStyle(fi) : null
        const an = fi?.querySelector(".anneau")
        const barres = fi ? [...fi.querySelectorAll(".tendance i, .barre-empilee i")].map((i) => +i.getBoundingClientRect()[i.parentElement.classList.contains("tendance") ? "height" : "width"].toFixed(1)) : []
        window.__images.push({
          t: +(t - t0).toFixed(1),
          dt: +(t - prec).toFixed(1),
          fiche: r ? { x: +r.x.toFixed(1), l: +r.width.toFixed(1), op: +Number(cs.opacity).toFixed(3) } : null,
          page: +document.querySelector(sel).getBoundingClientRect().width.toFixed(1),
          barre: +(document.querySelector(".cq-ordi .cq-barre")?.getBoundingClientRect().width ?? 0).toFixed(1),
          anneau: an ? getComputedStyle(an).getPropertyValue("--p") || getComputedStyle(an).backgroundImage.match(/(\d+(?:\.\d+)?)%/)?.[1] : null,
          barres,
        })
        prec = t
        if (t - t0 < fen) requestAnimationFrame(f)
      }
      requestAnimationFrame(f)
    }, { once: true, capture: true })
  }, [page, fenetre])

export async function geste(p, page, cible) {
  await armer(p, page)
  const avant = await p.evaluate(() => window.__decalages.length)
  await cible.click()
  await p.waitForTimeout(FENETRE + 200)
  return p.evaluate((n) => ({ page0: window.__page0, images: window.__images, decalages: window.__decalages.slice(n), longues: window.__longues }), avant)
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { s, p, ouvrir, page } = await ouvrirScene()
  const ouverture = await geste(p, page, ouvrir)
  const focusOuvert = await p.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent?.trim().slice(0, 40))
  await p.waitForTimeout(400)
  const fermeture = await geste(p, page, p.getByRole("button", { name: "Fermer la fiche" }))
  const focusFerme = await p.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent?.trim().slice(0, 40))
  const charge = readFileSync("/proc/loadavg", "utf8").split(" ")[0]
  const v = await s.close()
  const res = { base: BASE, entree: ENTREE, lent: LENT, charge, ouverture, fermeture, focusOuvert, focusFerme, video: v, consoleErreurs: s.consoleErrors }
  if (process.env.SORTIE) writeFileSync(process.env.SORTIE, JSON.stringify(res, null, 1))
  const resume = (g) => {
    const vis = g.images.filter((i) => i.fiche)
    const dts = g.images.slice(1).map((i) => i.dt)
    return `${g.images.length} images, pire ${Math.max(...dts)} ms ; fiche visible dès ${vis[0]?.t ?? "-"} ms (x ${vis[0]?.fiche.x ?? "-"} -> ${vis.at(-1)?.fiche.x ?? "-"}, opacité ${vis[0]?.fiche.op ?? "-"} -> ${vis.at(-1)?.fiche.op ?? "-"}) ; page ${g.images[0].page} -> ${g.images.at(-1).page} ; positions distinctes de la fiche ${new Set(vis.map((i) => i.fiche.x)).size} ; décalages ${g.decalages.length} (somme ${g.decalages.reduce((a, d) => a + d.v, 0).toFixed(3)})`
  }
  console.log(`charge ${charge}\nouverture : ${resume(ouverture)}\nfermeture : ${resume(fermeture)}\nfocus ouvert : ${focusOuvert} ; fermé : ${focusFerme}\nconsole : ${s.consoleErrors.length}`)
}
