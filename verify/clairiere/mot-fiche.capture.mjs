/**
 * Le mot « fiche » face à l'élève (go C de Matteo 16305, mots validés 16308) : captures avant / après du panneau de la
 * formation (2.4), d'une réponse avec son badge (2.2) et du panneau de vérification ouvert (6.1), ordinateur et téléphone.
 * Repris de taux-acces.capture.mjs (même doublure : visiteur, /api/v2/fiches vide).
 *   node verify/clairiere/mot-fiche.capture.mjs <BASE> <sortie> <avant|apres>
 * Les écrans sont mis dans l'état de leur artboard par les états de la spec de conformité (etats*.mjs, lireEtats), à la
 * taille de l'artboard (manifestes references*.json) : 2.3 cartes de la conversation, 2.4 fiche (et son bloc Admission
 * seul : à l'artboard, il est déjà dans la vue, ordinateur et téléphone, mesure du 01/12), 5.1 Mes possibilités. Chromium du verify-kit, mouvement réduit.
 * Écrit, préfixé par la phase, une page par écran, puis resultats-<phase>.json : par écran, les textes du taux relevés
 * dans le DOM (légendes des cartes, note des sources, phrase et nom de l'anneau, chiffres de la frise), le nombre
 * d'occurrences de « ont reçu une proposition » hors de la phrase de la fiche, les erreurs de console sans filtre et le
 * débordement de côté.
 */
import { chromium } from "/home/matteo_linux/projets/.claude/verify-kit/node_modules/@playwright/test/index.mjs"
import { settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"
import { mkdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"

import { lireEtats, lireManifestes } from "./lots.mjs"

const [BASE, OUT, PHASE] = process.argv.slice(2)
if (!BASE || !OUT || !["avant", "apres"].includes(PHASE)) throw new Error("usage : <BASE> <sortie> <avant|apres>")
mkdirSync(OUT, { recursive: true })

const VISITEUR = { connecte: false, offre: "gratuit", reste: 5, retour_le: null, pause: null, mineur: false, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: null, prenom: null, classe: "terminale", voie: "generale", notifications: false, appareil_marque: null, relecture: true, relecture_montree: true }
const ETATS = await lireEtats()
const tailles = Object.fromEntries(Object.values(lireManifestes()).map((m) => [m.ecran, [m.w, m.h]]))
// [nom de la capture, écran de l'atelier, bloc Admission de la fiche capturé à part]
const ECRANS = [
  ["fiche-ordi", "Conv-5-fiche-ordi.dc.html", false],
  ["fiche-tel", "Conv-5-fiche-tel.dc.html", false],
  ["reponse-ordi", "Conv-2C-reponse-ordi.dc.html", false],
  ["reponse-tel", "Conv-2C-reponse-tel.dc.html", false],
  ["verifie-ordi", "Ver-1-ouvert-ordi.dc.html", false],
  ["verifie-tel", "Ver-1-ouvert-tel.dc.html", false],
]

const nav = await chromium.launch()
const resultats = {}
let echecs = 0
for (const [nom, ecran, admission] of ECRANS) {
  const etat = ETATS[ecran]
  const [w, h] = tailles[ecran] ?? []
  if (!etat || !w) throw new Error(`écran sans état ou sans taille : ${ecran}`)
  const tel = w < 768
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce", deviceScaleFactor: 2, hasTouch: tel, baseURL: BASE })
  const page = await ctx.newPage()
  const erreurs = []
  page.on("pageerror", (e) => erreurs.push(String(e)))
  page.on("console", (m) => m.type() === "error" && erreurs.push(m.text()))
  // La console ne nomme pas la ressource en échec : l'adresse et le statut, à côté.
  page.on("response", (r) => r.status() >= 400 && erreurs.push(`réponse ${r.status()} : ${new URL(r.url()).pathname}`))
  // Comptes (build CLAIRIERE_COMPTES=on, comme la prod) : un visiteur, doublé comme dans barre-calme.capture.mjs ; sans
  // base en local, /api/v1/moi rend 500 et la page ne se pose jamais (mesure du 01/12 : « DATABASE_URL absente »).
  await page.route("**/api/v1/**", (r) => {
    const u = new URL(r.request().url()).pathname
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(u === "/api/v1/moi" ? VISITEUR : { ok: true }) })
  })
  // Rafraîchissement des formations gardées (Mes possibilités) : sans base en local il rend 500. Réponse vide, neutre :
  // les ids « ni rendus ni inconnus restent tels quels » (src/lib/storage/possibilites.ts, rafraichir). Enregistrée
  // avant les doublures des états (la fiche de 2.4), qui l'emportent : Playwright essaie la dernière route d'abord.
  await page.route("**/api/v2/fiches**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ fiches: [], inconnus: [] }) }))
  try {
    if (etat.jour) await page.clock.setFixedTime(new Date(etat.jour))
    const stockage = etat.stockage ? await etat.stockage(page) : {}
    await page.addInitScript((s) => {
      for (const [k, v] of Object.entries(s)) localStorage.setItem(k, JSON.stringify(v))
    }, stockage)
    await page.goto(etat.route)
    await page.waitForSelector('html[data-coquille="prete"]')
    await page.waitForLoadState("networkidle")
    if (etat.geste) await etat.geste(page)
    await settle(page)
    await page.screenshot({ path: join(OUT, `${PHASE}-${nom}.png`) })
    if (admission) {
      const bloc = page.locator(".f-section", { has: page.locator(".f-acces") }).locator("visible=true").first()
      await bloc.scrollIntoViewIfNeeded()
      await settle(page)
      await bloc.screenshot({ path: join(OUT, `${PHASE}-${nom}-admission-bloc.png`) })
    }
    resultats[nom] = await page.evaluate(() => {
      const vis = (sel) => [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length)
      return {
        surtitre: vis(".sur").map((e) => e.textContent),
        badge: vis(".verifie").map((e) => e.textContent.trim()),
        sections: vis(".verif-titre").map((e) => e.textContent),
        fiche_visible: (document.body.innerText.match(/[^\n]*\bfiches?\b[^\n]*/gi) ?? []).map((l) => l.trim()).slice(0, 12),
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
writeFileSync(join(OUT, `resultats-${PHASE}.json`), JSON.stringify(resultats, null, 2) + "\n")
console.log(JSON.stringify(resultats, null, 2))
if (echecs) process.exit(1)
