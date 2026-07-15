import { describe, expect, it } from "vitest"
import { render, screen } from "@testing-library/react"
import { axe } from "vitest-axe"

import { FaithfulnessWarning } from "./FaithfulnessWarning"

describe("FaithfulnessWarning", () => {
  it("renders nothing when score is high (>= 0.90) and not INFIDELE", () => {
    const { container } = render(<FaithfulnessWarning score={0.95} />)
    expect(container.textContent).toBe("")
  })

  it("renders nothing at exactly 0.90 (borne incluse)", () => {
    const { container } = render(<FaithfulnessWarning score={0.9} />)
    expect(container.textContent).toBe("")
  })

  it("renders warning when score is below 0.90 (seuil calibre sur la distribution reelle)", () => {
    // Distribution baseline 404 reponses : min 0.85, mediane 1.00.
    // 0.88 = deux warnings doux cumules -> doit alerter.
    render(<FaithfulnessWarning score={0.88} />)
    expect(screen.getByRole("note")).toBeDefined()
    expect(screen.getByText(/éléments à vérifier/i)).toBeDefined()
    expect(screen.getByText(/88%/)).toBeDefined()
  })

  it("renders warning when verdict is INFIDELE even with high score", () => {
    render(<FaithfulnessWarning score={0.95} verdict="INFIDELE" />)
    expect(screen.getByRole("note")).toBeDefined()
  })

  it("links to onisep.fr with rel noopener", () => {
    render(<FaithfulnessWarning score={0.1} />)
    const link = screen.getByRole("link", { name: /onisep/i }) as HTMLAnchorElement
    expect(link.href).toContain("onisep.fr")
    expect(link.rel).toContain("noopener")
  })

  it("has no a11y violations", async () => {
    const { container } = render(<FaithfulnessWarning score={0.1} />)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })
})
