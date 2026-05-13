import { beforeEach, describe, expect, it, vi } from "vitest"

import {
  askOrientia,
  OrientiaContractDriftError,
  OrientiaTimeoutError,
  OrientiaUnavailableError,
  OrientiaValidationError,
} from "./orientia-client"
import type { QuestionInput } from "./api/schemas"

const VALID_ANSWER = {
  answer:
    "Parcoursup est la plateforme nationale d'admission post-bac. Le calendrier 2026 court de janvier à juillet.",
  sources: [
    { source: "parcoursup", nom: "Calendrier 2026", annee: "2026" },
    { source: "onisep", nom: "Guide d'orientation" },
  ],
  faithfulness_score: 0.92,
  faithfulness_verdict: "FIDELE",
  latency_ms: 850,
}

const VALID_INPUT: QuestionInput = { question: "Comment fonctionne Parcoursup en 2026 ?" }

const DEFAULT_OPTS = {
  apiUrl: "https://orientia.example.test",
  maxRetries: 2,
  timeoutMs: 200,
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  })
}

describe("askOrientia (orientia-client.ts)", () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it("returns parsed AnswerOutput on 200 success", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse(VALID_ANSWER))

    const result = await askOrientia(VALID_INPUT, { ...DEFAULT_OPTS, fetchImpl })

    expect(result.answer).toBe(VALID_ANSWER.answer)
    expect(result.sources).toHaveLength(2)
    expect(result.faithfulness_score).toBe(0.92)
    expect(result.faithfulness_verdict).toBe("FIDELE")
    expect(fetchImpl).toHaveBeenCalledTimes(1)
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://orientia.example.test/answer",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ "content-type": "application/json" }),
      }),
    )
  })

  it("throws OrientiaTimeoutError when AbortController fires before fetch resolves", async () => {
    // Mock fetch qui ne résout jamais sauf abort signal — simule un upstream lent.
    const fetchImpl = vi.fn().mockImplementation(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(new DOMException("Aborted", "AbortError"))
          })
        }),
    )

    await expect(
      askOrientia(VALID_INPUT, { ...DEFAULT_OPTS, fetchImpl, timeoutMs: 80 }),
    ).rejects.toThrow(OrientiaTimeoutError)

    // Le timeout doit court-circuiter le retry loop (pas de nouvelle tentative
    // après un AbortController fire — sinon on cumule les sec d'attente)
    expect(fetchImpl).toHaveBeenCalledTimes(1)
  })

  it(
    "retries on 5xx then succeeds (3 attempts : 500 → 502 → 200)",
    async () => {
      const fetchImpl = vi
        .fn()
        .mockResolvedValueOnce(new Response("upstream error", { status: 500 }))
        .mockResolvedValueOnce(new Response("bad gateway", { status: 502 }))
        .mockResolvedValueOnce(jsonResponse(VALID_ANSWER))

      const result = await askOrientia(VALID_INPUT, {
        ...DEFAULT_OPTS,
        fetchImpl,
        timeoutMs: 5000,
      })

      expect(result.answer).toBe(VALID_ANSWER.answer)
      expect(fetchImpl).toHaveBeenCalledTimes(3)
    },
    // RETRY_BASE_DELAY_MS hardcodé à 500ms : sleep(500) + sleep(1000) = ~1.5s
    // de retry backoff + 3 fetch quasi-instantanés ≈ 2s worst-case.
    5_000,
  )

  it("throws OrientiaContractDriftError when 200 response shape is invalid", async () => {
    // Shape volontairement cassée : pas de `answer`, pas de `sources` (champs requis).
    const invalidShape = { not_an_answer: "wrong shape", random_field: 42 }
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse(invalidShape))

    await expect(
      askOrientia(VALID_INPUT, { ...DEFAULT_OPTS, fetchImpl }),
    ).rejects.toThrow(OrientiaContractDriftError)

    // Contract drift = pas de retry (semantic error, pas transitoire)
    expect(fetchImpl).toHaveBeenCalledTimes(1)
  })

  it("throws OrientiaUnavailableError on persistent network error (fetch rejects)", async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new TypeError("fetch failed"))

    // maxRetries=0 : 1 seule tentative — garde le test rapide (pas de backoff).
    await expect(
      askOrientia(VALID_INPUT, { ...DEFAULT_OPTS, fetchImpl, maxRetries: 0 }),
    ).rejects.toThrow(OrientiaUnavailableError)

    expect(fetchImpl).toHaveBeenCalledTimes(1)
  })

  // ------------------------------------------------------------------
  // Propagation backend Claudette H1 (422 max_length) + H2 (504 timeout)
  // ------------------------------------------------------------------
  //
  // Tests actifs depuis Fix #4 (ordre Jarvis 2026-05-13-2240). Antérieurement
  // `it.todo` (Fix #3 PR #28) car `orientia-client.ts` mappait TOUTE response
  // non-ok non-5xx en `OrientiaUnavailableError`. Fix #4 a introduit la classe
  // `OrientiaValidationError` + branchements distincts pour 422 (validation,
  // pas retry) et 504 (timeout, distinct du timeout local AbortController,
  // pas retry pour gain ~3.5s latence perçue user).
  //
  // Conséquence UX post-Fix #4 : user voit "trop long" (422 → code
  // VALIDATION_ERROR côté route Hono → 400) ou "OrientIA a mis trop de temps"
  // (504 → code ORIENTIA_TIMEOUT → 504) au lieu d'un générique "indisponible"
  // qui masquait la vraie cause.

  it("propagates 422 from backend as OrientiaValidationError (no retry, exposes body for debug)", async () => {
    const upstreamBody = JSON.stringify({
      detail: "history[].content exceeds max_length 2000 chars",
    })
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(upstreamBody, {
        status: 422,
        headers: { "content-type": "application/json" },
      }),
    )

    await expect(
      askOrientia(VALID_INPUT, { ...DEFAULT_OPTS, fetchImpl }),
    ).rejects.toThrow(OrientiaValidationError)

    // Pas de retry sur 422 (input problem, pas transitoire)
    expect(fetchImpl).toHaveBeenCalledTimes(1)

    // Le body backend brut est exposé sur l'instance pour debug — la route Hono
    // côté serveur le tronque/loggue mais ne le renvoie pas au user (qui voit
    // un message générique "trop long").
    try {
      await askOrientia(VALID_INPUT, {
        ...DEFAULT_OPTS,
        fetchImpl: vi.fn().mockResolvedValue(
          new Response("payload too long detail", { status: 422 }),
        ),
      })
    } catch (error) {
      expect(error).toBeInstanceOf(OrientiaValidationError)
      expect((error as OrientiaValidationError).body).toContain("payload too long")
    }
  })

  it("propagates 504 from backend as OrientiaTimeoutError (no retry, distinct from generic 5xx)", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(new Response("Pipeline budget exceeded", { status: 504 }))

    await expect(
      askOrientia(VALID_INPUT, { ...DEFAULT_OPTS, fetchImpl }),
    ).rejects.toThrow(OrientiaTimeoutError)

    // 504 court-circuite le retry loop (contrairement aux autres 5xx) — gain
    // ~3.5s de latence perçue user vs ancien comportement (retry 500 + 1000 +
    // 2000ms backoff avant de finalement throw Unavailable).
    expect(fetchImpl).toHaveBeenCalledTimes(1)
  })
})
