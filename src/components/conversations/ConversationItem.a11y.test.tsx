import { describe, expect, it, vi } from "vitest"
import { render } from "@testing-library/react"
import { axe } from "vitest-axe"

import { TooltipProvider } from "@/components/ui/tooltip"
import type { StoredConversation } from "@/lib/storage/conversations"

import { ConversationItem } from "./ConversationItem"

const conv: StoredConversation = {
  id: "c1",
  title: "PASS vs L.AS",
  messages: [
    {
      id: "m1",
      role: "user",
      content: "PASS ou L.AS ?",
      createdAt: "2026-05-01T10:00:00.000Z",
    },
  ],
  createdAt: "2026-05-01T10:00:00.000Z",
  updatedAt: "2026-05-01T10:00:00.000Z",
}

describe("ConversationItem a11y", () => {
  it("has no a11y violations (active)", async () => {
    const { container } = render(
      <TooltipProvider delay={0}>
        <ConversationItem
          conversation={conv}
          active
          onSelect={vi.fn()}
          onRename={vi.fn()}
          onDelete={vi.fn()}
        />
      </TooltipProvider>,
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  it("has no a11y violations (inactive)", async () => {
    const { container } = render(
      <TooltipProvider delay={0}>
        <ConversationItem
          conversation={conv}
          active={false}
          onSelect={vi.fn()}
          onRename={vi.fn()}
          onDelete={vi.fn()}
        />
      </TooltipProvider>,
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })
})
