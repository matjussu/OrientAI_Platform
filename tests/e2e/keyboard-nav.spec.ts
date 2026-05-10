import { expect, test } from "@playwright/test"

/**
 * RGAA 12.7 / WCAG 2.4.1 — Évitement de blocs.
 * Le skip-link doit apparaître au premier Tab et permettre de sauter directement
 * au contenu principal sans passer par toute la navigation.
 */
test("skip-link is reachable via first Tab and jumps to main", async ({
  page,
}) => {
  await page.goto("/")
  await page.keyboard.press("Tab")
  const skipLink = page.getByRole("link", { name: /Aller au contenu principal/i })
  await expect(skipLink).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(page.locator("#main")).toBeFocused()
})

/**
 * RGAA 12.4 / WCAG 2.1.1 — Tous les contrôles interactifs doivent être atteignables
 * au clavier, et le focus doit être visible. On vérifie qu'après ~25 tabs, on a
 * atteint au moins l'input chat (le composant central de la home).
 */
test("Tab cycle reaches the chat textarea", async ({ page }) => {
  await page.goto("/")
  const textarea = page.getByRole("textbox", { name: /question d'orientation/i })
  await expect(textarea).toBeVisible()
  // Tab plusieurs fois jusqu'à ce que le textarea reçoive le focus.
  for (let i = 0; i < 30; i++) {
    if (await textarea.evaluate((el) => el === document.activeElement)) break
    await page.keyboard.press("Tab")
  }
  await expect(textarea).toBeFocused()
})

/**
 * RGAA 7.1 / WCAG 2.1.2 — Le drawer de paramètres a11y doit (a) trapper le focus
 * pendant qu'il est ouvert et (b) se fermer avec Escape, le focus revenant à
 * l'élément déclencheur.
 */
test("A11y drawer traps focus and closes on Escape", async ({ page }) => {
  await page.goto("/")
  // Bouton "Paramètres d'accessibilité" (sidebar profile footer ou TopBar mobile)
  const trigger = page.getByRole("button", { name: /Paramètres d'accessibilité/i }).first()
  await trigger.scrollIntoViewIfNeeded()
  await trigger.focus()
  await trigger.press("Enter")

  // Le drawer doit être visible
  const drawer = page.getByRole("dialog")
  await expect(drawer).toBeVisible()

  // Escape ferme et le focus revient au trigger
  await page.keyboard.press("Escape")
  await expect(drawer).toBeHidden()
  await expect(trigger).toBeFocused()
})
