/**
 * Fiche d'école, variante B : témoin de prod du site, sur clairiere.eu (ordre 2026-11-21-1625 ; procédure du moteur,
 * docs/catalogue/v3b/fiche_ecole_b/PROCEDURE-prod.md, sections 2 et 3).
 *
 * Deux étapes, choisies par ETAPE :
 * - ETAPE=site-seul : le site est en ligne, le moteur est l'ancien. Sur psup:26156, pas de bandeau, la section en phrases
 *   (`selon-ecole`) présente ;
 * - ETAPE=moteur : le moteur envoie `ecole`. Sur psup:26156, les tuiles du bandeau égalent l'oracle du contrat
 *   (fiche_ecole_b_vecteurs.json) ; psup:25821 sans bandeau.
 * Chaque étape rougit dans l'état de l'autre : c'est le critère discriminant (le bandeau entier, pas un mot).
 * Aucun tour payant : seuls le flux de conversation et le titre sont simulés dans la page ; les fiches viennent de la vraie
 * route /api/v2/fiches, et le script vérifie qu'elles en viennent. 0 erreur de page ni de console.
 *
 *   ETAPE=site-seul|moteur [BASE=https://clairiere.eu] [CAPTURES=dossier] node verify/fiche-ecole-b-prod.verif.mjs
 */
import { mkdirSync, readFileSync } from "node:fs"

import { launchPage, makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

import { fluxOuvert } from "./clairiere/etats-lot1.mjs"

const ETAPE = process.env.ETAPE
if (!["site-seul", "moteur"].includes(ETAPE)) throw new Error("ETAPE=site-seul ou ETAPE=moteur")
const BASE = process.env.BASE || "https://clairiere.eu"
const CAPTURES = process.env.CAPTURES || null
if (CAPTURES) mkdirSync(CAPTURES, { recursive: true })
const { check, done } = makeCheck()
const lire = (n) => JSON.parse(readFileSync(new URL(`../src/lib/api/__fixtures__/${n}`, import.meta.url), "utf8"))
const TRAME = lire("trame_ecole_b.json")
delete TRAME._origine
const ORACLE = Object.fromEntries(lire("fiche_ecole_b_vecteurs.json").vecteurs.map((v) => [v.id, v.affichage]))
const TRAMES = [
  { type: "sources", sources: [] },
  { type: "formations", ...TRAME },
  { type: "token", content: "Voici des écoles et une licence pour comparer.\n\nSources :\n" },
  { type: "done", latency_ms: 1200, conversation_id: "6a1f2c3d-4e5b-4c7d-8e9f-0a1b2c3d4e5f", version: "v2w", secours: "aucun",
    court_circuit: false, aide: null, tour_id: "tour-ecole-b-prod" },
]
const finies = (page) =>
  page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => null))))

const s = await launchPage({ device: { width: 390, height: 844 }, hasTouch: true, navigateur: "chromium" })
const p = s.page
p.setDefaultTimeout(30000)
const erreurs = []
p.on("console", (m) => m.type() === "error" && erreurs.push(m.text()))
p.on("pageerror", (e) => erreurs.push(`page : ${e}`))
const recues = new Map()
p.on("response", async (r) => {
  if (!r.url().includes("/api/v2/fiches")) return
  try {
    for (const f of (await r.json()).fiches ?? []) recues.set(f.id, f)
  } catch {
    /* corps illisible : le contrôle « reçue de la route » le dira */
  }
})
await fluxOuvert(p, TRAMES)
await p.route("**/api/v1/titre", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ titre: "Écoles de commerce" }) }))
await p.goto(BASE + "/")
await p.waitForSelector('html[data-coquille="prete"]')
await p.locator(".cq-tel").getByLabel("Votre question").fill("Quelles écoles de commerce après le bac ?")
await p.locator(".cq-tel").getByRole("button", { name: "Envoyer" }).click()
await p.waitForURL(/\/conversation\//)
const fiche = p.locator(".cq-tel .fiche")

for (const id of ["psup:26156", "psup:25821"]) {
  if (await fiche.count()) {
    await p.keyboard.press("Escape")
    await fiche.waitFor({ state: "detached" }).catch(() => {})
  }
  await p.locator(`.cq-tel a[href="#fiche-${id}"]`).click()
  await fiche.locator(".fiche-pied").waitFor()
  await finies(p)
  check(recues.has(id), `${id} : fiche reçue de la route de prod /api/v2/fiches`)
  const bandeau = fiche.locator('[data-section="ecole-bandeau"]')
  if (id === "psup:25821") {
    check((await bandeau.count()) === 0, `${id} : pas de bandeau (fiche publique)`)
  } else if (ETAPE === "site-seul") {
    check((await bandeau.count()) === 0, `${id} : pas de bandeau (moteur d'avant, pas de bloc ecole)`)
    check((await fiche.locator('[data-section="selon-ecole"]').count()) === 1, `${id} : section en phrases présente`)
  } else {
    const tuiles = await bandeau.locator(".fait").evaluateAll((ts) => ts.map((t) => ({ valeur: t.querySelector("strong").textContent, libelle: t.querySelector("span").textContent })))
    check(JSON.stringify(tuiles) === JSON.stringify(ORACLE[id].bandeau), `${id} : bandeau égal à l'oracle (${tuiles.map((t) => t.valeur).join(" | ")})`)
    check((await fiche.locator("h3").innerText()).trim() === ORACLE[id].titre, `${id} : titre « ${ORACLE[id].titre} »`)
  }
  if (CAPTURES) await p.screenshot({ path: `${CAPTURES}/prod-${ETAPE}-${id.replace(":", "-")}.png` })
}
check(erreurs.length === 0, `0 erreur de page ni de console (${erreurs.slice(0, 2).join(" | ")})`)
await s.close()
done()
