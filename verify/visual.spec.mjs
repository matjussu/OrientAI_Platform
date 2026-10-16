/**
 * Regression visuelle quick wins confiance H0 (baselines commitees).
 * Les reponses backend sont mockees (hermetique, cf quickwins-h0.verif.mjs).
 * Lot 1b de la refonte Clairière : les tests qui pilotaient l'ancienne conversation sur « / » (encart crise,
 * avertissement de fidélité, formes du lot B) sont retirés avec elle ; la conversation est couverte par
 * verify/clairiere (conformité au seuil 0 contre l'atelier).
 *
 * Lancer depuis la racine du projet (apres build) :
 *   VK_TEST_DIR=$PWD/verify VK_BASE_URL=http://localhost:4321 \
 *   VK_SERVER='./node_modules/.bin/next start -p 4321' \
 *   ~/projets/.claude/verify-kit/node_modules/.bin/playwright test \
 *     --config ~/projets/.claude/verify-kit/visual.config.mjs
 */

import { test, expect } from "/home/matteo_linux/projets/.claude/verify-kit/test.mjs"
import { settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

async function seedProfile(page) {
  await page.addInitScript(() => {
    localStorage.setItem(
      "orientai_profile_v1",
      JSON.stringify({ version: 1, profile: { firstName: "Camille", audience: "lyceen" } }),
    )
  })
}

test.use({ viewport: { width: 375, height: 812 } })

test("consentement resume conseiller", async ({ page }) => {
  await seedProfile(page)
  await page.addInitScript(() => {
    localStorage.setItem(
      "orientai_history_v2",
      JSON.stringify({
        version: 2,
        conversations: [
          {
            id: "conv-verif-1",
            title: "Prépa ou BUT info ?",
            messages: [
              {
                id: "m1",
                role: "user",
                content: "Je suis en terminale, j'hésite entre prépa et BUT info",
                createdAt: "2026-07-10T10:00:00.000Z",
              },
              {
                id: "m2",
                role: "assistant",
                content: "Les deux voies ont des profils différents...",
                createdAt: "2026-07-10T10:00:30.000Z",
              },
            ],
            createdAt: "2026-07-10T10:00:00.000Z",
            updatedAt: "2026-07-10T10:05:00.000Z",
          },
        ],
      }),
    )
  })
  await page.goto("/rendez-vous")
  await settle(page)
  const btn = page.getByRole("button", { name: /j'accepte, générer le résumé/i })
  await btn.waitFor({ state: "visible", timeout: 15000 })
  await settle(page)
  await expect(
    btn.locator("xpath=ancestor::div[contains(@class,'rounded-[12px]')][1]"),
  ).toHaveScreenshot("consentement-resume.png")
})
