import { defineConfig, devices } from "@playwright/test"

/**
 * Config Playwright dédiée aux tests d'accessibilité E2E (clavier, focus trap,
 * annonces lecteurs d'écran). Lance le dev server Next.js avant les specs et
 * cible Chromium uniquement (suffisant pour valider les comportements RGAA ;
 * un audit cross-browser dépasse le scope a11y CI).
 *
 * Première utilisation locale :
 *   pnpm exec playwright install chromium
 *   pnpm test:e2e
 */
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    // En CI, on lance le build prod (rapide à démarrer + comportement réel) ;
    // en local, dev server pour itérer (HMR, source maps).
    command: process.env.CI ? "pnpm start" : "pnpm dev",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
