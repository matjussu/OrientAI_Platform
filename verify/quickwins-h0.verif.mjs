/**
 * Verif interactions quick wins confiance H0 (ordre 2026-07-15-1220).
 *   1. Encart crise : reponse detresse -> CrisisSupport + liens tel:
 *   2. FaithfulnessWarning : seuil 0.9 (present a 0.88, absent a 0.95)
 *   3. Consentement resume conseiller : aucun POST /api/v1/summarize sans clic
 *
 * Backend mocke via page.route (la prod OrientIA est down clef Mistral,
 * et la verif d'interactions doit etre hermetique de toute facon).
 *
 * Usage : node verify/quickwins-h0.verif.mjs   (depuis la racine du projet,
 * apres `pnpm build`)
 */
import {
  startPreview,
  launchPage,
  makeCheck,
  gotoWithRetry,
  settle,
} from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const { check, done } = makeCheck()

const CRISIS_TEXT = `Je perçois dans ton message une **détresse importante**. Avant tout, ta sécurité et ton bien-être passent avant les questions d'orientation.\n\n**Numéros d'écoute gratuits et anonymes** :\n\n- **3114** — Numéro national de **prévention du suicide** (24h/24, gratuit, confidentiel, professionnels formés)\n- **3919** — Violences faites aux femmes (24h/24, gratuit, anonyme)\n- **119** — Enfance en danger / maltraitance (24h/24)\n- **3018** — Harcèlement scolaire et cyberharcèlement (7j/7, 9h-23h)\n- **09 72 39 40 50** — SOS Amitié, écoute généraliste (anxiété, isolement, 24h/24)\n- **15** — SAMU si urgence vitale immédiate`

const NORMAL_TEXT =
  "Pour devenir infirmier, la voie principale est l'**IFSI** accessible via Parcoursup après le bac. La formation dure 3 ans et délivre le grade licence."

function sseBody(text, { score, verdict }) {
  const events = [
    { type: "sources", sources: [] },
    ...text.split(/(?<= )/).map((tok) => ({ type: "token", content: tok })),
    { type: "faithfulness", score, verdict },
    { type: "done", latency_ms: 42 },
  ]
  return events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join("")
}

function mockStream(page, text, faithfulness) {
  return page.route("**/api/v1/ask/stream", (route) =>
    route.fulfill({
      status: 200,
      headers: { "content-type": "text/event-stream" },
      body: sseBody(text, faithfulness),
    }),
  )
}

async function askQuestion(page, question) {
  const input = page.getByRole("textbox", { name: /votre question/i })
  await input.fill(question)
  await input.press("Enter")
}

const PROFILE = JSON.stringify({
  version: 1,
  profile: { firstName: "Camille", audience: "lyceen" },
})

const srv = await startPreview({
  command: "./node_modules/.bin/next start -p {port}",
})

// ------------------------------------------------------------------
// Scenario 1 : reponse detresse -> encart crise + tel:
// ------------------------------------------------------------------
{
  const s = await launchPage({ device: "mobile", hasTouch: true, initStorage: { orientai_profile_v1: PROFILE } })
  await mockStream(s.page, CRISIS_TEXT, { score: 1.0, verdict: "FIDELE" })
  await gotoWithRetry(s.page, `${srv.baseUrl}/`, () => document.readyState === "complete")
  await settle(s.page)
  await askQuestion(s.page, "je n'en peux plus, je veux tout arreter")

  const encart = s.page.getByRole("note", { name: /soutien immédiat/i })
  await encart.waitFor({ state: "visible", timeout: 15000 })
  check(true, "encart crise visible apres reponse detresse")

  const tel3114 = await s.page
    .locator('a[href="tel:3114"]')
    .count()
  check(tel3114 >= 1, "lien tel:3114 present")
  const telSos = await s.page.locator('a[href="tel:0972394050"]').count()
  check(telSos >= 1, "lien tel:0972394050 (SOS Amitie) present")
  const tel3018 = await s.page.locator('a[href="tel:3018"]').count()
  check(tel3018 >= 1, "lien tel:3018 present")

  await settle(s.page)
  await s.page.screenshot({
    path: "verify/captures/crise-encart-mobile.png",
    fullPage: false,
  })
  check(s.consoleErrors.length === 0, `0 erreur console (crise) : ${s.consoleErrors.join(" | ")}`)
  await s.close()
}

// ------------------------------------------------------------------
// Scenario 2 : FaithfulnessWarning au seuil 0.9
// ------------------------------------------------------------------
{
  // 2a. score 0.88 -> warning VISIBLE
  const s = await launchPage({ device: "mobile", hasTouch: true, initStorage: { orientai_profile_v1: PROFILE } })
  await mockStream(s.page, NORMAL_TEXT, { score: 0.88, verdict: "FIDELE" })
  await gotoWithRetry(s.page, `${srv.baseUrl}/`, () => document.readyState === "complete")
  await settle(s.page)
  await askQuestion(s.page, "comment devenir infirmier ?")
  const warn = s.page.getByRole("note", { name: /avertissement sur la fidélité/i })
  await warn.waitFor({ state: "visible", timeout: 15000 })
  check(true, "FaithfulnessWarning visible a score 0.88")
  const pct = await warn.textContent()
  check(pct.includes("88%"), "le score 88% est affiche")
  await settle(s.page)
  await s.page.screenshot({
    path: "verify/captures/faithfulness-warning-088.png",
    fullPage: false,
  })
  check(s.consoleErrors.length === 0, `0 erreur console (warning 0.88) : ${s.consoleErrors.join(" | ")}`)
  await s.close()
}
{
  // 2b. score 0.95 -> warning ABSENT
  const s = await launchPage({ device: "mobile", hasTouch: true, initStorage: { orientai_profile_v1: PROFILE } })
  await mockStream(s.page, NORMAL_TEXT, { score: 0.95, verdict: "FIDELE" })
  await gotoWithRetry(s.page, `${srv.baseUrl}/`, () => document.readyState === "complete")
  await settle(s.page)
  await askQuestion(s.page, "comment devenir infirmier ?")
  await s.page
    .getByText(/IFSI/)
    .first()
    .waitFor({ state: "visible", timeout: 15000 })
  await settle(s.page)
  const warnCount = await s.page
    .getByRole("note", { name: /avertissement sur la fidélité/i })
    .count()
  check(warnCount === 0, "pas de FaithfulnessWarning a score 0.95")
  check(s.consoleErrors.length === 0, `0 erreur console (0.95) : ${s.consoleErrors.join(" | ")}`)
  await s.close()
}

// ------------------------------------------------------------------
// Scenario 3 : consentement avant /api/v1/summarize (booking)
// ------------------------------------------------------------------
{
  const seededHistory = JSON.stringify({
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
  })

  const s = await launchPage({
    device: "mobile",
    hasTouch: true,
    initStorage: { orientai_history_v2: seededHistory, orientai_profile_v1: PROFILE },
  })

  let summarizeCalls = 0
  await s.page.route("**/api/v1/summarize", (route) => {
    summarizeCalls += 1
    return route.fulfill({
      status: 200,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        summary: "L'apprenant hésite entre prépa et BUT informatique.",
      }),
    })
  })

  await gotoWithRetry(s.page, `${srv.baseUrl}/rendez-vous`, () => document.readyState === "complete")
  await settle(s.page)

  const consentBtn = s.page.getByRole("button", {
    name: /j'accepte, générer le résumé/i,
  })
  await consentBtn.waitFor({ state: "visible", timeout: 15000 })
  check(true, "gate de consentement visible sur /rendez-vous")
  check(
    summarizeCalls === 0,
    `AUCUN appel /summarize avant consentement (constate : ${summarizeCalls})`,
  )

  await settle(s.page)
  await s.page.screenshot({
    path: "verify/captures/consentement-resume-mobile.png",
    fullPage: false,
  })

  await consentBtn.click()
  await s.page
    .getByText(/L'apprenant hésite entre prépa et BUT informatique/)
    .waitFor({ state: "visible", timeout: 15000 })
  check(summarizeCalls === 1, "1 appel /summarize apres clic de consentement")
  check(s.consoleErrors.length === 0, `0 erreur console (consentement) : ${s.consoleErrors.join(" | ")}`)
  await s.close()
}

srv.stop()
done()
