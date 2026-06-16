import { describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { axe } from "vitest-axe"

import { ProfileProvider } from "@/contexts/profile-context"

import { EmptyStateHero, EmptyStatePrompts } from "./EmptyState"

const wrap = (ui: React.ReactNode) => render(<ProfileProvider>{ui}</ProfileProvider>)

describe("EmptyStateHero", () => {
  it("renders default greeting when profile is empty", () => {
    wrap(<EmptyStateHero />)
    expect(
      screen.getByRole("heading", { level: 1, name: /Bonjour\.?/ }),
    ).toBeDefined()
    expect(
      screen.getByText(/Quelle est votre question d'orientation/i),
    ).toBeDefined()
  })

  it("describes the available data sources", () => {
    wrap(<EmptyStateHero />)
    expect(screen.getByText(/Onisep, Parcoursup et France Travail/i)).toBeDefined()
  })
})

describe("EmptyStatePrompts", () => {
  it("renders four suggestion cards (default audience: lyceen)", () => {
    wrap(<EmptyStatePrompts onSelectSuggestion={vi.fn()} />)
    // Hints alignés sur PROMPTS.lyceen actuel (cf src/lib/prompts.ts). 1re question
    // = "Logement étudiant" (CROUS Lyon) depuis #41 ; l'ancien "Calendrier & vœux"
    // (Parcoursup) a été remplacé — maintenance test pour réaligner sur la réalité.
    expect(screen.getByText(/Logement étudiant/i)).toBeDefined()
    expect(screen.getByText(/Métiers de santé/i)).toBeDefined()
    expect(screen.getByText(/BUT & poursuites/i)).toBeDefined()
    expect(screen.getByText(/Voies post-bac/i)).toBeDefined()
  })

  it("forwards the full question text on chip click", async () => {
    const onSelect = vi.fn()
    const user = userEvent.setup()
    wrap(<EmptyStatePrompts onSelectSuggestion={onSelect} />)

    const buttons = screen.getAllByRole("button")
    expect(buttons.length).toBeGreaterThanOrEqual(4)

    await user.click(buttons[0])
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(typeof onSelect.mock.calls[0][0]).toBe("string")
    expect((onSelect.mock.calls[0][0] as string).length).toBeGreaterThan(15)
  })

  it("has no a11y violations", async () => {
    const { container } = wrap(<EmptyStatePrompts onSelectSuggestion={vi.fn()} />)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })
})
