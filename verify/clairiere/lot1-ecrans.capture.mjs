/**
 * Lot 1 « les écrans » (ordre Jarvis 2026-12-02-0910) : captures avant / après de chaque écran touché, ordinateur et
 * téléphone, pour chaque profil demandé (sans compte, Terminale, BUT, Licence 3, Prépa, Licence 1). C'est sur elles que
 * Matteo tranche.
 *   node verify/clairiere/lot1-ecrans.capture.mjs <BASE> <sortie> <avant|apres> [vente]
 * `vente` : /api/v1/offres rend le Pack Mon Master en vente (prix 20 €, fin au 30 août 2027), état d'après la migration 0016
 * et le prix Stripe ; sans lui, l'état de la prod du 02/12 (pas de prix ni de fin pour ce pack).
 *
 * LES PROFILS SONT DOUBLÉS : /api/v1/moi et /api/v1/offres sont interceptés (pas de base en local, mesure du 01/12). Ces
 * captures prouvent le RENDU de chaque profil, pas la chaîne serveur ; le serveur a ses propres tests (moi.ts, routes-paiement).
 * Jour figé au 02/12/2026 10 h à Paris (jour de l'ordre), retour des questions au samedi 05/12 6 h.
 *
 * Écrit `<phase>-<écran>-<profil>-<ordi|tel>.png` et resultats-<phase>.json : par capture, les textes relevés dans le DOM
 * (questions proposées, phrase grise, titre et dates de la frise, carte de date du téléphone, bloc d'Échéances, carte du
 * mur, bouton de la carte Gratuit et sa ligne, carte du pack, étiquettes de la fiche), les chaînes entre crochets visibles,
 * les erreurs de console sans filtre et le débordement de côté.
 */
import { chromium } from "/home/matteo_linux/projets/.claude/verify-kit/node_modules/@playwright/test/index.mjs"
import { settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"

import { lireEtats } from "./lots.mjs"

const [BASE, OUT, PHASE, MODE] = process.argv.slice(2)
if (!BASE || !OUT || !["avant", "apres"].includes(PHASE)) throw new Error("usage : <BASE> <sortie> <avant|apres> [vente]")
const VENTE = MODE === "vente"
mkdirSync(OUT, { recursive: true })

const JOUR = "2026-12-02T09:00:00.000Z"
const RETOUR = "2026-12-05T05:00:00.000Z"
const base = { offre: "gratuit", reste: 3, retour_le: RETOUR, pause: null, mineur: false, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: "eleve@exemple.fr", notifications: false, relecture: false, relecture_montree: false, appareil_marque: null, liste_compte: false, memoire_allumee: null, quota_semaine: 5 }
const PROFILS = {
  "sans-compte": { ...base, connecte: false, reste: 1, retour_le: null, email: null, prenom: null, classe: null, voie: null },
  terminale: { ...base, connecte: true, prenom: "Léa", classe: "Terminale", voie: "Générale" },
  but: { ...base, connecte: true, prenom: "Yanis", classe: "BUT", voie: "Sciences et techno" },
  licence3: { ...base, connecte: true, prenom: "Inès", classe: "Licence 3", voie: "Droit" },
  prepa: { ...base, connecte: true, prenom: "Hugo", classe: "Prépa", voie: "Sciences et techno" },
  licence1: { ...base, connecte: true, prenom: "Karim", classe: "Licence 1", voie: "Économie, gestion" },
  // Écrans de l'élève mineur (« Attendre samedi » aligné, Matteo 16290).
  "terminale-mineure": { ...base, connecte: true, mineur: true, prenom: "Léa", classe: "Terminale", voie: "Générale" },
}
const OFFRES = {
  prix: { mois: "4,90 €", pack_parcoursup: "20 €", pack_monmaster: VENTE ? "20 €" : null },
  fin: { pack_parcoursup: "2027-09-09T21:59:59.000Z", pack_monmaster: VENTE ? "2027-08-30T21:59:59.000Z" : null },
  rappels: true,
}
const TAILLES = { ordi: { width: 1280, height: 800, deviceScaleFactor: 1 }, tel: { width: 390, height: 844, deviceScaleFactor: 2 } }
const ETATS = await lireEtats()
// [écran, profils, adresse ou état de l'atelier]
const ECRANS = [
  ["accueil", Object.keys(PROFILS), "/"],
  ["echeances", Object.keys(PROFILS), "/echeances"],
  ["mur", ["licence1"], "/?mur=QUOTA_EPUISE"],
  ["offres", ["terminale", "licence3"], "/offres?depuis=mur&retour=%2F"],
  ["fiche", ["sans-compte"], "Conv-5-fiche-{cote}.dc.html"],
  ["mineur", ["terminale-mineure"], "/offres/parent?depuis=mur&retour=%2F"],
  ["envoye", ["terminale-mineure"], "/offres/parent/envoye?depuis=mur&retour=%2F"],
]

const nav = await chromium.launch()
const resultats = {}
let echecs = 0
// En mode vente, seul l'écran des offres change : les autres ne lisent pas /api/v1/offres.
// ECRANS=mineur,envoye : ne rejouer que ces écrans (les autres captures restent).
const SEULS = process.env.ECRANS?.split(",")
for (const [ecran, profils, adresse] of ECRANS.filter(([e]) => (!VENTE || e === "offres") && (!SEULS || SEULS.includes(e))))
  for (const profil of profils)
    for (const cote of ["ordi", "tel"]) {
      const nom = `${ecran}-${profil}-${cote}`
      const t = TAILLES[cote]
      const ctx = await nav.newContext({ viewport: { width: t.width, height: t.height }, deviceScaleFactor: t.deviceScaleFactor, reducedMotion: "reduce", hasTouch: cote === "tel", baseURL: BASE })
      const page = await ctx.newPage()
      const erreurs = []
      page.on("pageerror", (e) => erreurs.push(String(e)))
      page.on("console", (m) => m.type() === "error" && erreurs.push(m.text()))
      page.on("response", (r) => r.status() >= 400 && erreurs.push(`réponse ${r.status()} : ${new URL(r.url()).pathname}`))
      await page.route("**/api/v1/**", (r) => {
        const u = new URL(r.request().url()).pathname
        const corps = u === "/api/v1/moi" ? PROFILS[profil] : u === "/api/v1/offres" ? OFFRES : { ok: true }
        return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(corps) })
      })
      await page.route("**/api/v2/fiches**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ fiches: [], inconnus: [] }) }))
      try {
        await page.clock.setFixedTime(new Date(JOUR))
        let route = adresse
        // L'offre choisie avant la demande au parent (CLE_CHOIX_OFFRE, routes.ts), comme après un clic sur « Choisir le pack ».
        await page.addInitScript(() => sessionStorage.setItem("clairiere_choix_offre", JSON.stringify({ offre: "pack", accord: false })))
        if (adresse.endsWith(".dc.html")) {
          const etat = ETATS[adresse.replace("{cote}", cote)]
          if (!etat) throw new Error(`état introuvable : ${adresse}`)
          const stockage = etat.stockage ? await etat.stockage(page) : {}
          await page.addInitScript((s) => {
            for (const [k, v] of Object.entries(s)) localStorage.setItem(k, JSON.stringify(v))
          }, stockage)
          route = etat.route
          await page.goto(route)
          await page.waitForSelector('html[data-coquille="prete"]')
          await page.waitForLoadState("networkidle")
          if (etat.geste) await etat.geste(page)
        } else {
          await page.goto(route)
          await page.waitForLoadState("networkidle")
          // Le parcours d'achat (offres, demande au parent) vit hors de la coquille.
          if (!["offres", "mineur", "envoye"].includes(ecran)) await page.waitForSelector('html[data-coquille="prete"]')
          // Les droits arrivent après le montage : l'écran qui en dépend se repose après eux.
          await page.waitForTimeout(600)
        }
        await settle(page)
        await page.screenshot({ path: join(OUT, `${PHASE}${VENTE ? "-vente" : ""}-${nom}.png`) })
        resultats[nom] = await page.evaluate(() => {
          const vis = (sel) => [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== "hidden")
          const txt = (sel) => vis(sel).map((e) => e.textContent.replace(/\s+/g, " ").trim())
          return {
            questions: txt(".puces .puce"),
            phrase_grise: vis("textarea").map((e) => e.getAttribute("placeholder")).filter(Boolean),
            frise: txt(".frise-tete h2, .ech-date"),
            cartes: txt(".raccourcis a, [aria-label='Pour commencer'] a"),
            carte_date_tel: txt(".acc-date"),
            echeances_bloc: txt(".v3-vide"),
            echeances_tete: txt(".prochaine h2, .prochaine p").slice(0, 3),
            mur: txt(".mu-barre p, .mu-barre h2, .mu-barre h3"),
            gratuit: txt("article[data-o='gratuit'] .of-b, article[data-o='gratuit'] .of-sous"),
            rester: txt("button, .of-sous").filter((t) => /samedi|Rester en gratuit|Attendre/.test(t)),
            pack: txt("article[data-o] .of-manque, article[data-o]:not([data-o='gratuit']):not([data-o='mois']) p"),
            etiquettes: txt(".etiqs .etiq"),
            crochets: (document.body.innerText.match(/\[[^\]\n]{1,20}\]/g) ?? []),
            deborde: document.documentElement.scrollWidth > document.documentElement.clientWidth,
          }
        })
        resultats[nom].erreurs_console = erreurs
      } catch (e) {
        echecs++
        resultats[nom] = { echec: e.message.split("\n")[0], erreurs_console: erreurs }
      }
      await ctx.close()
    }
await nav.close()
const fichier = join(OUT, `resultats-${PHASE}${VENTE ? "-vente" : ""}.json`)
// Un rejeu partiel complète les relevés de la passe entière au lieu de les écraser.
const anciens = SEULS && existsSync(fichier) ? JSON.parse(readFileSync(fichier, "utf8")) : {}
writeFileSync(fichier, JSON.stringify({ ...anciens, ...resultats }, null, 2) + "\n")
console.log(`${Object.keys(resultats).length} captures, ${echecs} échecs`)
if (echecs) process.exit(1)
