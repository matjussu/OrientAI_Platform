/**
 * Survol des icônes (choix de Matteo 13011) : régression visuelle (verify-kit, étape 3). État d'arrivée des survols qui
 * restent en place (Envoyer C sur l'accueil et dans la conversation, Micro B, Mes possibilités A, Échéances B,
 * Loupe B). Rendez-vous A est joué une fois et revient au repos : couvert par survol-icones.verif.mjs et la vidéo.
 * Le repos n'a pas de baseline ici : il est comparé au pixel à la base 002c828 (docs/refonte-clairiere/icones-survol,
 * A/B au repos, 0 pixel sur 5 écrans).
 *
 * Lancer depuis la racine du projet, après `next build` :
 *   VK_TEST_DIR=$PWD/verify VK_BASE_URL=http://localhost:4483 \
 *   VK_SERVER='./node_modules/.bin/next start -p 4483' \
 *   ~/projets/.claude/verify-kit/node_modules/.bin/playwright test \
 *     --config ~/projets/.claude/verify-kit/visual.config.mjs survol-icones
 */
import { test, expect } from "/home/matteo_linux/projets/.claude/verify-kit/test.mjs"
import { settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const JOUR = "2027-01-15T12:00:00+01:00"
const t = (min) => new Date(new Date(JOUR).getTime() - min * 60_000).toISOString()
const HISTOIRE = JSON.stringify({
  version: 2,
  conversations: [
    { id: "toulouse", title: "Licence ou BUT info à Toulouse ?", createdAt: t(1), updatedAt: t(1), messages: [{ id: "m1", role: "user", content: "Licence info, BUT info ou INSA ?", createdAt: t(1) }, { id: "m2", role: "assistant", content: "Trois voies possibles.", createdAt: t(1) }] },
  ],
})

test.use({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2 })

const CAS = [
  ["envoyer-accueil", "/", (p) => p.locator(".cq-ordi .envoyer")],
  ["envoyer-conversation", "/conversation/toulouse", (p) => p.locator(".cq-ordi .envoyer")],
  ["micro", "/", (p) => p.locator(".cq-ordi .micro")],
  ["mes-possibilites", "/", (p) => p.locator('.cq-ordi .side a[href="/mes-possibilites"]')],
  ["echeances", "/", (p) => p.locator('.cq-ordi .side a[href="/echeances"]')],
  ["loupe", "/", (p) => p.locator(".cq-ordi .side .hist-tete .ico")],
]

for (const [nom, chemin, cible] of CAS) {
  test(`survol-icones ${nom}`, async ({ page }) => {
    await page.addInitScript((h) => localStorage.setItem("orientai_history_v2", h), HISTOIRE)
    await page.route("**/api/v1/titre", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ titre: "Titre simulé" }) }))
    await page.clock.setFixedTime(new Date(JOUR))
    await page.goto(chemin)
    await page.waitForSelector('html[data-coquille="prete"]')
    await settle(page)
    const l = cible(page)
    await l.hover()
    await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))))
    const b = await l.boundingBox()
    await expect(page).toHaveScreenshot(`survol-icones-${nom}.png`, { clip: { x: b.x - 24, y: b.y - 18, width: b.width + 48, height: b.height + 36 } })
  })
}
