/**
 * Panneaux (Réglages et Mon compte, ordre 2026-11-11-1245) : régression visuelle (verify-kit, étape 3). Les sept états de
 * l'ordre à 1536x695 (ordinateur de Matteo) et 390x844 (téléphone), et deux à 1920x840. Les mesures (surfaces, contrastes,
 * focus, cibles, disposition) sont dans panneaux.verif.mjs ; ici, le dessin.
 *
 * Lancer depuis la racine du projet, après `CLAIRIERE_COMPTES=on next build` (Réglages et Mon compte suivent les droits) :
 *   VK_TEST_DIR=$PWD/verify VK_BASE_URL=http://localhost:4470 \
 *   VK_SERVER='./node_modules/.bin/next start -p 4470' \
 *   ~/projets/.claude/verify-kit/node_modules/.bin/playwright test \
 *     --config ~/projets/.claude/verify-kit/visual.config.mjs panneaux
 * Levier de falsification : SABOTAGE=role repeint Paiement, Code et Lecture en blanc ; les captures où ces groupes se
 * voient doivent rougir.
 */
import { test, expect } from "/home/matteo_linux/projets/.claude/verify-kit/test.mjs"
import { settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

import { doubler, ETATS } from "./panneaux.etats.mjs"

// Seuil par pixel de pixelmatch, plus fin que celui du kit (0,05) : les teintes de Panneaux sont trop proches du blanc pour
// lui. Calculé le 11/11 (distance YIQ de pixelmatch contre le blanc #FFFEFA) : soleil doux 0,0456, vert doux 0,044, gris
// doux 0,0553, rouge pâle 0,055. Au seuil du kit, SABOTAGE=role (Paiement, Code et Lecture repeints en blanc) est resté
// vert sur les 16 captures ; 0,02 voit chacune avec une marge de deux.
const SEUIL = 0.02
const SEPT = ETATS.filter(([nom]) => !nom.endsWith("-bas"))
const PLAN = [
  [1536, 695, SEPT],
  [390, 844, SEPT],
  [1920, 840, SEPT.filter(([nom]) => nom === "reglages-connecte" || nom === "compte-premium")],
]

for (const [largeur, hauteur, etats] of PLAN) {
  for (const [nom, chemin, moi, , etatPaiement] of etats) {
    test(`panneaux ${largeur} ${nom}`, async ({ page }) => {
      await page.setViewportSize({ width: largeur, height: hauteur })
      await page.clock.setFixedTime(new Date("2026-11-11T10:00:00+01:00"))
      await doubler(page, moi, etatPaiement)
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.goto(chemin)
      await page.waitForSelector('html[data-coquille="prete"]')
      if (process.env.SABOTAGE === "role") await page.addStyleTag({ content: '.regl-bloc:is([aria-labelledby="g-paie"], [aria-labelledby="g-code"], [aria-labelledby^="g-lecture"]) .regl-carte { background: #FFFEFA !important }' })
      await settle(page)
      await expect(page).toHaveScreenshot(`panneaux-${largeur}-${nom}.png`, { threshold: SEUIL })
    })
  }
}
