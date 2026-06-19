import { render } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { axe } from "vitest-axe"

import { DossierClient } from "./page"

/**
 * A11y — contenu du dossier AI Grand Challenge 2026.
 *
 * Cible le sous-arbre `DossierClient` (présentationnel pur, aucun provider
 * requis) plutôt que la page complète : l'AppShell est déjà couverte par ses
 * propres suites a11y. Couvre le bloc Contact ajouté (liens mailto/LinkedIn,
 * <section aria-label>, focus visible) et les footnotes/biblio renumérotés.
 */
describe("AI Grand Challenge 2026 — dossier a11y", () => {
  it("n'a aucune violation axe-core", async () => {
    const { container } = render(<DossierClient />)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })
})
