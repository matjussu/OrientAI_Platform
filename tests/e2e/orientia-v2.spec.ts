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
  const textarea = page.getByRole("textbox", { name: /^votre question/i })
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
  const log = page.getByRole("log", { name: /Conversation avec Claire/i })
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
  // Refonte Clairière : un tour vide prend la ligne de l'écran 4.3 (LignePanne.tsx, genre `vide`), pas un message.
  const fil = page.getByRole("log", { name: "Conversation avec Claire" })
  await expect(fil.getByRole("status").filter({ hasText: "Claire ne répond pas pour le moment" })).toBeVisible()
  await expect(fil.getByRole("article", { name: "Réponse de Claire" })).toHaveCount(0)

  await poser(page, "Et maintenant ?")
  const log = page.getByRole("log", { name: /Conversation avec Claire/i })
  await expect(log).toContainText("Deuxième réponse, complète.")
  // Une liste vide passerait `every` sans rien prouver : la question du premier tour doit y être, et rien de vide.
  const historique = (corps[1].history ?? []) as Array<{ role: string; content: string }>
  expect(historique.map((m) => m.content)).toContain("Question qui revient vide")
  expect(historique.every((m) => m.content.trim().length > 0)).toBe(true)
})

// B365 (attente-tour.ts) : un 409 n'est plus une panne. Le site attend que le tour précédent finisse et renvoie seul ; le
// message du moteur n'est pas montré.
test("une conversation occupée (409) attend le tour précédent, puis la question part seule", async ({ page }) => {
  test.setTimeout(60_000)
  let appels = 0
  await page.route("**/api/v1/ask/stream", (route) => {
    appels += 1
    if (appels === 1) {
      return route.fulfill({
        status: 409,
        contentType: "application/json",
        body: JSON.stringify({
          error: "Une réponse est déjà en cours pour cette conversation. Attends-la, puis réessaie.",
          code: "CONVERSATION_OCCUPEE",
          request_id: "r-0003",
        }),
      })
    }
    return route.fulfill({
      status: 200,
      contentType: "text/event-stream",
      body: sse([{ type: "sources", sources: [] }, { type: "token", content: "Réponse après l'attente." }, { type: "done", latency_ms: 900, conversation_id: "x", version: "v2v", secours: "aucun", court_circuit: false }]),
    })
  })
  await page.goto("/")
  await poser(page, "Et à Lyon ?")
  const fil = page.getByRole("log", { name: "Conversation avec Claire" })
  await expect(fil).toContainText("Claire termine votre question précédente")
  await expect(fil).toContainText("La vôtre partira juste après")
  await expect(fil.getByRole("status").filter({ hasText: "Claire ne répond pas" })).toHaveCount(0)
  await expect(fil).not.toContainText("déjà en cours")
  await expect(fil).not.toContainText("r-0003")
  await expect(fil).toContainText("Réponse après l'attente.", { timeout: 30_000 })
  expect(appels).toBe(2)
})
