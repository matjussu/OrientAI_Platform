import { describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { axe } from "vitest-axe"

import { EmptyState } from "./EmptyState"

describe("EmptyState", () => {
  it("renders the institutional headline + slogan pull-quote", () => {
    render(<EmptyState onSelectSuggestion={vi.fn()} />)
    expect(
      screen.getByRole("heading", { level: 1, name: /Pose ta question d'orientation/i }),
    ).toBeDefined()
    expect(
      screen.getByText(/L'humain au centre, la technologie comme boussole/),
    ).toBeDefined()
  })

  it("renders four suggestion chips and forwards click", async () => {
    const onSelect = vi.fn()
    const user = userEvent.setup()
    render(<EmptyState onSelectSuggestion={onSelect} />)

    const chips = screen.getAllByRole("button")
    expect(chips.length).toBeGreaterThanOrEqual(4)

    await user.click(chips[0])
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(typeof onSelect.mock.calls[0][0]).toBe("string")
  })

  it("renders the three trust pillars (Sourcé / Anti-hallu / RGAA niv2)", () => {
    render(<EmptyState onSelectSuggestion={vi.fn()} />)
    expect(screen.getByText(/Sourcé/)).toBeDefined()
    expect(screen.getByText(/Anti-hallucination/)).toBeDefined()
    expect(screen.getByText(/RGAA niveau 2/)).toBeDefined()
  })

  it("has no a11y violations", async () => {
    const { container } = render(<EmptyState onSelectSuggestion={vi.fn()} />)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })
})
