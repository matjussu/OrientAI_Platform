/**
 * La case « Aider à améliorer Claire » (ordre 2026-11-12-1325, lot 0) : régression visuelle du bloc « Vos données » de Mon compte, à
 * l'ordinateur et au téléphone, dans les trois états que le serveur peut rendre : majeur (cochée d'avance), 15-17 ans case fermée
 * (`CLAIRIERE_RELECTURE` absente : « Vos questions ne sont jamais relues »), 15-17 ans case ouverte (vide). La doublure de /api/v1/**
 * rend le compte ; la logique est mesurée par relecture-case.test.ts et relecture-ecran.test.tsx, ici le dessin.
 *
 * Lancer depuis la racine du projet, après `CLAIRIERE_COMPTES=on next build` :
 *   VK_TEST_DIR=$PWD/verify VK_BASE_URL=http://localhost:4471 \
 *   VK_SERVER='./node_modules/.bin/next start -p 4471' \
 *   ~/projets/.claude/verify-kit/node_modules/.bin/playwright test \
 *     --config ~/projets/.claude/verify-kit/visual.config.mjs relecture-case
 */
import { test, expect } from "/home/matteo_linux/projets/.claude/verify-kit/test.mjs"
import { settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

import { doubler, moiDe } from "./panneaux.etats.mjs"

const SEUIL = 0.02 // celui de panneaux.spec.mjs, calculé le 11/11 pour les teintes proches du blanc
const ETATS = [
  ["majeur", moiDe({})],
  ["mineur-fermee", moiDe({ mineur: true })],
  ["mineur-ouverte", moiDe({ mineur: true, relecture: false, relecture_montree: true })],
]

for (const [largeur, hauteur] of [[1536, 695], [390, 844]]) {
  for (const [nom, moi] of ETATS) {
    test(`relecture ${largeur} ${nom}`, async ({ page }) => {
      const erreurs = []
      page.on("pageerror", (e) => erreurs.push(String(e)))
      page.on("console", (m) => m.type() === "error" && erreurs.push(m.text()))
      await page.setViewportSize({ width: largeur, height: hauteur })
      await page.clock.setFixedTime(new Date("2026-11-12T10:00:00+01:00"))
      await doubler(page, moi)
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.goto("/compte")
      await page.waitForSelector('html[data-coquille="prete"]')
      const bloc = page.locator('section[aria-labelledby="g-don"]:visible')
      await bloc.scrollIntoViewIfNeeded()
      await settle(page)
      const interrupteur = bloc.getByRole("switch", { name: "Aider à améliorer Claire" })
      if (nom === "mineur-fermee") {
        await expect(interrupteur).toHaveCount(0)
        await expect(bloc).toContainText("Vos questions ne sont jamais relues")
      } else {
        await expect(interrupteur).toHaveAttribute("aria-checked", nom === "majeur" ? "true" : "false")
        await expect(bloc.getByRole("link", { name: "En savoir plus" })).toHaveAttribute("href", "/confidentialite#section-4")
      }
      await expect(bloc).not.toContainText("anonymis")
      await expect(bloc).toHaveScreenshot(`relecture-${largeur}-${nom}.png`, { threshold: SEUIL })
      expect(erreurs).toEqual([])
    })
  }
}
