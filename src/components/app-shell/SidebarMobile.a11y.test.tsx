import { describe, expect, it, vi } from "vitest"
import { axe } from "vitest-axe"

import { renderWithProviders } from "@/test/a11y-harness"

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
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })
})
