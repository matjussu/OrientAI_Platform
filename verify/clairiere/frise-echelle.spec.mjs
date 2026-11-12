/**
 * Frise Échelle (ordre 2026-11-10-2210) : régression visuelle (verify-kit, étape 3) du bloc « Vos dates » de l'accueil
 * de l'ordinateur, dans les quatre cas de l'ordre, à 1536 et 1024 px de large, et de la carte de date du téléphone. Les
 * mesures (chevauchements, air, bords) sont dans frise-echelle.capture.mjs ; ici, seul le dessin est gardé.
 *
 * Lancer depuis la racine du projet, après `CLAIRIERE_COMPTES=on next build` (la frise n'existe que pour un compte) :
 *   VK_TEST_DIR=$PWD/verify VK_BASE_URL=http://localhost:4491 \
 *   VK_SERVER='./node_modules/.bin/next start -p 4491' \
 *   ~/projets/.claude/verify-kit/node_modules/.bin/playwright test \
 *     --config ~/projets/.claude/verify-kit/visual.config.mjs frise-echelle
 * Levier de falsification : SABOTAGE=egal remet les dates à espacement égal (le défaut de main que Matteo reprochait) ;
 * chaque capture de l'ordinateur doit rougir. Tolérance resserrée à 0,2 % (TOLERANCE) : mesuré le 10/11, à la tolérance du
 * kit (1 %), la date seule déplacée du 69 % au bord gauche restait VERTE à 1536 px (peu d'encre dans un grand bloc), et
 * rougissait à 1024 ; à 0,2 %, 8 captures sur 8 rougissent et deux passes propres restent vertes. SABOTAGE=soleil
 * rapetisse les soleils de 2 px : VERT même à 0,2 % (mesuré le 10/11). Ces baselines gardent la mise en page, pas un
 * détail de 2 px.
 */
import { test, expect } from "/home/matteo_linux/projets/.claude/verify-kit/test.mjs"
import { settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const MOI = { connecte: true, offre: "gratuit", reste: 5, retour_le: null, pause: null, mineur: false, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: "camille.martin@exemple.fr", prenom: "camille", classe: "terminale", voie: "generale", notifications: false, appareil_marque: null, relecture: true, relecture_montree: true }
const PROFIL = JSON.stringify({ version: 1, profile: { firstName: "Camille", audience: "lyceen" } })

/** Part de pixels différents admise : 0,2 %, plus serré que le kit (1 %), voir l'en-tête. */
const TOLERANCE = { maxDiffPixelRatio: 0.002 }

const CAS = [
  ["4-dates", "2026-11-10T10:00:00+01:00"],
  ["2-dates", "2027-03-20T10:00:00+01:00"],
  ["1-date", "2027-04-15T10:00:00+02:00"],
  ["proche", "2027-01-15T10:00:00+01:00"],
]

async function ouvrir(page, horloge, viewport) {
  await page.setViewportSize(viewport)
  await page.clock.setFixedTime(new Date(horloge))
  await page.route("**/api/v1/**", (r) => {
    const u = new URL(r.request().url()).pathname
    const corps = u === "/api/v1/moi" ? MOI : u === "/api/v1/paiement/etat" ? { etat: "" } : { ok: true }
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(corps) })
  })
  await page.addInitScript((p) => localStorage.setItem("orientai_profile_v1", p), PROFIL)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/")
  await page.waitForSelector('html[data-coquille="prete"]')
  if (process.env.SABOTAGE === "soleil") await page.addStyleTag({ content: ".ech .ech-soleil { --s: 16px !important } .cq-tel .acc-date-pt { width: 16px !important }" })
}

for (const [cas, horloge] of CAS) {
  for (const largeur of [1536, 1024]) {
    test(`frise-echelle ordi ${largeur} ${cas}`, async ({ page }) => {
      await ouvrir(page, horloge, { width: largeur, height: largeur === 1536 ? 695 : 768 })
      const bloc = page.locator(".cq-ordi .frise.ech")
      await bloc.waitFor()
      if (process.env.SABOTAGE === "egal") {
        await page.evaluate(() => {
          const d = [...document.querySelectorAll(".cq-ordi .ech-date")]
          d.forEach((li, i) => li.style.setProperty("--x", String(i / d.length)))
        })
      }
      await settle(page)
      await expect(bloc).toHaveScreenshot(`frise-echelle-ordi-${largeur}-${cas}.png`, TOLERANCE)
    })
  }
}

for (const [cas, horloge] of [CAS[0], CAS[3]]) {
  test(`frise-echelle tel ${cas}`, async ({ page }) => {
    await ouvrir(page, horloge, { width: 390, height: 844 })
    const carte = page.locator(".cq-tel .acc-date")
    await carte.waitFor()
    await settle(page)
    await expect(carte).toHaveScreenshot(`frise-echelle-tel-${cas}.png`, TOLERANCE)
  })
}
