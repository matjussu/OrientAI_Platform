/**
 * Démo des survols d'icônes : régression visuelle (verify-kit, étape 3). La page au repos, puis l'état d'arrivée des
 * neuf variantes qui restent en place pendant le survol (transitions). Les variantes jouées une fois (keyframes)
 * reviennent au repos : elles sont couvertes par le harnais icones-survol.verif.mjs et par la vidéo.
 *
 * Lancer depuis la racine du projet, après `next build` :
 *   VK_TEST_DIR=$PWD/verify VK_BASE_URL=http://localhost:4473 \
 *   VK_SERVER='./node_modules/.bin/next start -p 4473' \
 *   ~/projets/.claude/verify-kit/node_modules/.bin/playwright test \
 *     --config ~/projets/.claude/verify-kit/visual.config.mjs icones-survol
 */
import { test, expect } from "/home/matteo_linux/projets/.claude/verify-kit/test.mjs"
import { settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const RESTENT = ["envoyer-a", "envoyer-c", "micro-b", "poss-a", "poss-c", "ech-a", "ech-b", "loupe-b", "loupe-c"]

test.use({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 })

test("icones-survol repos", async ({ page }) => {
  await page.goto("/demo/icones-survol")
  await settle(page)
  await expect(page).toHaveScreenshot("icones-survol-repos.png", { fullPage: true })
})

for (const cle of RESTENT) {
  test(`icones-survol survol ${cle}`, async ({ page }) => {
    await page.goto("/demo/icones-survol")
    await settle(page)
    const carte = page.locator(`[data-variante="${cle}"]`)
    await carte.locator(".di-scene").locator("button, a").first().hover()
    await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))))
    await expect(carte.locator(".di-scene")).toHaveScreenshot(`icones-survol-${cle}.png`)
  })
}
