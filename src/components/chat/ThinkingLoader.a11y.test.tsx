import { describe, expect, it } from "vitest"
import { render } from "@testing-library/react"
import { axe } from "vitest-axe"

import { ThinkingLoader } from "./ThinkingLoader"

describe("ThinkingLoader a11y", () => {
  it("has no a11y violations", async () => {
    const { container } = render(<ThinkingLoader />)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })
})
