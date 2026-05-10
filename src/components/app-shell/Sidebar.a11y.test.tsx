import { describe, expect, it, vi } from "vitest"
import { axe } from "vitest-axe"

import { renderWithProviders } from "@/test/a11y-harness"

import { Sidebar } from "./Sidebar"

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}))

describe("Sidebar a11y", () => {
  it("has no a11y violations", async () => {
    const { container } = renderWithProviders(<Sidebar />)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })
})
