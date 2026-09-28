import { expect, test, type Request } from "@playwright/test"

/**
 * E2E du branchement v2 (ordre 2026-09-28-1525, lot 2 ; OrientIA docs/prod/CONTRAT-interface-v2.md).
 * Même motif que orientia-stream.spec.ts : `/api/v1/ask/stream` intercepté, aucun backend réel.
 *
 * - l'id de conversation part avec chaque question et reste le même d'un tour à l'autre ;
 * - un `done` sans aucun texte n'enregistre pas de message vide et ne bloque pas la question suivante
 *   (défaut mesuré le 28/09 : un message vide faisait refuser en 400 tout le reste de la conversation) ;
 * - une conversation occupée (409) s'affiche comme une erreur lisible.
 */
test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    window.localStorage.setItem(
      "orientai_profile_v1",
      JSON.stringify({ version: 1, profile: { firstName: "Vdeux", audience: "lyceen" } }),
    )
  })
})

const sse = (events: Array<Record<string, unknown>>) => events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join("")

const REPONSE_V2 = (texte: string) =>
  sse([
    { type: "etape", texte: "je cherche la commune Lille" },
    { type: "sources", sources: [{ source: "parcoursup:2025", id: "psup:12345", nom: "Licence Informatique" }] },
    { type: "token", content: texte },
    { type: "done", latency_ms: 41250, conversation_id: "x", version: "v2e5", secours: "aucun", court_circuit: false },
  ])

async function poser(page: import("@playwright/test").Page, question: string) {
  const textarea = page.getByRole("textbox", { name: /question d'orientation/i })
  await textarea.fill(question)
  await textarea.press("Enter")
}

test("l'id de conversation part avec chaque question et ne change pas d'un tour à l'autre", async ({ page }) => {
  const corps: Array<Record<string, unknown>> = []
  await page.route("**/api/v1/ask/stream", (route, req: Request) => {
    corps.push(req.postDataJSON() as Record<string, unknown>)
    return route.fulfill({ status: 200, contentType: "text/event-stream", body: REPONSE_V2(`Réponse ${corps.length}.`) })
  })
  await page.goto("/")
  const log = page.getByRole("log", { name: /Conversation avec OrientAI/i })
  await poser(page, "Je suis en terminale à Lille")
  await expect(log).toContainText("Réponse 1.")
  await poser(page, "Quelles licences d'informatique ?")
  await expect(log).toContainText("Réponse 2.")

  expect(corps).toHaveLength(2)
  const id = corps[0].conversation_id
  expect(typeof id).toBe("string")
  expect(id).toMatch(/^[A-Za-z0-9_-]{8,64}$/)
  expect(corps[1].conversation_id).toBe(id)
  const stocke = await page.evaluate(() => window.localStorage.getItem("orientai_history_v2") ?? "")
  expect(stocke).toContain(String(id))
})

test("un done sans texte n'enregistre pas de message vide et la question suivante passe", async ({ page }) => {
  const corps: Array<Record<string, unknown>> = []
  await page.route("**/api/v1/ask/stream", (route, req: Request) => {
    corps.push(req.postDataJSON() as Record<string, unknown>)
    const body =
      corps.length === 1
        ? sse([{ type: "sources", sources: [] }, { type: "done", latency_ms: 10 }])
        : REPONSE_V2("Deuxième réponse, complète.")
    return route.fulfill({ status: 200, contentType: "text/event-stream", body })
  })
  await page.goto("/")
  await poser(page, "Question qui revient vide")
  await expect(page.getByRole("alert").filter({ hasText: /pas produit de réponse/i })).toBeVisible()

  await poser(page, "Et maintenant ?")
  const log = page.getByRole("log", { name: /Conversation avec OrientAI/i })
  await expect(log).toContainText("Deuxième réponse, complète.")
  const historique = (corps[1].history ?? []) as Array<{ content: string }>
  expect(historique.every((m) => m.content.trim().length > 0)).toBe(true)
})

test("une conversation occupée (409) s'affiche comme une erreur lisible", async ({ page }) => {
  await page.route("**/api/v1/ask/stream", (route) =>
    route.fulfill({
      status: 409,
      contentType: "application/json",
      body: JSON.stringify({
        error: "Une réponse est déjà en cours pour cette conversation. Attends-la, puis réessaie.",
        code: "CONVERSATION_OCCUPEE",
        request_id: "r-0003",
      }),
    }),
  )
  await page.goto("/")
  await poser(page, "Et à Lyon ?")
  await expect(page.getByRole("alert").filter({ hasText: /déjà en cours/i })).toBeVisible()
})
