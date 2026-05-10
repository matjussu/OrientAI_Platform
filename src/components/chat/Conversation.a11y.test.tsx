import { describe, expect, it } from "vitest"
import { render } from "@testing-library/react"
import { axe } from "vitest-axe"

import { TooltipProvider } from "@/components/ui/tooltip"

import { Conversation } from "./Conversation"
import type { MessageData } from "./Message"

const messages: MessageData[] = [
  {
    id: "u1",
    role: "user",
    content: "Quelles études après un bac STMG ?",
    createdAt: "2026-05-01T10:00:00.000Z",
  },
  {
    id: "a1",
    role: "assistant",
    content:
      "Plusieurs voies sont accessibles : BUT GEA, BTS comptabilité, licence AES…",
    sources: [
      {
        source: "onisep",
        nom: "BUT GEA",
        ville: "Paris",
        niveau: "Bac+3",
        type_diplome: "BUT",
        labels: [],
      },
    ],
    faithfulness_score: 0.85,
    faithfulness_verdict: "FIDELE",
    createdAt: "2026-05-01T10:00:01.000Z",
  },
]

describe("Conversation a11y", () => {
  it("has no a11y violations (idle with messages)", async () => {
    const { container } = render(
      <TooltipProvider delay={0}>
        <Conversation
          messages={messages}
          status="idle"
          freshAssistantId={null}
          streamingDisabled={true}
          voiceOutput={false}
        />
      </TooltipProvider>,
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  it("has no a11y violations (loading)", async () => {
    const { container } = render(
      <TooltipProvider delay={0}>
        <Conversation
          messages={[messages[0]]}
          status="loading"
          freshAssistantId={null}
          streamingDisabled={true}
          voiceOutput={false}
        />
      </TooltipProvider>,
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  it("has no a11y violations (error state)", async () => {
    const { container } = render(
      <TooltipProvider delay={0}>
        <Conversation
          messages={messages}
          status="error"
          error={{
            error: "OrientIA est temporairement indisponible.",
            code: "ORIENTIA_UNAVAILABLE",
            request_id: "test-id",
          }}
          freshAssistantId={null}
          streamingDisabled={true}
          voiceOutput={false}
        />
      </TooltipProvider>,
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })
})
