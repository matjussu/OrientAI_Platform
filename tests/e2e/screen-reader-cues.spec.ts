import { expect, test, type Page } from "@playwright/test"

/**
 * Seed un profil dans localStorage pour atterrir directement sur la home
 * conversationnelle (cf keyboard-nav.spec.ts pour l'explication).
 */
/** Relais intercepté : une réponse complète, sans moteur réel (même motif que orientia-stream.spec.ts). */
async function repondre(page: Page, texte: string) {
  const corps = [{ type: "token", content: texte }, { type: "done", latency_ms: 10 }]
  await page.route("**/api/v1/ask/stream", (route) =>
    route.fulfill({
      status: 200,
      contentType: "text/event-stream",
      body: corps.map((e) => `data: ${JSON.stringify(e)}\n\n`).join(""),
    }),
  )
}

test.beforeEach(async ({ context }) => {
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

/**
 * RGAA / WCAG 4.1.3 — Régions live et annonces dynamiques.
 * La zone Conversation doit annoncer les nouveaux messages aux lecteurs d'écran
 * sans bombarder l'utilisateur (additions only, pas removals/text changes).
 *
 * Refonte Clairière (ordre 2026-10-16-1720) : le fil de la conversation (`.fil`, VueConversation.tsx) porte la région
 * qu'avait #conversation dans fb1ca08 ; il vit sur /conversation/[id], où mène l'envoi depuis l'accueil. Le relais
 * est intercepté pour que la réponse arrive : elle doit entrer dans la région, sinon elle n'est annoncée à personne.
 */
test("Conversation has role=log + aria-live=polite + aria-relevant=additions", async ({
  page,
}) => {
  await repondre(page, "Après un bac STMG, plusieurs BUT sont ouverts.")
  await page.goto("/")
  const textarea = page.getByRole("textbox", { name: /^votre question/i })
  await textarea.fill("Quelles études après un bac STMG ?")
  await textarea.press("Enter")

  const conversation = page.getByRole("log", { name: "Conversation avec Claire" })
  await expect(conversation).toHaveAttribute("aria-live", "polite")
  await expect(conversation).toHaveAttribute("aria-relevant", "additions")
  // La réponse arrive DANS la région : c'est ce qui la fait annoncer.
  await expect(conversation.getByRole("article", { name: "Réponse de Claire" })).toContainText(
    "Après un bac STMG, plusieurs BUT sont ouverts.",
  )
})

/**
 * RGAA / WCAG 4.1.3 — Chaque message doit être annoncé comme un bloc cohérent
 * (atomic) plutôt que par fragments (texte, sources, warning séparément).
 */
test("user message is announced as atomic block", async ({ page }) => {
  await repondre(page, "Plusieurs aides existent.")
  await page.goto("/")
  const textarea = page.getByRole("textbox", { name: /^votre question/i })
  await textarea.fill("Comment financer un BUT ?")
  await textarea.press("Enter")

  const userMsg = page
    .getByRole("log", { name: "Conversation avec Claire" })
    .getByRole("article", { name: "Votre message" })
  await expect(userMsg).toHaveText("Comment financer un BUT ?")
  await expect(userMsg).toHaveAttribute("aria-atomic", "true")
})
