// Captures des états de la conversation au téléphone (ordre 2026-11-07-2016, chantier A2). Sous servir.sh (BASE posée) :
//   node verify/clairiere/v3-tel-conversation.capture.mjs <dossier de sortie> [etats...]
// Sortie : <dossier>/<LxH>/<état>.png (et -bas.png), DOM (.cq-tel au téléphone, #main à l'ordinateur), bilan*.txt (console
// sans filtre, débordement). Le témoin de l'ordinateur compare deux sorties ORDI=1 (main et la branche), image et DOM.
// Variables : TAILLES="375x812,390x844,430x932" (défaut), ORDI=1 (états -ordi aux tailles 1536x695 et 1920x840, DOM de
// #main gardé : témoin de l'ordinateur sur tous les états, pas seulement l'écran commun), MOUVEMENT=1 (sans mouvement
// réduit), BAS=1 (le fil défilé en bas, en plus), ACTIF=1 (appuis au toucher, au téléphone).
// États : ceux des harnais (verify/clairiere/etats-lot1.mjs), réutilisés tels quels (stockage local, relais doublé qui
// remplace fetch avant le chargement, geste), dans la forme du témoin commun (v3-telephone.capture.mjs) : doublure de
// /api/v1/** au réseau, horloge fixe du harnais, mouvement réduit. Console relevée sans filtre, débordement mesuré.
import { mkdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"

const { chromium } = await import("/home/matteo_linux/projets/.claude/verify-kit/node_modules/@playwright/test/index.mjs")
const { ETATS } = await import("./etats-lot1.mjs")
const { ecarterSouris } = await import("./etats.mjs")

const [, , sortie, ...demandes] = process.argv
const BASE = process.env.BASE
if (!BASE || !sortie) throw new Error("BASE et dossier de sortie requis")

export const LISTE = {
  attente: "Conv-1-attente",
  reponse: "Conv-2C-reponse",
  formations: "Conv-3-formations",
  verifie: "Ver-1-ouvert",
  absence: "Ver-2-absence",
  crise: "Cas-1-crise",
  "aide-fort": "Cas-2-aide-fort",
  "aide-leger": "Cas-3-aide-leger",
  doux: "Cas-4-phrase-douce",
  "hors-sujet": "Cas-5-hors-sujet",
  secours: "Pan-1-reponse-incomplete",
  reseau: "Pan-2-connexion-perdue",
  indisponible: "Pan-3-claire-indisponible",
  arretee: "Pan-4-reponse-arretee",
  signaler: "Pan-5-signaler",
  signale: "Pan-6-signale",
}
const ORDI = process.env.ORDI === "1"
const TAILLES = (process.env.TAILLES ?? (ORDI ? "1536x695,1920x840" : "375x812,390x844,430x932")).split(",").map((t) => t.split("x").map(Number))
// MOUVEMENT=apres : état amené en mouvement réduit (les gestes des harnais attendent la fin de toutes les animations, et une
// boucle ne finit jamais en mouvement normal : capture du 07/11 bloquée sur crise), puis mouvement normal pour les appuis.
const MOUVEMENT = process.env.MOUVEMENT === "1"
const MOUVEMENT_APRES = process.env.MOUVEMENT === "apres"
const BAS = process.env.BAS === "1"
const ACTIF = process.env.ACTIF === "1"
const mise = ORDI ? ".cq-ordi" : ".cq-tel"

// Doublure du serveur de comptes, celle du témoin commun (v3-telephone.capture.mjs) : élève connectée, offre gratuite.
const MOI = { connecte: true, offre: "gratuit", reste: 5, retour_le: null, pause: null, mineur: false, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: "camille.martin@exemple.fr", prenom: "camille", classe: "terminale", voie: "generale", notifications: false, appareil_marque: null, relecture: true, relecture_montree: true }
const OFFRES = { prix: { mois: null, pack_parcoursup: null, pack_monmaster: null }, fin: { pack_parcoursup: "2027-09-09", pack_monmaster: null } }

const noms = demandes.length ? demandes : Object.keys(LISTE)
const navigateur = await chromium.launch()
const bilan = []
for (const nom of noms) {
  const cle = `${LISTE[nom]}-${ORDI ? "ordi" : "tel"}.dc.html`
  const etat = ETATS[cle]
  if (!etat) throw new Error(`état inconnu : ${nom} (${cle})`)
  for (const [w, h] of TAILLES) {
    const dossier = join(sortie, `${w}x${h}`)
    mkdirSync(dossier, { recursive: true })
    const ctx = await navigateur.newContext({ viewport: { width: w, height: h }, reducedMotion: MOUVEMENT ? "no-preference" : "reduce", deviceScaleFactor: 1, hasTouch: !ORDI, isMobile: false, baseURL: BASE })
    const page = await ctx.newPage()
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
    try {
      if (etat.jour) await page.clock.setFixedTime(new Date(etat.jour))
      const stockage = etat.stockage ? await etat.stockage(page) : {}
      await page.addInitScript((s) => {
        for (const [k, v] of Object.entries(s)) localStorage.setItem(k, JSON.stringify(v))
      }, stockage)
      await page.goto(etat.route)
      await page.waitForSelector('html[data-coquille="prete"]', { state: "attached" })
      await page.waitForLoadState("networkidle")
      await page.evaluate(() => document.fonts.ready)
      if (etat.geste) await etat.geste(page)
      await Promise.race([ecarterSouris(page).catch(() => {}), new Promise((ok) => setTimeout(ok, 4000))])
      await page.evaluate(() => document.fonts.ready)
      if (MOUVEMENT_APRES) await page.emulateMedia({ reducedMotion: "no-preference" })
      await page.waitForTimeout(300)
      const deborde = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth))
      await page.screenshot({ path: join(dossier, `${nom}.png`) })
      if (ORDI) writeFileSync(join(dossier, `${nom}.main.html`), await page.evaluate(() => document.querySelector("#main")?.outerHTML ?? ""))
      else writeFileSync(join(dossier, `${nom}.tel.html`), await page.evaluate(() => document.querySelector(".cq-tel")?.outerHTML ?? ""))
      if (BAS) {
        const defile = await page.evaluate((m) => {
          const f = document.querySelector(`${m} .fil`)
          if (!f || f.scrollHeight <= f.clientHeight + 4) return false
          f.scrollTop = f.scrollHeight
          return true
        }, mise)
        if (defile) {
          await page.waitForTimeout(400)
          await page.screenshot({ path: join(dossier, `${nom}-bas.png`) })
        }
      }
      if (ACTIF && !ORDI && w === 390) {
        // Appui au toucher : bouton de la souris tenu sur l'élément (:active), capture pendant l'appui, puis relâché.
        const cibles = [
          [".cq-tel .carte-f > a", "carte"],
          [".cq-tel .carte-f .garder", "garder"],
          [".cq-tel .sources-ligne .pastille", "source"],
          [".cq-tel .btn-reessayer", "reessayer"],
          [".cq-tel .appel", "appel"],
          [".cq-tel .verifie", "verifie"],
          [".cq-tel .actions-rep .ico", "action"],
          [".cq-tel .choix-l", "motif"],
        ]
        for (const [sel, lib] of cibles) {
          const el = page.locator(sel).first()
          if (!(await el.count()) || !(await el.isVisible())) continue
          await el.scrollIntoViewIfNeeded()
          const b = await el.boundingBox()
          await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
          await page.mouse.down()
          await page.waitForTimeout(450)
          const x = Math.max(0, b.x - 24), y = Math.max(0, b.y - 20)
          const clip = { x, y, width: Math.min(w - x, b.width + 48), height: Math.min(h - y, b.height + 40) }
          await page.screenshot({ path: join(dossier, `appui-${nom}-${lib}.png`), clip })
          const lu = await el.evaluate((e) => {
            const s = e.querySelector("svg") ?? e
            return { transform: getComputedStyle(e).transform, icone: getComputedStyle(s).transform }
          })
          bilan.push(`APPUI ${nom} ${lib} ${MOUVEMENT || MOUVEMENT_APRES ? "mouvement" : "reduit"} ${JSON.stringify(lu)}`)
          // Relâché hors de l'élément : pas de clic (le motif, la fiche, l'appel ne partent pas).
          await page.mouse.move(2, 2)
          await page.mouse.up()
          await page.waitForTimeout(400)
          await page.screenshot({ path: join(dossier, `repos-${nom}-${lib}.png`), clip })
        }
      }
      bilan.push(`${nom} ${w}x${h} : ok | erreurs: ${erreurs.length} | deborde: ${deborde}${erreurs.length ? " | " + erreurs.join(" || ") : ""}`)
    } catch (e) {
      bilan.push(`${nom} ${w}x${h} : ECHEC ${String(e.message).split("\n")[0]}`)
      await page.screenshot({ path: join(dossier, `ECHEC-${nom}.png`) }).catch(() => {})
    } finally {
      await ctx.close()
    }
  }
}
await navigateur.close()
writeFileSync(join(sortie, `bilan${ORDI ? "-ordi" : ""}${MOUVEMENT ? "-mouvement" : ""}.txt`), bilan.join("\n") + "\n")
console.log(bilan.join("\n"))
