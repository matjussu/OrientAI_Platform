/**
 * Fiche d'école, variante B (ordre 2026-11-21-1625) : régression visuelle (verify-kit, étape 3), sur les sorties réelles
 * de la route (fiches_ecole_b.json). Téléphone 390 x 844 : le haut de la feuille (titre et bandeau) du bachelor de l'ESSEC,
 * d'EGC (repli du titre, sans devenir) et de la fiche `univ:` de l'ESSEC (places au concours, sans Parcoursup) ; puis le
 * bas de la feuille du bachelor (sections). 0 erreur console, contrôlé après chaque test.
 *
 *   VK_TEST_DIR=$PWD/verify VK_BASE_URL=http://localhost:4410 \
 *   ~/projets/.claude/verify-kit/node_modules/.bin/playwright test --config ~/projets/.claude/verify-kit/visual.config.mjs fiche-ecole-b
 */
import { readFileSync } from "node:fs"

import { test as base, expect } from "/home/matteo_linux/projets/.claude/verify-kit/test.mjs"
import { settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

import { fluxOuvert } from "./etats-lot1.mjs"

const lire = (n) => JSON.parse(readFileSync(new URL(`../../src/lib/api/__fixtures__/${n}`, import.meta.url), "utf8"))
const REPONSE = lire("fiches_ecole_b.json")
const TRAME = lire("trame_ecole_b.json")
delete REPONSE._origine
delete TRAME._origine
const TRAMES = [
  { type: "sources", sources: [] },
  { type: "formations", ...TRAME },
  { type: "token", content: "Voici des écoles et une licence pour comparer.\n\nSources :\n" },
  { type: "done", latency_ms: 1200, conversation_id: "6a1f2c3d-4e5b-4c7d-8e9f-0a1b2c3d4e5f", version: "v2w", secours: "aucun",
    court_circuit: false, aide: null, tour_id: "tour-ecole-b" },
]
const finies = (page) =>
  page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => null))))

const test = base.extend({
  page: async ({ page }, utiliser) => {
    const erreurs = []
    page.on("pageerror", (e) => erreurs.push(`exception : ${e.message}`))
    page.on("console", (m) => m.type() === "error" && erreurs.push(`console : ${m.text()}`))
    await utiliser(page)
    expect(erreurs, "0 erreur console").toEqual([])
  },
})
test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true })

async function ouvrir(page, id) {
  await fluxOuvert(page, TRAMES)
  await page.route("**/api/v1/titre", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ titre: "Écoles de commerce" }) }))
  await page.route("**/api/v2/fiches**", (r) => {
    const ids = new URL(r.request().url()).searchParams.get("ids").split(",")
    const fiches = REPONSE.fiches.filter((f) => ids.includes(f.id))
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ fiches, inconnus: ids.filter((i) => !fiches.some((f) => f.id === i)) }) })
  })
  await page.goto("/")
  await page.waitForSelector('html[data-coquille="prete"]')
  await page.locator(".cq-tel").getByLabel("Votre question").fill("Quelles écoles de commerce après le bac ?")
  await page.locator(".cq-tel").getByRole("button", { name: "Envoyer" }).click()
  await page.waitForURL(/\/conversation\//)
  await page.locator(`.cq-tel a[href="#fiche-${id}"]`).click()
  const fiche = page.locator(".cq-tel .fiche")
  await fiche.locator(".fiche-pied").waitFor()
  await finies(page)
  await page.evaluate(() => document.activeElement?.blur())
  return fiche
}

for (const [id, nom] of [["psup:26156", "bachelor-essec"], ["psup:12043", "egc-sans-devenir"], ["univ:e503246ef39", "essec-pge-univ"]]) {
  test(`haut de la fiche d'école au téléphone : ${nom}`, async ({ page }) => {
    const fiche = await ouvrir(page, id)
    await settle(page)
    await finies(page)
    await expect(fiche).toHaveScreenshot(`fiche-ecole-b-390-${nom}-haut.png`)
  })
}

test("sections de la fiche d'école au téléphone : bachelor-essec", async ({ page }) => {
  const fiche = await ouvrir(page, "psup:26156")
  await fiche.locator('[data-section="ecole-valeur"]').evaluate((el) => el.scrollIntoView({ block: "start" }))
  await settle(page)
  await finies(page)
  await expect(fiche).toHaveScreenshot("fiche-ecole-b-390-bachelor-essec-sections.png")
})
