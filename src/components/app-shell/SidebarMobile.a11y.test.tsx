import { screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { axe } from "vitest-axe"

import { gardesBaseUIHorsSafari, renderWithProviders } from "@/test/a11y-harness"

import { SidebarMobile } from "./SidebarMobile"

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}))

describe("SidebarMobile a11y", () => {
  it("has no a11y violations when open", async () => {
    const { container } = renderWithProviders(
      <SidebarMobile open onOpenChange={vi.fn()} onSettingsClick={vi.fn()} />,
    )
    // La feuille est rendue dans un portail, hors de `container` : axe passé sur `container` ne la voyait pas
    // (constat du 02/10/2026, P2 du lot du panneau). On vérifie qu'elle est bien ouverte et hors du container,
    // puis axe tourne sur document.body, qui la contient.
    const feuille = await screen.findByRole("dialog", { name: "Navigation OrientAI" })
    expect(container.contains(feuille)).toBe(false)
    expect(document.body.contains(feuille)).toBe(true)
    expect(gardesBaseUIHorsSafari()).toBeGreaterThan(0)
    expect(await axe(document.body)).toHaveNoViolations()
  })
})
