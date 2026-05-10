import { describe, expect, it, vi } from "vitest"
import { render } from "@testing-library/react"
import { axe } from "vitest-axe"
import { Compass } from "lucide-react"

import { PromptCard } from "./PromptCard"

const prompt = {
  text: "Quelles études après un bac STMG ?",
  hint: "Études",
  Icon: Compass,
} as const

describe("PromptCard a11y", () => {
  it("has no a11y violations", async () => {
    const { container } = render(
      <PromptCard prompt={prompt} onSelect={vi.fn()} />,
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })
})
