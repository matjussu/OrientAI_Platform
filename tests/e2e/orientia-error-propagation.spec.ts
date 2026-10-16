import { expect, test, type Page } from "@playwright/test"

/**
 * E2E propagation des erreurs backend OrientIA → route Hono → UI React.
 *
 * Couche testée : route interception sur `/api/v1/ask` pour simuler les réponses
 * Hono post-Fix #4 (cross-issue 2026-05-13). Vérifie que l'UI consomme et
 * affiche correctement les codes `ApiError.code` distincts :
 * - `VALIDATION_ERROR` (HTTP 400) ← backend renvoie 422 (history trop long)
 * - `ORIENTIA_TIMEOUT` (HTTP 504) ← backend renvoie 504 (pipeline RAG timeout)
 *
 * NB : on n'intercepte PAS le backend OrientIA réel ici (Playwright ne peut pas
 * mock côté serveur Next.js). Les unit tests `orientia-client.test.ts` valident
 * la couche client TS → backend. Ces E2E valident la couche UI → route Hono.
 * Ensemble = chaîne complète testée.
 *
 * Refonte Clairière (ordre 2026-10-16-1720) : l'encadré rouge de fb1ca08, qui montrait le message brut et le
 * request_id, est remplacé par la ligne de panne de l'atelier (écran 4.3, LignePanne.tsx:1-10) : une phrase calme,
 * « Réessayer », jamais de message technique. L'intention reste : le code d'erreur du relais arrive jusqu'à l'élève
 * sous une forme lisible. S'y ajoute : rien de technique ne lui est montré.
 */

/**
 * Ligne de panne 4.3 dans le fil, annoncée (role=status, dans la région log), avec son action ; ni le message du
 * relais ni son identifiant ne sont montrés.
 */
async function attendrePanneCalme(page: Page, requestId: string, extraitDuMessage: string) {
  const fil = page.getByRole("log", { name: "Conversation avec Claire" })
  const panne = fil.getByRole("status").filter({ hasText: "Claire ne répond pas pour le moment" })
  await expect(panne).toBeVisible()
  await expect(panne.getByRole("button", { name: "Réessayer" })).toBeVisible()
  await expect(fil).not.toContainText(requestId)
  await expect(fil).not.toContainText(extraitDuMessage)
}

test.beforeEach(async ({ context }) => {
  // Seed profil pour bypass OnboardingGate et atterrir directement sur la home
  // conversationnelle (cohérent pattern keyboard-nav.spec.ts).
  await context.addInitScript(() => {
    window.localStorage.setItem(
      "orientai_profile_v1",
      JSON.stringify({
        version: 1,
        profile: { firstName: "Test", audience: "lyceen" },
      }),
    )
  })
})

test("UI shows validation error when /api/v1/ask returns 400 VALIDATION_ERROR (scenario long-tail H1)", async ({
  page,
}) => {
  // Simule la réponse Hono post-Fix #4 quand le backend OrientIA a renvoyé 422
  // (history.content trop long). La route catch OrientiaValidationError et
  // renvoie 400 code VALIDATION_ERROR avec un message user-friendly.
  // Bundle P2 : home-chat appelle désormais `/api/v1/ask/stream` (route SSE).
  // Sur erreur pre-stream (4xx/5xx), la route Hono renvoie un JSON ApiError —
  // realSSEStream parse le body et yield un `type: "error"` event au consumer.
  await page.route("**/api/v1/ask/stream", (route) =>
    route.fulfill({
      status: 400,
      contentType: "application/json",
      body: JSON.stringify({
        error:
          "OrientIA n'a pas pu traiter cette demande : ta question ou l'historique est trop long. Réessaie avec une question plus courte.",
        code: "VALIDATION_ERROR",
        request_id: "test-validation-123",
      }),
    }),
  )

  await page.goto("/")
  const textarea = page.getByRole("textbox", { name: /^votre question/i })
  await textarea.fill("Question test pour scénario H1 propagation")
  await textarea.press("Enter")

  await attendrePanneCalme(page, "test-validation-123", "trop long")
})

test("UI shows timeout error when /api/v1/ask returns 504 ORIENTIA_TIMEOUT (scenario timeout H2)", async ({
  page,
}) => {
  // Simule la réponse Hono post-Fix #4 quand le backend OrientIA a renvoyé 504
  // (pipeline RAG dépasse son budget temps). La route catch OrientiaTimeoutError
  // (distinct du timeout local AbortController, désormais aussi déclenché par
  // 504 upstream) et renvoie 504 code ORIENTIA_TIMEOUT.
  // Bundle P2 : home-chat appelle désormais `/api/v1/ask/stream` (route SSE).
  // Sur erreur pre-stream (4xx/5xx), la route Hono renvoie un JSON ApiError —
  // realSSEStream parse le body et yield un `type: "error"` event au consumer.
  await page.route("**/api/v1/ask/stream", (route) =>
    route.fulfill({
      status: 504,
      contentType: "application/json",
      body: JSON.stringify({
        error:
          "OrientIA a mis trop de temps à répondre. Réessaie dans un instant.",
        code: "ORIENTIA_TIMEOUT",
        request_id: "test-timeout-456",
      }),
    }),
  )

  await page.goto("/")
  const textarea = page.getByRole("textbox", { name: /^votre question/i })
  await textarea.fill("Question test pour scénario H2 timeout pipeline")
  await textarea.press("Enter")

  await attendrePanneCalme(page, "test-timeout-456", "trop de temps")
})
