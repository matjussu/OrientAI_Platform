/**
 * Finition de la page Échéances (ordre 2026-11-11-1300) : régression visuelle (verify-kit, étape 3) du haut de la page,
 * à l'ordinateur (1536 x 695 : bloc Prochaine étape, calendrier, premières cartes) et au téléphone (390 x 844), au
 * 5 mars 2027, sans et avec deux étapes cochées. Les mesures (alignements, calendrier, sondes d'interaction) sont dans
 * echeances-finition.capture.mjs ; ici, seul le dessin est gardé.
 *
 * Lancer depuis la racine du projet, après `CLAIRIERE_COMPTES=on next build` :
 *   VK_TEST_DIR=$PWD/verify VK_BASE_URL=http://localhost:4480 VK_SERVER='./node_modules/.bin/next start -p 4480' \
 *   ~/projets/.claude/verify-kit/node_modules/.bin/playwright test \
 *     --config ~/projets/.claude/verify-kit/visual.config.mjs echeances-finition
 * Mouvement réduit posé par emulateMedia (le `reducedMotion` de la config du kit est sans effet, README du kit).
 * Tolérance : 50 pixels (voir TOLERANCE). Levier de falsification SABOTAGE=grille : la date de la deuxième carte
 * décalée de 3 px ; chaque capture de l'ordinateur doit rougir.
 */
import { test, expect } from "/home/matteo_linux/projets/.claude/verify-kit/test.mjs"
import { settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const MOI = { connecte: true, offre: "gratuit", reste: 5, retour_le: null, pause: null, mineur: false, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: "camille.martin@exemple.fr", prenom: "camille", classe: "Terminale", voie: "generale", notifications: false, appareil_marque: null, relecture: true, relecture_montree: true }
const PROFIL = JSON.stringify({ version: 1, profile: { firstName: "Camille", audience: "lyceen" } })
const COCHEES = JSON.stringify({ version: 1, completions: { "parcoursup-voeux-2027": { completedAt: "2027-02-10T18:20:00.000Z" }, "dse-2027": { completedAt: "2027-03-02T17:05:00.000Z" } } })
/**
 * Tolérance : 50 pixels, en nombre et non en part de l'image. Mesuré le 11/11 (VK_MESURE=1 : 0 pixel admis) : deux passes
 * propres diffèrent de 0 pixel ; le levier SABOTAGE=grille (une date décalée de 3 px) change 359 et 523 pixels, soit
 * moins de 0,1 % de l'image : à 0,2 % (la tolérance de la frise), il restait VERT.
 */
const TOLERANCE = process.env.VK_MESURE ? { maxDiffPixels: 0 } : { maxDiffPixels: 50 }

async function ouvrir(page, viewport, cochees) {
  await page.setViewportSize(viewport)
  await page.clock.setFixedTime(new Date("2027-03-05T10:00:00+01:00"))
  await page.route("**/api/v1/**", (r) => {
    const u = new URL(r.request().url()).pathname
    const corps = u === "/api/v1/moi" ? MOI : u === "/api/v1/paiement/etat" ? { etat: "" } : { ok: true }
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(corps) })
  })
  await page.addInitScript(
    ([p, c]) => {
      localStorage.setItem("orientai_profile_v1", p)
      if (c) localStorage.setItem("orientai_calendar_completions_v1", c)
    },
    [PROFIL, cochees],
  )
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/echeances")
  await page.waitForSelector('html[data-coquille="prete"]')
}

for (const [cas, cochees] of [["terminale", null], ["terminale-cochee", COCHEES]]) {
  test(`echeances-finition ordi 1536 ${cas}`, async ({ page }) => {
    await ouvrir(page, { width: 1536, height: 695 }, cochees)
    const main = page.locator(".cq-ordi main")
    await page.locator(".cq-ordi .ech-item").first().waitFor()
    if (process.env.SABOTAGE === "grille") await page.evaluate(() => (document.querySelectorAll(".cq-ordi .ech-quand")[1].style.transform = "translateX(3px)"))
    await settle(page)
    await expect(main).toHaveScreenshot(`echeances-finition-ordi-1536-${cas}.png`, TOLERANCE)
  })
  test(`echeances-finition tel ${cas}`, async ({ page }) => {
    await ouvrir(page, { width: 390, height: 844 }, cochees)
    const main = page.locator(".cq-tel main")
    await page.locator(".cq-tel .ech-item").first().waitFor()
    await settle(page)
    await expect(main).toHaveScreenshot(`echeances-finition-tel-${cas}.png`, TOLERANCE)
  })
}
