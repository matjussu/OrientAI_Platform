import { describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { axe } from "vitest-axe"

import { EmptyState } from "./EmptyState"

describe("EmptyState", () => {
  it("renders the headline + slogan", () => {
    render(<EmptyState onSelectSuggestion={vi.fn()} />)
    expect(
      screen.getByRole("heading", { level: 1, name: /Pose ta question d'orientation/i }),
    ).toBeDefined()
    expect(
      screen.getByText(/L'humain au centre, la technologie comme boussole/),
    ).toBeDefined()
  })

  it("renders four suggestion cards with category labels", () => {
    render(<EmptyState onSelectSuggestion={vi.fn()} />)
    expect(screen.getByText("Études de santé")).toBeDefined()
    expect(screen.getByText("Reconversion")).toBeDefined()
    expect(screen.getByText("Débouchés métier")).toBeDefined()
    expect(screen.getByText("Financement")).toBeDefined()
  })

  it("forwards the full question text on chip click", async () => {
    const onSelect = vi.fn()
    const user = userEvent.setup()
    render(<EmptyState onSelectSuggestion={onSelect} />)

    const buttons = screen.getAllByRole("button")
    expect(buttons.length).toBeGreaterThanOrEqual(4)

    await user.click(buttons[0])
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(typeof onSelect.mock.calls[0][0]).toBe("string")
    expect((onSelect.mock.calls[0][0] as string).length).toBeGreaterThan(20)
  })

  it("has no a11y violations", async () => {
    const { container } = render(<EmptyState onSelectSuggestion={vi.fn()} />)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })
})
