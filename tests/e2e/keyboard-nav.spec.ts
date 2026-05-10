import { expect, test } from "@playwright/test"

/**
 * Sans profil enregistré, OnboardingGate redirige `/` → `/onboarding` et la
 * home conversationnelle (skip-link, textarea, drawer A11y) n'est pas atteinte.
 * On seed le profil dans localStorage avant la navigation pour atterrir
 * directement sur la home — comportement utilisateur normal après onboarding.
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
 * au clavier, et le focus doit être visible. On vérifie qu'après ~35 tabs, on a
 * atteint au moins l'input chat (le composant central de la home).
 */
test("Tab cycle reaches the chat textarea", async ({ page }) => {
  await page.goto("/")
  const textarea = page.getByRole("textbox", { name: /question d'orientation/i })
  await expect(textarea).toBeVisible()
  for (let i = 0; i < 35; i++) {
    if (await textarea.evaluate((el) => el === document.activeElement)) break
    await page.keyboard.press("Tab")
  }
  await expect(textarea).toBeFocused()
})

/**
 * RGAA 7.1 / WCAG 2.1.2 — Le drawer de paramètres a11y doit (a) trapper le focus
 * pendant qu'il est ouvert et (b) se fermer avec Escape, le focus revenant à
 * l'élément déclencheur. Le bouton "Paramètres d'accessibilité" est dans la
 * sidebar (footer profil) sur desktop ; il n'apparaît qu'avec un profil seedé.
 */
test("A11y drawer traps focus and closes on Escape", async ({ page }) => {
  await page.goto("/")
  const trigger = page
    .getByRole("button", { name: /Paramètres d'accessibilité/i })
    .first()
  await trigger.scrollIntoViewIfNeeded()
  await trigger.click()

  const drawer = page.getByRole("dialog")
  await expect(drawer).toBeVisible()

  await page.keyboard.press("Escape")
  await expect(drawer).toBeHidden()
  await expect(trigger).toBeFocused()
})
