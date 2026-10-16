import { describe, expect, it, vi } from "vitest"

import { askOrientiaStream } from "./orientia-stream-client"
import { StreamEventSchema, type StreamEvent } from "@/lib/api/schemas"
import { NARRATIVE_MOCKS } from "@/lib/api/__fixtures__/narrative-mock"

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

describe("realSSEStream — error mapping HTTP → SSE error event", () => {
  it("yields a type:error event with backend code when route returns 400 ApiError JSON body", async () => {
    // Simule la response Hono `/api/v1/ask/stream` quand le backend OrientIA a
    // renvoyé 422 max_length → route mappe 400 VALIDATION_ERROR (cf route.ts).
    // realSSEStream doit parse le JSON body et yield un type:error event avec
    // le code Zod, PAS throw une Error générique (qui casserait Fix #4 propagation).
    const apiErrorBody = JSON.stringify({
      error:
        "OrientIA n'a pas pu traiter cette demande : ta question ou l'historique est trop long.",
      code: "VALIDATION_ERROR",
      request_id: "test-req-123",
    })
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(apiErrorBody, {
        status: 400,
        headers: { "content-type": "application/json" },
      }),
    )

    const events: StreamEvent[] = []
    for await (const event of askOrientiaStream(
      { question: "Question test mapping erreur HTTP" },
      { endpointUrl: "https://orientia.example.test/api/v1/ask/stream", fetchImpl },
    )) {
      events.push(event)
    }

    expect(events).toHaveLength(1)
    expect(events[0]).toMatchObject({
      type: "error",
      code: "VALIDATION_ERROR",
    })
    if (events[0].type === "error") {
      expect(events[0].error).toContain("ta question ou l'historique est trop long")
      // request_id préservé bout-en-bout pour affichage UI "Identifiant technique : ..."
      expect(events[0].request_id).toBe("test-req-123")
    }
  })

  it("yields a fallback error event when route returns 500 with non-JSON body", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response("Internal Server Error plain text", { status: 500 }),
    )

    const events: StreamEvent[] = []
    for await (const event of askOrientiaStream(
      { question: "Question test fallback HTTP" },
      { endpointUrl: "https://orientia.example.test/api/v1/ask/stream", fetchImpl },
    )) {
      events.push(event)
    }

    expect(events).toHaveLength(1)
    expect(events[0]).toMatchObject({
      type: "error",
      code: "ORIENTIA_UNAVAILABLE", // fallback
    })
    if (events[0].type === "error") {
      expect(events[0].error).toContain("HTTP 500")
    }
  })
})

describe("realSSEStream — structured frame (câblage live 1738) + forward-compat", () => {
  const sse = (events: object[]) =>
    events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join("")

  it("yields the structured event and SKIPS unknown frames (forward-compat)", async () => {
    const body = sse([
      { type: "sources", sources: [] },
      { type: "token", content: "Bonjour" },
      { type: "structured", structured: NARRATIVE_MOCKS.trajectoire },
      { type: "future_unknown_frame", whatever: 1 }, // doit être SKIPPÉE, jamais crash
      { type: "done", latency_ms: 12 },
    ])
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(body, { status: 200, headers: { "content-type": "text/event-stream" } }),
    )

    const events: StreamEvent[] = []
    for await (const event of askOrientiaStream(
      { question: "Je suis en L2 de droit, je veux basculer vers la data" },
      { endpointUrl: "https://orientia.example.test/api/v1/ask/stream", fetchImpl },
    )) {
      events.push(event)
    }

    const structured = events.find((e) => e.type === "structured")
    expect(structured).toBeDefined()
    if (structured && structured.type === "structured") {
      expect(structured.structured.format).toBe("trajectoire")
      expect(structured.structured.blocks.length).toBeGreaterThan(0)
    }
    // la frame inconnue n'apparaît jamais dans la sortie (skippée silencieusement)
    expect(events.some((e) => (e as { type: string }).type === "future_unknown_frame")).toBe(false)
    expect(events.at(-1)?.type).toBe("done")
  })

  it("StreamEventSchema accepts a structured frame and rejects an unknown type", () => {
    expect(
      StreamEventSchema.safeParse({
        type: "structured",
        structured: NARRATIVE_MOCKS.comparaison,
      }).success,
    ).toBe(true)
    expect(StreamEventSchema.safeParse({ type: "nope" }).success).toBe(false)
  })
})
