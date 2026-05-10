import { expect, test } from "@playwright/test"

/**
 * Seed un profil dans localStorage pour atterrir directement sur la home
 * conversationnelle (cf keyboard-nav.spec.ts pour l'explication).
 */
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
 * Note : on ne déclenche pas la requête backend (mock à brancher Sprint+1) ;
 * on vérifie uniquement la présence des attributs ARIA structurels au mount.
 */
test("Conversation has role=log + aria-live=polite + aria-relevant=additions", async ({
  page,
}) => {
  await page.goto("/")
  // Soumettre une question pour faire apparaître la conversation
  const textarea = page.getByRole("textbox", { name: /question d'orientation/i })
  await textarea.fill("Quelles études après un bac STMG ?")
  await page.keyboard.press("Control+Enter")

  const conversation = page.locator("#conversation")
  await expect(conversation).toHaveAttribute("role", "log")
  await expect(conversation).toHaveAttribute("aria-live", "polite")
  await expect(conversation).toHaveAttribute("aria-relevant", "additions")
})

/**
 * RGAA / WCAG 4.1.3 — Chaque message doit être annoncé comme un bloc cohérent
 * (atomic) plutôt que par fragments (texte, sources, warning séparément).
 */
test("user message is announced as atomic block", async ({ page }) => {
  await page.goto("/")
  const textarea = page.getByRole("textbox", { name: /question d'orientation/i })
  await textarea.fill("Comment financer un BUT ?")
  await page.keyboard.press("Control+Enter")

  const userMsg = page.getByRole("article", { name: /Votre question/i }).first()
  await expect(userMsg).toBeVisible()
  await expect(userMsg).toHaveAttribute("aria-atomic", "true")
})
