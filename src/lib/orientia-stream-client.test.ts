import { describe, expect, it } from "vitest"

import { askOrientiaStream } from "./orientia-stream-client"
import type { StreamEvent } from "@/lib/api/schemas"

async function collect(generator: AsyncGenerator<StreamEvent>): Promise<StreamEvent[]> {
  const events: StreamEvent[] = []
  for await (const event of generator) {
    events.push(event)
  }
  return events
}

describe("askOrientiaStream — mock mode", () => {
  it("falls back to mock when apiUrl is undefined", async () => {
    const events = await collect(
      askOrientiaStream({ question: "le bac L existe-t-il toujours ?" }, { mockSpeedMs: 1 }),
    )

    // tokens + sources + faithfulness + done
    expect(events.length).toBeGreaterThan(5)
    expect(events.some((e) => e.type === "token")).toBe(true)
    expect(events[events.length - 1]).toMatchObject({ type: "done" })
  })

  it("emits sources event with non-empty array", async () => {
    const events = await collect(
      askOrientiaStream(
        { question: "Comment choisir entre PASS et L.AS ?" },
        { mockSpeedMs: 1 },
      ),
    )

    const sourceEvent = events.find((e) => e.type === "sources")
    expect(sourceEvent).toBeDefined()
    if (sourceEvent && sourceEvent.type === "sources") {
      expect(sourceEvent.sources.length).toBeGreaterThanOrEqual(3)
      expect(sourceEvent.sources[0].nom).toBeTypeOf("string")
      expect(sourceEvent.sources[0].source).toBeTypeOf("string")
    }
  })

  it("emits faithfulness event with score in [0,1]", async () => {
    const events = await collect(
      askOrientiaStream({ question: "Reconversion à 22 ans" }, { mockSpeedMs: 1 }),
    )

    const faith = events.find((e) => e.type === "faithfulness")
    expect(faith).toBeDefined()
    if (faith && faith.type === "faithfulness") {
      expect(faith.score).toBeGreaterThanOrEqual(0)
      expect(faith.score).toBeLessThanOrEqual(1)
    }
  })

  it("emits explicit useMock=true even when apiUrl is provided", async () => {
    const events = await collect(
      askOrientiaStream(
        { question: "BUT informatique" },
        { apiUrl: "https://should-not-be-called.example", useMock: true, mockSpeedMs: 1 },
      ),
    )
    expect(events[events.length - 1].type).toBe("done")
  })

  it("respects AbortSignal and stops emission", async () => {
    const controller = new AbortController()
    const generator = askOrientiaStream(
      { question: "Reconversion à 22 ans" },
      { mockSpeedMs: 30, signal: controller.signal },
    )

    let collected = 0
    let aborted = false
    try {
      for await (const _event of generator) {
        collected += 1
        if (collected === 2) controller.abort()
      }
    } catch (error) {
      aborted = (error as Error).name === "AbortError"
    }
    expect(aborted).toBe(true)
  })

  it("token concat reconstructs the seed answer faithfully", async () => {
    const events = await collect(
      askOrientiaStream({ question: "le bac L" }, { mockSpeedMs: 1 }),
    )

    const concat = events
      .filter((e): e is Extract<StreamEvent, { type: "token" }> => e.type === "token")
      .map((e) => e.content)
      .join("")

    expect(concat).toContain("Bac L")
    expect(concat.toLowerCase()).toContain("2021")
  })
})
