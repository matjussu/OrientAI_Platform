import { afterEach, describe, expect, it, vi } from "vitest"

import DemoIconesPage from "./page"

// Témoin des deux côtés : en production la page lève le 404 de Next, en aperçu elle rend. Retirer la garde de page.tsx
// fait rougir le premier cas ; une garde qui refuserait tout ferait rougir le second.
describe("page de démo des survols d'icônes", () => {
  afterEach(() => vi.unstubAllEnvs())

  it("rend 404 en production", () => {
    vi.stubEnv("VERCEL_ENV", "production")
    let erreur: unknown
    try {
      DemoIconesPage()
    } catch (e) {
      erreur = e
    }
    expect((erreur as { digest?: string } | undefined)?.digest).toMatch(/;404$/)
  })

  it.each(["preview", "development", undefined])("rend la page hors production (VERCEL_ENV=%s)", (env) => {
    vi.stubEnv("VERCEL_ENV", env as string)
    expect(DemoIconesPage()).toBeTruthy()
  })
})
