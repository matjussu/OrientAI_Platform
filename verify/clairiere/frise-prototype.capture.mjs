/**
 * PROTOTYPE, à jeter (ordre 2026-11-10-2101) : captures de la frise « Vos dates », avant (route /, main) et les trois
 * directions (/prototypes/frise?v=2..4), plus v=1 (la frise de main rendue par la route du prototype) comme témoin que
 * la route ne change rien à l'avant. Forme de v3-telephone.capture.mjs (Playwright du kit, horloge fixe, doublure du
 * serveur de comptes, mouvement réduit) ; settle() du kit avant chaque capture.
 *   node verify/clairiere/frise-prototype.capture.mjs <BASE> <LxH> <sortie>
 * Cas (horloge, Paris) : 4 dates (10/11/2026), 2 dates (20/03/2027), 1 date (15/04/2027), date proche (15/01/2027,
 * le 18 janv. est à 3 jours).
 * Par capture : image de la page, image de la frise (ou de la carte du téléphone), erreurs de la console sans filtre,
 * débordement horizontal, et des mesures de géométrie (chevauchement de textes, bords du trait, alignements).
 * Levier de falsification : SABOTAGE=chevauche décale le 2e texte sur le 1er ; le contrôle de chevauchement doit rougir.
 */
import { chromium } from "/home/matteo_linux/projets/.claude/verify-kit/node_modules/@playwright/test/index.mjs"
import { settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"
import { mkdirSync, writeFileSync } from "node:fs"

const [BASE, TAILLE, OUT] = process.argv.slice(2)
const [w, h] = TAILLE.split("x").map(Number)
const tel = w < 768
mkdirSync(OUT, { recursive: true })
const SABOTAGE = process.env.SABOTAGE

const MOI = { connecte: true, offre: "gratuit", reste: 5, retour_le: null, pause: null, mineur: false, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: "camille.martin@exemple.fr", prenom: "camille", classe: "terminale", voie: "generale", notifications: false, appareil_marque: null }
const PROFIL = JSON.stringify({ version: 1, profile: { firstName: "Camille", audience: "lyceen" } })
const OFFRES = { prix: { mois: null, pack_parcoursup: null, pack_monmaster: null }, fin: { pack_parcoursup: "2027-09-09", pack_monmaster: null } }

const CAS = [
  ["4-dates", "2026-11-10T10:00:00+01:00"],
  ["2-dates", "2027-03-20T10:00:00+01:00"],
  ["1-date", "2027-04-15T10:00:00+02:00"],
  ["proche", "2027-01-15T10:00:00+01:00"],
]
const VERSIONS = [
  ["avant", "/"],
  ["v1-actuelle", "/prototypes/frise?v=1&barre=0"],
  ["echelle", "/prototypes/frise?v=2&barre=0"],
  ["agenda", "/prototypes/frise?v=3&barre=0"],
  ["horizon", "/prototypes/frise?v=4&barre=0"],
]

async function capturer(nav, [cas, horloge], [version, chemin]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce", deviceScaleFactor: tel ? 2 : 1, hasTouch: tel, isMobile: false })
  const page = await ctx.newPage()
  await page.clock.setFixedTime(new Date(horloge))
  const erreurs = []
  page.on("pageerror", (e) => erreurs.push(String(e)))
  page.on("console", (m) => m.type() === "error" && erreurs.push(m.text()))
  const json = (r, s, c) => r.fulfill({ status: s, contentType: "application/json", body: JSON.stringify(c) })
  await page.route("**/api/v1/**", (r) => {
    const u = new URL(r.request().url()).pathname
    if (u === "/api/v1/moi") return json(r, 200, MOI)
    if (u === "/api/v1/offres") return json(r, 200, OFFRES)
    if (u === "/api/v1/paiement/etat") return json(r, 200, { etat: "" })
    return json(r, 200, { ok: true })
  })
  await page.addInitScript((p) => { try { localStorage.setItem("orientai_profile_v1", p) } catch {} }, PROFIL)
  await page.goto(BASE + chemin, { waitUntil: "networkidle" }).catch(() => {})
  const cible = tel ? ".cq-tel .acc-date" : ".cq-ordi .frise"
  await page.waitForSelector(cible, { timeout: 15000 }).catch((e) => erreurs.push("attente: " + e.message))
  await settle(page, { extraMs: 600 })
  if (SABOTAGE === "chevauche") {
    await page.evaluate(() => {
      const t = [...document.querySelectorAll(".cq-ordi .frise :is(.pf-texte, .pf-b-col, .jalon)")]
      if (t[1]) {
        const a = t[0].getBoundingClientRect(), b = t[1].getBoundingClientRect()
        t[1].style.transform = `translate(${a.left - b.left}px, ${a.top - b.top}px)`
      }
    })
  }
  const mesure = await page.evaluate((tel) => {
    const r = (e) => e.getBoundingClientRect()
    const deborde = Math.max(0, document.documentElement.scrollWidth - window.innerWidth)
    if (tel) {
      const c = document.querySelector(".cq-tel .acc-date")
      const b = c && r(c)
      return { deborde, carte: b && { l: b.left, r: b.right, t: b.top, b: b.bottom } }
    }
    const f = document.querySelector(".cq-ordi .frise")
    if (!f) return { deborde, absente: true, n: 0, chevauchements: [], horsBloc: 0 }
    const bf = r(f)
    // Blocs de texte d'une date : chacun est l'ensemble des nœuds texte d'un jalon.
    const items = [...f.querySelectorAll("ol > li")]
    const textes = items.map((li) => {
      const z = [...li.querySelectorAll(".date, .quoi, .dans, .pf-date, .pf-quoi, .pf-dans, .pf-b-jour")].map(r).filter((x) => x.width > 0)
      return { l: Math.min(...z.map((x) => x.left)), r: Math.max(...z.map((x) => x.right)), t: Math.min(...z.map((x) => x.top)), b: Math.max(...z.map((x) => x.bottom)) }
    })
    const chevauchements = []
    for (let i = 0; i < textes.length; i++) for (let j = i + 1; j < textes.length; j++) {
      const a = textes[i], c = textes[j]
      if (a.l < c.r - 0.5 && c.l < a.r - 0.5 && a.t < c.b - 0.5 && c.t < a.b - 0.5) chevauchements.push([i, j])
    }
    const horsBloc = textes.filter((x) => x.l < bf.left || x.r > bf.right || x.t < bf.top || x.b > bf.bottom).length
    const soleils = [...f.querySelectorAll(".pf-soleil, .jalon .pt svg")].map(r).map((x) => ({ l: x.left, cx: x.left + x.width / 2, b: x.bottom, w: x.width }))
    const trait = f.querySelector(".pf-a-axe, .pf-c-horizon")
    const bt = trait && r(trait)
    const tete = r(f.querySelector(".frise-tete"))
    return {
      deborde, bloc: { l: bf.left, r: bf.right, t: bf.top, b: bf.bottom }, tete: { l: tete.left, r: tete.right },
      n: items.length, textes, chevauchements, horsBloc, soleils, trait: bt && { l: bt.left, r: bt.right, y: bt.top },
      textesDates: items.map((li) => li.querySelector(".pf-date, .date, .vh")?.textContent),
    }
  }, tel)
  const nom = `${cas}-${version}`
  await page.screenshot({ path: `${OUT}/${nom}.png` })
  await page.locator(cible).first().screenshot({ path: `${OUT}/${nom}.bloc.png` }).catch((e) => erreurs.push("bloc: " + e.message))
  await ctx.close()
  return { cas, version, erreurs, ...mesure }
}

const nav = await chromium.launch()
const resultats = []
for (const c of CAS) for (const v of VERSIONS) {
  const r = await capturer(nav, c, v)
  resultats.push(r)
  console.log(`${r.cas} ${r.version}${r.absente ? " | FRISE ABSENTE" : ""} | erreurs: ${r.erreurs.length} ${r.erreurs.slice(0, 2).join(" / ").slice(0, 200)} | déborde: ${r.deborde}${tel ? "" : ` | dates: ${r.n} | chevauchements: ${r.chevauchements.length} | hors bloc: ${r.horsBloc}`}`)
}
await nav.close()
if (!resultats.length) throw new Error("aucune capture : une preuve sur zéro capture ne prouve rien")
writeFileSync(`${OUT}/resultats.json`, JSON.stringify(resultats, null, 2))
