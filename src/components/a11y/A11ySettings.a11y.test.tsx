import { describe, expect, it, vi } from "vitest"
import { render } from "@testing-library/react"
import { axe } from "vitest-axe"

import { A11ySettings } from "./A11ySettings"

describe("A11ySettings a11y", () => {
  it("has no a11y violations when open", async () => {
    const { container } = render(<A11ySettings open onOpenChange={vi.fn()} />)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  it("has no a11y violations when closed", async () => {
    const { container } = render(
      <A11ySettings open={false} onOpenChange={vi.fn()} />,
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })
})
