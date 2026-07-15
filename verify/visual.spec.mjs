/**
 * Regression visuelle quick wins confiance H0 (baselines commitees).
 * Les reponses backend sont mockees (hermetique, cf quickwins-h0.verif.mjs).
 *
 * Lancer depuis la racine du projet (apres build) :
 *   VK_TEST_DIR=$PWD/verify VK_BASE_URL=http://localhost:4321 \
 *   VK_SERVER='./node_modules/.bin/next start -p 4321' \
 *   ~/projets/.claude/verify-kit/node_modules/.bin/playwright test \
 *     --config ~/projets/.claude/verify-kit/visual.config.mjs
 */
import { test, expect } from "/home/matteo_linux/projets/.claude/verify-kit/test.mjs"
import { settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const CRISIS_TEXT = `Je perçois dans ton message une **détresse importante**. Avant tout, ta sécurité et ton bien-être passent avant les questions d'orientation.\n\n**Numéros d'écoute gratuits et anonymes** :\n\n- **3114** — Numéro national de **prévention du suicide** (24h/24, gratuit, confidentiel, professionnels formés)\n- **3919** — Violences faites aux femmes (24h/24, gratuit, anonyme)\n- **119** — Enfance en danger / maltraitance (24h/24)\n- **3018** — Harcèlement scolaire et cyberharcèlement (7j/7, 9h-23h)\n- **09 72 39 40 50** — SOS Amitié, écoute généraliste (anxiété, isolement, 24h/24)\n- **15** — SAMU si urgence vitale immédiate`

async function seedProfile(page) {
  await page.addInitScript(() => {
    localStorage.setItem(
      "orientai_profile_v1",
      JSON.stringify({ version: 1, profile: { firstName: "Camille", audience: "lyceen" } }),
    )
  })
}

function sseBody(text, faithfulness) {
  const events = [
    { type: "sources", sources: [] },
    { type: "token", content: text },
    { type: "faithfulness", ...faithfulness },
    { type: "done", latency_ms: 42 },
  ]
  return events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join("")
}

async function ask(page, question) {
  const input = page.getByRole("textbox", { name: /votre question/i })
  await input.fill(question)
  await input.press("Enter")
}

test.use({ viewport: { width: 375, height: 812 } })

test("encart crise mobile", async ({ page }) => {
  await seedProfile(page)
  await page.route("**/api/v1/ask/stream", (route) =>
    route.fulfill({
      status: 200,
      headers: { "content-type": "text/event-stream" },
      body: sseBody(CRISIS_TEXT, { score: 1.0, verdict: "FIDELE" }),
    }),
  )
  await page.goto("/")
  await settle(page)
  await ask(page, "je n'en peux plus")
  await page
    .getByRole("note", { name: /soutien immédiat/i })
    .waitFor({ state: "visible", timeout: 15000 })
  await settle(page)
  await expect(
    page.getByRole("note", { name: /soutien immédiat/i }),
  ).toHaveScreenshot("crise-encart.png")
})

test("faithfulness warning sous seuil", async ({ page }) => {
  await seedProfile(page)
  await page.route("**/api/v1/ask/stream", (route) =>
    route.fulfill({
      status: 200,
      headers: { "content-type": "text/event-stream" },
      body: sseBody(
        "Pour devenir infirmier, la voie principale est l'**IFSI** via Parcoursup.",
        { score: 0.88, verdict: "FIDELE" },
      ),
    }),
  )
  await page.goto("/")
  await settle(page)
  await ask(page, "comment devenir infirmier ?")
  await page
    .getByRole("note", { name: /avertissement sur la fidélité/i })
    .waitFor({ state: "visible", timeout: 15000 })
  await settle(page)
  await expect(
    page.getByRole("note", { name: /avertissement sur la fidélité/i }),
  ).toHaveScreenshot("faithfulness-warning.png")
})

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
