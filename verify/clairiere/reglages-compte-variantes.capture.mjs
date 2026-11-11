/**
 * PROTOTYPE, branche maquette/reglages-compte (ordre Jarvis 2026-11-11-0050) : captures de Réglages et Mon compte, état
 * actuel et variantes de style, mêmes états pour toutes. Même forme que verify/clairiere/v3-tel-compte.capture.mjs :
 * doublure de /api/v1/**, horloge fixe, mouvement réduit, chromium du verify-kit.
 *   node verify/clairiere/reglages-compte-variantes.capture.mjs <BASE> <LxH> <sortie>    VARIANTES=avant,colonne,...  ETATS=<regex>
 * Par capture : image de la fenêtre, erreurs de la console sans filtre, débordement de côté, variante réellement posée sur
 * la page (lue, pas supposée), et l'empreinte du DOM de la page (texte, balises, attributs) : elle doit être la même pour
 * toutes les variantes d'un même état, sinon la structure a changé (règle 14455).
 */
import { chromium } from "/home/matteo_linux/projets/.claude/verify-kit/node_modules/@playwright/test/index.mjs"
import { createHash } from "node:crypto"
import { mkdirSync, writeFileSync } from "node:fs"

const [BASE, TAILLE, OUT] = process.argv.slice(2)
const [w, h] = TAILLE.split("x").map(Number)
mkdirSync(OUT, { recursive: true })
const VARIANTES = (process.env.VARIANTES || "avant,colonne,panneaux,sections").split(",")
const NUMERO = { avant: 1, colonne: 2, panneaux: 3, sections: 4 }

const moiDe = (o) => ({ connecte: true, offre: "gratuit", reste: 5, retour_le: null, pause: null, mineur: false, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: "camille.martin@exemple.fr", prenom: "camille", classe: "Terminale", voie: "generale", notifications: false, appareil_marque: null, ...o })
const VISITEUR = { connecte: false, offre: "gratuit", reste: 1, retour_le: null, pause: null, mineur: null, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: null, prenom: null, classe: null, voie: null, notifications: false, appareil_marque: null }
const OFFRES = { prix: { mois: null, pack_parcoursup: null, pack_monmaster: null }, fin: { pack_parcoursup: "2027-09-09", pack_monmaster: null } }

// [nom, chemin, moi, geste, etatPaiement]. Les cinq de l'ordre, puis le bas des pages qui défilent (Supprimer, À propos).
const ETATS = [
  ["reglages-connecte", "/reglages", moiDe({})],
  ["reglages-sans-compte", "/reglages", VISITEUR],
  ["compte-gratuit", "/compte", moiDe({})],
  ["compte-premium", "/compte", moiDe({ offre: "mois" })],
  ["compte-mineur-parent", "/compte", moiDe({ mineur: true, offre: "mois", payeur: "parent" }), null, "parentok"],
  ["reglages-connecte-bas", "/reglages", moiDe({}), "bas"],
  ["compte-premium-bas", "/compte", moiDe({ offre: "mois" }), "bas"],
  ["compte-mineur-parent-bas", "/compte", moiDe({ mineur: true, offre: "mois", payeur: "parent" }), "bas", "parentok"],
]

async function capturer(nav, variante, [nom, chemin, moi, geste, etatPaiement]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce", deviceScaleFactor: 1, hasTouch: w < 768, isMobile: false })
  const page = await ctx.newPage()
  await page.clock.setFixedTime(new Date("2026-11-11T10:00:00+01:00"))
  const erreurs = []
  page.on("pageerror", (e) => erreurs.push(String(e)))
  page.on("console", (m) => m.type() === "error" && erreurs.push(m.text()))
  const json = (r, s, c) => r.fulfill({ status: s, contentType: "application/json", body: JSON.stringify(c) })
  await page.route("**/api/v1/**", (r) => {
    const u = new URL(r.request().url()).pathname
    if (u === "/api/v1/moi") return json(r, 200, moi)
    if (u === "/api/v1/offres") return json(r, 200, OFFRES)
    if (u === "/api/v1/paiement/etat") return json(r, 200, { etat: etatPaiement ?? "" })
    return json(r, 200, { ok: true })
  })
  await page.addInitScript(() => { try { sessionStorage.clear() } catch {} })
  await page.goto(`${BASE}${chemin}?v=${NUMERO[variante]}`, { waitUntil: "networkidle" }).catch(() => {})
  await page.waitForSelector('html[data-coquille="prete"]', { timeout: 15000 }).catch(() => erreurs.push("coquille jamais prête"))
  await page.waitForTimeout(1500)
  // Le sélecteur et l'indicateur de Next (mode dev) ne sont pas dans le dessin jugé.
  await page.addStyleTag({ content: "[data-proto-selecteur],nextjs-portal{display:none!important}" })
  if (geste === "bas") {
    await page.evaluate(() => {
      for (const el of document.querySelectorAll("*")) {
        const cs = getComputedStyle(el)
        if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 4) el.scrollTop = el.scrollHeight
      }
      window.scrollTo(0, document.documentElement.scrollHeight)
    })
    await page.waitForTimeout(500)
  }
  const posee = await page.evaluate(() => document.documentElement.dataset.protoRc ?? "avant")
  const deborde = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth))
  // Empreinte de la structure : la page sans le sélecteur, attributs de style compris (une variante ne doit toucher que
  // des feuilles de style, pas un style en ligne).
  const dom = await page.evaluate(() => {
    const out = []
    const visite = (n, prof) => {
      if (n.nodeType === 3) { const t = n.textContent.replace(/\s+/g, " ").trim(); if (t) out.push(" ".repeat(prof) + JSON.stringify(t)); return }
      if (n.nodeType !== 1) return
      const tag = n.tagName.toLowerCase()
      if (["script", "style", "link", "meta", "noscript", "next-route-announcer", "template", "nextjs-portal"].includes(tag)) return
      if (n.hasAttribute("data-proto-selecteur")) return
      // Le fondu bas de Réglages (data-fondu) est posé par main seulement quand la page défile, et masqué en V3
      // (v3-compte.css) : il suit la hauteur, pas la structure. Mesuré le 11/11 : seule ligne d'écart entre Colonne (défile)
      // et Panneaux (ne défile pas) sur reglages-connecte à 1536 x 695.
      if (n.hasAttribute("data-fondu")) return
      const attrs = [...n.attributes].map((a) => `${a.name}=${JSON.stringify(a.value.replace(/localhost(%3A|:)\d+/g, "localhost").replace(/([?&])v=\d/, "$1v=N"))}`).sort().join(" ")
      out.push(" ".repeat(prof) + `<${tag} ${attrs}>`)
      for (const c of n.childNodes) visite(c, prof + 1)
    }
    visite(document.body, 0)
    return out.join("\n")
  })
  const fichier = `${variante}-${nom}`
  await page.screenshot({ path: `${OUT}/${fichier}.png` })
  writeFileSync(`${OUT}/${fichier}.dom.txt`, dom)
  await ctx.close()
  return { variante, etat: nom, posee, erreurs, deborde, dom: createHash("sha256").update(dom).digest("hex").slice(0, 16), lignesDom: dom.split("\n").length }
}

const seulement = process.env.ETATS ? new RegExp(process.env.ETATS) : null
const nav = await chromium.launch()
const resultats = []
for (const v of VARIANTES)
  for (const e of ETATS) {
    if (seulement && !seulement.test(e[0])) continue
    const r = await capturer(nav, v, e)
    resultats.push(r)
    console.log(`${v} ${e[0]} | posée: ${r.posee} | erreurs: ${r.erreurs.length}${r.erreurs.length ? " " + r.erreurs.slice(0, 2).join(" | ") : ""} | déborde: ${r.deborde} | dom: ${r.dom} (${r.lignesDom})`)
  }
await nav.close()
if (!resultats.length) throw new Error("aucun état capturé : une preuve sur zéro état ne prouve rien")
writeFileSync(`${OUT}/resultats-${TAILLE}.json`, JSON.stringify(resultats, null, 2))
const fausses = resultats.filter((r) => r.posee !== r.variante)
if (fausses.length) throw new Error(`variante demandée non posée : ${fausses.map((r) => `${r.variante}/${r.etat} -> ${r.posee}`).join(", ")}`)
// Même structure : par état, une seule empreinte de DOM pour toutes les variantes.
for (const e of new Set(resultats.map((r) => r.etat))) {
  const empreintes = new Set(resultats.filter((r) => r.etat === e).map((r) => r.dom))
  if (empreintes.size !== 1) console.log(`STRUCTURE DIFFÉRENTE pour ${e} : ${[...empreintes].join(", ")}`)
}
