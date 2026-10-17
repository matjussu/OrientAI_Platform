/**
 * Fiche et petits retours (ordre 2026-10-17-1615) : régression visuelle (verify-kit, étape 3) de l'état d'arrivée de
 * la fiche d'ordinateur ouverte depuis Mes possibilités (état sans maquette dans l'atelier, accord Jarvis du 16/10 ;
 * l'écran 2.4 de la conversation est couvert par conformite.spec.mjs), gardée puis non gardée (marque-page rempli
 * ou vide). Le mouvement lui-même est jugé par fiche-mouvement.verif.mjs.
 *
 * Lancer depuis la racine du projet, après `next build` :
 *   VK_TEST_DIR=$PWD/verify VK_BASE_URL=http://localhost:4431 \
 *   ~/projets/.claude/verify-kit/node_modules/.bin/playwright test \
 *     --config ~/projets/.claude/verify-kit/visual.config.mjs fiche-micro-retours
 */
import { readFileSync } from "node:fs"

import { test, expect } from "/home/matteo_linux/projets/.claude/verify-kit/test.mjs"
import { settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const C5 = JSON.parse(readFileSync(new URL("../../docs/refonte-clairiere/contrats/vecteurs/C5-fiche.json", import.meta.url), "utf8"))
const f = { ...C5.vecteurs.find((x) => x.id === "C5-V1").fiche, id: "psup:c5-v1" }
const t = "2027-02-10T10:00:00.000Z"
const ITEMS = JSON.stringify({ version: 1, items: [{ id: f.id, ajoute_le: t, maj_le: t, instantane: { nom: f.nom, etablissement: f.etablissement, commune: f.commune, espace: f.espace, type: f.type, type_libelle: f.type_libelle, domaine: f.domaine } }] })

test.use({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 })

const finAnimations = (page) => page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))))

for (const etat of ["gardee", "retiree"]) {
  test(`fiche ordinateur ${etat}`, async ({ page }) => {
    await page.addInitScript((it) => localStorage.setItem("orientai_possibilites_v1", it), ITEMS)
    await page.route("**/api/v2/fiches**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ fiches: [f], inconnus: [] }) }))
    await page.clock.setFixedTime(new Date(t))
    await page.goto("/mes-possibilites")
    await page.waitForSelector('html[data-coquille="prete"]')
    await settle(page)
    await page.locator(".cq-ordi .frise-p button.barre").first().click()
    await page.locator(".cq-ordi .fiche-col .f-acces").waitFor()
    await finAnimations(page)
    if (etat === "retiree") {
      await page.locator(".cq-ordi .fiche-col .btn-f.plein").click()
      await finAnimations(page)
    }
    await page.mouse.move(0, 0)
    await page.evaluate(() => document.activeElement?.blur())
    await finAnimations(page)
    await expect(page).toHaveScreenshot(`fiche-micro-retours-${etat}.png`)
  })
}
