/**
 * Mobile-native, défauts 1 et 2 (ordre 2026-11-11-1856) : régression visuelle (verify-kit, étape 3). Les mesures (police
 * calculée de chaque champ, voile, retour d'appui) sont dans mobile-native.verif.mjs ; ici, le dessin.
 *   - Ordinateur, témoin au pixel que rien n'y change : Mon compte à 1280 x 800, au repos et adresse en cours de
 *     changement (des champs .co-f à l'écran). Baselines prises sur main (d6b0aca), tolérance 0 pixel.
 *   - Téléphone (390 x 844) : Mon compte adresse en cours de changement, et la déclaration de rétractation, champs à 16 px.
 *
 * Lancer depuis la racine du projet, après `CLAIRIERE_COMPTES=on next build` :
 *   VK_TEST_DIR=$PWD/verify VK_BASE_URL=http://localhost:4490 VK_SERVER='./node_modules/.bin/next start -p 4490' \
 *   ~/projets/.claude/verify-kit/node_modules/.bin/playwright test \
 *     --config ~/projets/.claude/verify-kit/visual.config.mjs mobile-native
 * Mouvement réduit posé par emulateMedia (le `reducedMotion` de la config du kit est sans effet, README du kit).
 * Levier de falsification SABOTAGE=decale : le premier champ de la feuille ouverte, sinon de la page, décalé d'un pixel ;
 * chaque capture doit rougir (le premier champ trouvé était un champ caché de la feuille de rétractation : capture restée
 * verte, mesuré le 11/11 ; d'où le premier champ VISIBLE).
 */
import { test, expect } from "/home/matteo_linux/projets/.claude/verify-kit/test.mjs"
import { settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const moiDe = (o = {}) => ({ connecte: true, offre: "gratuit", reste: 5, retour_le: null, pause: null, mineur: false, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: "camille.martin@exemple.fr", prenom: "Camille", classe: "terminale", voie: "generale", notifications: false, appareil_marque: null, relecture: !o?.mineur, relecture_montree: !o?.mineur, ...o })
const CONTRAT = { reference: "CL-TEST-1", offre: "mois", libelle: "Clairière Premium", achete_le: "2026-11-05", jusqu_au: "2026-11-19", demarrage_immediat: true, fin_mois_paye: "2026-12-05" }
const RETRACTATION = { possible: true, contrat: CONTRAT, prenom: "Camille", email: "camille.martin@exemple.fr" }
const TOLERANCE = { maxDiffPixels: 0 }

async function ouvrir(page, viewport, moi, retractation) {
  await page.setViewportSize(viewport)
  await page.clock.setFixedTime(new Date("2026-11-11T10:00:00+01:00"))
  await page.route("**/api/v1/**", (r) => {
    const u = new URL(r.request().url()).pathname
    const corps = u === "/api/v1/moi" ? moi : u === "/api/v1/retractation" ? retractation ?? { possible: false } : u === "/api/v1/paiement/etat" ? { etat: "" } : { ok: true }
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(corps) })
  })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/compte")
  await page.waitForSelector('html[data-coquille="prete"]')
}

const cote = (w) => (w < 768 ? ".cq-tel" : ".cq-ordi")
const changerAdresse = async (page, w) => {
  await page.locator(cote(w)).getByRole("button", { name: "Changer" }).first().click()
  await page.locator(`${cote(w)} input[aria-label="Nouvelle adresse e-mail"]`).waitFor()
}
const decaler = (page) => process.env.SABOTAGE === "decale" && page.evaluate(() => { const vis = (sel) => [...document.querySelectorAll(sel)].find((e) => e.checkVisibility() && !e.closest("[inert]")); const c = vis(".co-feuille input") ?? vis("input, textarea, select"); if (c) c.style.transform = "translateX(1px)" })

for (const [nom, w, h, geste, moi, retractation] of [
  ["ordi-1280-compte", 1280, 800, null, moiDe()],
  ["ordi-1280-compte-adresse", 1280, 800, changerAdresse, moiDe()],
  ["tel-compte-adresse", 390, 844, changerAdresse, moiDe()],
  ["tel-compte-retractation", 390, 844, async (page) => {
    await page.locator(".cq-tel").getByRole("button", { name: "Annuler mon abonnement" }).first().click()
    await page.getByRole("button", { name: "Arrêter tout de suite et être remboursé" }).first().click()
    await page.locator(".cq-tel .co-feuille input").first().waitFor()
  }, moiDe({ offre: "mois" }), RETRACTATION],
]) {
  test(`mobile-native ${nom}`, async ({ page }) => {
    await ouvrir(page, { width: w, height: h }, moi, retractation)
    if (geste) await geste(page, w)
    await decaler(page)
    await settle(page)
    await expect(page).toHaveScreenshot(`mobile-native-${nom}.png`, TOLERANCE)
  })
}
