/**
 * Frise Échelle (ordre 2026-11-10-2210) : captures et mesures de la frise « Vos dates » sur « / ». Le même script tourne
 * contre la build de main (avant) et contre celle de cette branche (après) ; un serveur à la fois sur la machine.
 *   node verify/clairiere/frise-echelle.capture.mjs <BASE> <LxH> <sortie>
 * Forme de v3-telephone.capture.mjs : Playwright du kit, settle() du kit, horloge fixe, doublure du serveur de comptes
 * (compte connecté, terminale), mouvement réduit.
 * Cas (horloge, Paris) : 4 dates (10/11/2026), 2 dates (20/03/2027), 1 date (15/04/2027), date proche (15/01/2027, le
 * 18 janv. est à 3 jours), et rendez-vous (10/02/2027, rendez-vous le 18/02 à 18 h 00 : il devient la date proche).
 * Par cas : image de la page, image du bloc (ordinateur) ou de la carte (téléphone), erreurs de la console sans filtre,
 * débordement de la page, et à l'ordinateur : chevauchements entre textes (repère « aujourd'hui » compris), textes hors
 * du bloc, air entre l'en-tête et le premier texte, place de la dernière date par rapport au bord droit du trait.
 * Levier de falsification : SABOTAGE=chevauche pose le 2e texte sur le 1er ; le contrôle de chevauchement doit rougir.
 * Sortie : resultats.json et une ligne par cas ; code de sortie 1 si une mesure est hors règle (sans sabotage).
 */
import { chromium } from "/home/matteo_linux/projets/.claude/verify-kit/node_modules/@playwright/test/index.mjs"
import { settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"
import { mkdirSync, writeFileSync } from "node:fs"

const [BASE, TAILLE, OUT] = process.argv.slice(2)
const [w, h] = TAILLE.split("x").map(Number)
const tel = w < 768
mkdirSync(OUT, { recursive: true })
const SABOTAGE = process.env.SABOTAGE
/** Air minimal entre le bas de l'en-tête et le haut du premier texte (point 3 de l'ordre). */
const AIR_MIN = 12

const MOI = { connecte: true, offre: "gratuit", reste: 5, retour_le: null, pause: null, mineur: false, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: "camille.martin@exemple.fr", prenom: "camille", classe: "terminale", voie: "generale", notifications: false, appareil_marque: null, relecture: true, relecture_montree: true }
const PROFIL = JSON.stringify({ version: 1, profile: { firstName: "Camille", audience: "lyceen" } })
const RDV = JSON.stringify({ date: "2027-02-18", libelle: "18 févr.", quoi: "Visio avec Ella", heure: "18:00", avec: "Ella" })
const OFFRES = { prix: { mois: null, pack_parcoursup: null, pack_monmaster: null }, fin: { pack_parcoursup: "2027-09-09", pack_monmaster: null } }

const CAS = [
  ["4-dates", "2026-11-10T10:00:00+01:00", {}],
  ["2-dates", "2027-03-20T10:00:00+01:00", {}],
  ["1-date", "2027-04-15T10:00:00+02:00", {}],
  ["proche", "2027-01-15T10:00:00+01:00", {}],
  ["rendez-vous", "2027-02-10T10:00:00+01:00", { clairiere_rendez_vous_v1: RDV }],
]

async function capturer(nav, [cas, horloge, stockage]) {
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
  await page.addInitScript((s) => { try { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v) } catch {} }, { orientai_profile_v1: PROFIL, ...stockage })
  await page.goto(BASE + "/", { waitUntil: "networkidle" }).catch(() => {})
  const cible = tel ? ".cq-tel .acc-date" : ".cq-ordi .frise"
  await page.waitForSelector(cible, { timeout: 15000 }).catch((e) => erreurs.push("attente: " + e.message))
  await settle(page, { extraMs: 600 })
  if (SABOTAGE === "chevauche") {
    await page.evaluate(() => {
      const t = [...document.querySelectorAll(".cq-ordi .frise :is(.ech-texte, .jalon)")]
      if (!t[1]) return
      const a = t[0].getBoundingClientRect(), b = t[1].getBoundingClientRect()
      t[1].style.translate = `${a.left - b.left}px ${a.top - b.top}px`
    })
  }
  const m = await page.evaluate((tel) => {
    const r = (e) => e.getBoundingClientRect()
    const deborde = Math.max(0, document.documentElement.scrollWidth - window.innerWidth)
    if (tel) return { deborde }
    const f = document.querySelector(".cq-ordi .frise")
    if (!f) return { deborde, absente: true }
    const bf = r(f)
    const boite = (els) => {
      const z = els.map(r).filter((x) => x.width > 0)
      return z.length ? { l: Math.min(...z.map((x) => x.left)), r: Math.max(...z.map((x) => x.right)), t: Math.min(...z.map((x) => x.top)), b: Math.max(...z.map((x) => x.bottom)) } : null
    }
    // Un texte = les lignes d'une date (main : .date, .quoi, .dans ; Échelle : .ech-jour, .ech-quoi), plus le repère.
    const textes = [...f.querySelectorAll("ol > li")].map((li) => boite([...li.querySelectorAll(".date, .quoi, .dans, .ech-jour, .ech-quoi")]))
    const auj = f.querySelector(".ech-auj")
    if (auj) textes.push(boite([auj]))
    const chevauchements = []
    for (let i = 0; i < textes.length; i++) for (let j = i + 1; j < textes.length; j++) {
      const a = textes[i], c = textes[j]
      if (a && c && a.l < c.r - 0.5 && c.l < a.r - 0.5 && a.t < c.b - 0.5 && c.t < a.b - 0.5) chevauchements.push([i, j])
    }
    const horsBloc = textes.filter((x) => x && (x.l < bf.left || x.r > bf.right || x.t < bf.top || x.b > bf.bottom)).length
    const tete = r(f.querySelector(".frise-tete"))
    const air = Math.round(Math.min(...textes.filter(Boolean).map((x) => x.t)) - tete.bottom)
    const trait = f.querySelector(".ech-trait")
    const soleils = [...f.querySelectorAll(".ech-soleil")].map(r)
    const derniere = trait && soleils.length ? Math.round(r(trait).right - (soleils.at(-1).left + soleils.at(-1).width / 2)) : null
    return { deborde, n: f.querySelectorAll("ol > li").length, chevauchements, horsBloc, air, derniereAuBord: derniere, serre: !!f.querySelector("[data-serre]"), dates: [...f.querySelectorAll("ol > li")].map((li) => li.textContent) }
  }, tel)
  const nom = `${cas}`
  await page.screenshot({ path: `${OUT}/${nom}.png` })
  await page.locator(cible).first().screenshot({ path: `${OUT}/${nom}.bloc.png` }).catch((e) => erreurs.push("bloc: " + e.message))
  await ctx.close()
  return { cas, erreurs, ...m }
}

const nav = await chromium.launch()
const resultats = []
let hors = 0
for (const c of CAS) {
  const x = await capturer(nav, c)
  resultats.push(x)
  const fautes = [x.erreurs.length && "erreurs console", x.deborde && "débordement", x.absente && "frise absente", !tel && x.chevauchements?.length && "chevauchement", !tel && x.horsBloc && "hors du bloc", !tel && x.air < AIR_MIN && `air ${x.air} px`].filter(Boolean)
  if (fautes.length) hors++
  console.log(`${x.cas} | erreurs: ${x.erreurs.length} | déborde: ${x.deborde}${tel ? "" : ` | dates: ${x.n} | chevauchements: ${x.chevauchements?.length} | hors bloc: ${x.horsBloc} | air: ${x.air} | dernière au bord: ${x.derniereAuBord} | serre: ${x.serre}`}${fautes.length ? `  <- ${fautes.join(", ")}` : ""}${x.erreurs.length ? ` ${x.erreurs.slice(0, 2).join(" / ").slice(0, 200)}` : ""}`)
}
await nav.close()
if (!resultats.length) throw new Error("aucune capture : une preuve sur zéro capture ne prouve rien")
writeFileSync(`${OUT}/resultats.json`, JSON.stringify(resultats, null, 2))
process.exitCode = hors ? 1 : 0
