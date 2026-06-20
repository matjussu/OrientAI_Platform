import { render } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { axe } from "vitest-axe"

import { PrototypeNotice } from "./PrototypeNotice"

/**
 * A11y — encadré prototype de la home (état vide).
 *
 * Composant présentationnel pur (Link + texte), aucun provider requis. Couvre
 * le <aside aria-label>, le lien interne "Nous contacter" (focus visible) et
 * l'absence de violation de contraste/structure.
 */
describe("PrototypeNotice a11y", () => {
  it("n'a aucune violation axe-core", async () => {
    const { container } = render(<PrototypeNotice />)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })
})
