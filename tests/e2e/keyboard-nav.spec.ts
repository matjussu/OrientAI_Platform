import { expect, test } from "@playwright/test"

/**
 * Sans profil enregistré, OnboardingGate redirige `/` → `/onboarding` et la
 * home conversationnelle (skip-link, textarea, drawer A11y) n'est pas atteinte.
 * On seed le profil dans localStorage avant la navigation pour atterrir
 * directement sur la home — comportement utilisateur normal après onboarding.
 */
test.beforeEach(async ({ context }) => {
  // Témoin (règle 9, B814) : E2E_SABOTAGE=lien-evitement masque le lien « Aller au contenu principal » dans la page, donc le
  // rend inatteignable au clavier ; « skip-link is reachable » doit alors rougir. Posé seulement par l'entrée `sabotage` du
  // déclenchement manuel de .github/workflows/a11y.yml, jamais ailleurs.
  if (process.env.E2E_SABOTAGE === "lien-evitement")
    await context.addInitScript(() => {
      document.addEventListener("DOMContentLoaded", () => {
        const s = document.createElement("style")
        s.textContent = "a[href='#main'], a[href='#main-tel'] { display: none !important }"
        document.head.append(s)
      })
    })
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
  const textarea = page.getByRole("textbox", { name: /^votre question/i })
  await expect(textarea).toBeVisible()
  for (let i = 0; i < 35; i++) {
    if (await textarea.evaluate((el) => el === document.activeElement)) break
    await page.keyboard.press("Tab")
  }
  await expect(textarea).toBeFocused()
})

/**
 * RGAA 7.1 / WCAG 2.1.2 : la confirmation « Tout effacer » de la page Réglages (refonte Clairière, sous-lot 3b,
 * écran 9.2) garde le focus pendant qu'elle est ouverte et se ferme avec Échap, le focus revenant au bouton
 * déclencheur. Elle remplace le panneau d'accessibilité de fb1ca08 (A11ySettings, retiré), que ce test visait.
 */
test("Tout effacer : la confirmation garde le focus et se ferme avec Échap", async ({ page }) => {
  await page.goto("/reglages")
  const trigger = page.getByRole("button", { name: "Tout effacer sur cet appareil" }).first()
  await trigger.click()

  const dialogue = page.getByRole("dialog")
  await expect(dialogue).toBeVisible()
  await expect(dialogue.getByRole("button", { name: "Annuler" })).toBeFocused()
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press("Tab")
    expect(await page.evaluate(() => document.activeElement?.closest('[role="dialog"]') !== null)).toBe(true)
  }

  await page.keyboard.press("Escape")
  await expect(dialogue).toBeHidden()
  await expect(trigger).toBeFocused()
})
