/**
 * Phrases d'attente sous les étapes (B364, B365, attente-tour.ts) : régression visuelle (verify-kit, étape 3). L'horloge de la
 * page est avancée à la main : les délais réels sont joués par attente-renvoi.verif.mjs. Ordinateur et téléphone, les deux
 * phrases du silence et l'attente du verrou.
 *
 * Lancer depuis la racine du projet, après `next build` :
 *   VK_TEST_DIR=$PWD/verify VK_BASE_URL=http://localhost:4483 \
 *   VK_SERVER='./node_modules/.bin/next start -p 4483' \
 *   ~/projets/.claude/verify-kit/node_modules/.bin/playwright test \
 *     --config ~/projets/.claude/verify-kit/visual.config.mjs attente-phrases
 */
import { test, expect } from "/home/matteo_linux/projets/.claude/verify-kit/test.mjs"

const QUESTION = "Quelles licences d'informatique près de Lille ?"
const VUES = [
  ["ordi", { width: 1280, height: 860 }, ".cq-ordi"],
  ["tel", { width: 390, height: 844 }, ".cq-tel"],
]
// Le texte attendu est écrit ici et contrôlé avant la capture : une baseline enregistre ce qui est (le 02/11, celle de 60 s avait
// figé la phrase de 20 s, car une horloge avancée d'un seul coup ne laisse pas React reposer ses minuteurs).
const CAS = [
  ["silence-20s", "flux", 25, "Claire travaille encore. Cela peut prendre une minute."],
  ["silence-60s", "flux", 65, "Cette question lui demande plus de temps, parfois jusqu'à 4 minutes. Gardez cette page ouverte."],
  ["reprise", "occupee", 1, "La vôtre partira juste après, vous n'avez rien à faire."],
]

/** Relais doublé : un flux qui reste ouvert après sa première étape, ou un 409 à chaque appel. */
function doublure(mode) {
  const vrai = window.fetch.bind(window)
  window.fetch = (entree, init) => {
    const url = String(entree instanceof Request ? entree.url : entree)
    if (url.includes("/api/v1/titre")) return Promise.resolve(new Response(JSON.stringify({ titre: "Licences à Lille" }), { status: 200, headers: { "content-type": "application/json" } }))
    if (!url.includes("/api/v1/ask/stream")) return vrai(entree, init)
    if (mode === "occupee") return Promise.resolve(new Response(JSON.stringify({ error: "occupée", code: "CONVERSATION_OCCUPEE" }), { status: 409, headers: { "content-type": "application/json" } }))
    const flux = new ReadableStream({
      start(c) {
        c.enqueue(new TextEncoder().encode(`data: ${JSON.stringify({ type: "etape", n: 1, texte: "je cherche les formations", outil: "chercher_formations" })}\n\n`))
      },
    })
    return Promise.resolve(new Response(flux, { status: 200, headers: { "content-type": "text/event-stream" } }))
  }
}

for (const [vue, viewport, mise] of VUES) {
  for (const [nom, mode, secondes, attendu] of CAS) {
    test(`attente-phrases ${vue} ${nom}`, async ({ page }) => {
      await page.setViewportSize(viewport)
      await page.clock.install()
      await page.addInitScript(doublure, mode)
      await page.goto("/")
      await page.waitForSelector('html[data-coquille="prete"]')
      await page.locator(mise).getByLabel("Votre question").fill(QUESTION)
      await page.locator(mise).getByRole("button", { name: "Envoyer" }).click()
      await page.waitForURL(/\/conversation\//)
      // Par secondes, avec une respiration réelle : React pose ses minuteurs entre deux pas. Le silence part de l'étape montrée
      // (1,5 s après le début, son pas), d'où la marge sur 20 s et 60 s.
      for (let i = 0; i < secondes; i++) {
        await page.clock.runFor(1000)
        await page.waitForTimeout(20)
      }
      await expect(page.locator(`${mise} .attente-claire`)).toHaveText(attendu)
      await page.evaluate(() => document.fonts.ready)
      await expect(page.locator(`${mise} .claire`)).toHaveScreenshot(`attente-phrases-${vue}-${nom}.png`)
    })
  }
}
