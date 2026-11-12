/**
 * V3 au téléphone (ordre 2026-11-07-2016) : sur chaque page du site et chaque écran dessiné du parcours, aux trois largeurs de
 * téléphone (375, 390 = iPhone 16e de Matteo, 430), la page est en V3 et ne défile jamais de côté.
 *   BASE=http://localhost:4421 [TAILLES=390x844] node verify/clairiere/v3-telephone.verif.mjs
 * Contrôles :
 *   - V3 posée : `.cq-tel[data-version="3"]` visible sur une page de la coquille, `[data-parcours="tel"][data-version="3"]` sur
 *     une scène du parcours ;
 *   - aucun débordement horizontal : la page ne dépasse pas la fenêtre (scrollWidth), et aucun élément cliquable visible ne sort
 *     de la fenêtre par le côté, hors d'un conteneur qui défile de côté par nature (suggestions de l'accueil) ;
 *   - console : aucune erreur de page (pageerror).
 * Leviers de falsification : SABOTAGE=deborde (un bloc de 600 px dans la page), SABOTAGE=version (retire data-version de
 * l'arbre ou de la scène). Chacun doit rougir. Une preuve sur zéro écran échoue.
 */
import { readFileSync } from "node:fs"

import { chromium } from "@playwright/test"

const BASE = process.env.BASE || "http://localhost:4421"
const TAILLES = (process.env.TAILLES || "375x812,390x844,430x932").split(",").map((t) => t.split("x").map(Number))
const sabotage = process.env.SABOTAGE
const lire = (f) => JSON.parse(readFileSync(new URL(`../../src/components/parcours/gen/${f}`, import.meta.url), "utf8"))
const SCENES = Object.keys(lire("etats-ecrans.gen.json")).filter((e) => e.endsWith("-tel"))
const MOI = { connecte: true, offre: "gratuit", reste: 5, retour_le: null, pause: null, mineur: false, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: "lea@exemple.fr", prenom: "Léa", classe: "terminale", voie: "generale", notifications: false, appareil_marque: null, relecture: true, relecture_montree: true }
const t = "2026-11-07T09:00:00.000Z"
const CONV = JSON.stringify({ version: 2, conversations: [{ id: "c1", title: "Licence ou BUT en informatique ?", createdAt: t, updatedAt: t, messages: [{ id: "m1", role: "user", content: "Licence ou BUT en informatique ?", createdAt: t }, { id: "m2", role: "assistant", content: "Les deux mènent à l'informatique.", createdAt: t }] }] })
const PAGES = ["/", "/echeances", "/mes-possibilites", "/reglages", "/rendez-vous", "/compte", "/conversation/c1"]

let total = 0
let rouges = 0
const dire = (ok, nom, detail = "") => {
  total++
  if (!ok) rouges++
  if (!ok) console.log(`FAIL ${nom}${detail ? " : " + detail : ""}`)
}

const mesurer = (page, racine) =>
  page.evaluate(([racine, sabotage]) => {
    const r = document.querySelector(racine)
    if (sabotage === "version") r?.removeAttribute("data-version")
    // Le levier pose un bouton de 600 px dans la page : .cq-tel coupe ce qui dépasse (overflow hidden), donc la page ne
    // déborde pas ; c'est le contrôle des éléments cliquables qui doit le voir (un bloc non cliquable passait vert : levier
    // aveugle relevé par le chantier B1 le 07/11).
    if (sabotage === "deborde") {
      const b = document.createElement("button")
      b.textContent = "sabotage"
      b.style.cssText = "display:block;width:600px;height:40px"
      ;(r?.querySelector("main, [data-page-tel], .scene") ?? r ?? document.body).prepend(b)
    }
    const W = innerWidth
    const out = []
    if (!r || r.getAttribute("data-version") !== "3") out.push(`${racine} sans data-version="3"`)
    const de = document.scrollingElement
    if (de.scrollWidth > W + 1) out.push(`la page déborde de côté : ${de.scrollWidth} pour ${W}`)
    // Un conteneur qui défile de côté par nature (overflow-x auto ou scroll) peut porter des éléments hors champ.
    const defileX = (el) => { for (let p = el.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === "auto" || o === "scroll") return true } return false }
    for (const el of (r ?? document.body).querySelectorAll("button, a[href], input:not([type=hidden]), select, textarea")) {
      if (!el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue
      const b = el.getBoundingClientRect()
      if (b.width < 2 || b.height < 2 || defileX(el)) continue
      if (b.right > W + 1 || b.left < -1) out.push(`« ${(el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 28)} » sort de côté : ${Math.round(b.left)} à ${Math.round(b.right)} pour ${W}`)
    }
    return out
  }, [racine, sabotage])

const nav = await chromium.launch()
for (const [w, h] of TAILLES) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce", hasTouch: true })
  await ctx.addInitScript((c) => { try { localStorage.setItem("orientai_history_v2", c) } catch {} }, CONV)
  const p = await ctx.newPage()
  const erreurs = []
  p.on("pageerror", (e) => erreurs.push(String(e)))
  await p.route("**/api/v1/moi", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(MOI) }))
  for (const u of PAGES) {
    erreurs.length = 0
    await p.goto(`${BASE}${u}`, { waitUntil: "domcontentloaded", timeout: 180000 })
    await p.waitForSelector('html[data-coquille="prete"]', { state: "attached", timeout: 120000 })
    await p.waitForTimeout(400)
    const d = await mesurer(p, ".cq-tel")
    dire(d.length === 0 && erreurs.length === 0, `${w}x${h} ${u}`, [...d, ...erreurs].slice(0, 4).join(" | "))
  }
  for (const e of SCENES) {
    erreurs.length = 0
    await p.goto(`${BASE}/essai-scene?ecran=${e}&nu=1`, { waitUntil: "domcontentloaded", timeout: 180000 })
    await p.waitForSelector(".scene", { timeout: 120000 })
    await p.waitForTimeout(300)
    const d = await mesurer(p, '[data-parcours="tel"]')
    dire(d.length === 0 && erreurs.length === 0, `${w}x${h} ${e}`, [...d, ...erreurs].slice(0, 4).join(" | "))
  }
  await ctx.close()
}
await nav.close()
if (!total) throw new Error("aucun contrôle joué : une preuve sur zéro élément ne prouve rien")
console.log(`${total - rouges} verts sur ${total}`)
process.exit(rouges ? 1 : 0)
