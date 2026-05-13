import { expect, test } from "@playwright/test"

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
 */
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
  const textarea = page.getByRole("textbox", { name: /question d'orientation/i })
  await textarea.fill("Question test pour scénario H1 propagation")
  await textarea.press("Enter")

  // L'erreur s'affiche dans role="alert" avec le message backend
  // Scope dans le log container pour éviter la collision strict-mode avec
  // `#__next-route-announcer__` (role="alert" injecté par Next.js App Router).
  const alert = page
    .getByRole("log", { name: /Conversation avec OrientAI/i })
    .getByRole("alert")
  await expect(alert).toBeVisible()
  await expect(alert).toContainText("ta question ou l'historique est trop long")
  // Le request_id technique est affiché en monospace pour support debug
  await expect(alert).toContainText("test-validation-123")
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
  const textarea = page.getByRole("textbox", { name: /question d'orientation/i })
  await textarea.fill("Question test pour scénario H2 timeout pipeline")
  await textarea.press("Enter")

  // Scope dans le log container pour éviter la collision strict-mode avec
  // `#__next-route-announcer__` (role="alert" injecté par Next.js App Router).
  const alert = page
    .getByRole("log", { name: /Conversation avec OrientAI/i })
    .getByRole("alert")
  await expect(alert).toBeVisible()
  await expect(alert).toContainText("OrientIA a mis trop de temps")
  await expect(alert).toContainText("test-timeout-456")
})
