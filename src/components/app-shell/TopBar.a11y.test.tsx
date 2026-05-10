import { describe, expect, it, vi } from "vitest"
import { axe } from "vitest-axe"

import { renderWithProviders } from "@/test/a11y-harness"

import { TopBar } from "./TopBar"

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}))

describe("TopBar a11y", () => {
  it("has no a11y violations", async () => {
    const { container } = renderWithProviders(
      <TopBar onMenuClick={vi.fn()} onSettingsClick={vi.fn()} />,
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })
})
