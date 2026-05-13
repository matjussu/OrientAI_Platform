import { beforeEach, describe, expect, it, vi } from "vitest"

import {
  askOrientia,
  OrientiaContractDriftError,
  OrientiaTimeoutError,
  OrientiaUnavailableError,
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
  // Cross-issue (Fix #4 dispatch séparé) — propagation backend Claudette
  // ------------------------------------------------------------------
  //
  // L'audit dynamique de Fix #3 a révélé que `orientia-client.ts` map TOUTE
  // réponse non-ok et non-5xx en `OrientiaUnavailableError` (cf branche `if
  // (!response.ok)` ligne 77-85). Conséquence pour les fix backend Claudette :
  //
  // - **H1 (422 max_length)** : Claudette retournera 422 si une `history[].content`
  //   dépasse la limite serveur. Notre client le mappe sur `OrientiaUnavailableError`
  //   → la route Hono renvoie 502 `ORIENTIA_UNAVAILABLE` au lieu d'un code
  //   `VALIDATION_ERROR` qui correspondrait à la réalité (problème d'input,
  //   pas d'indisponibilité). User voit "OrientIA temporairement indisponible"
  //   au lieu de "Ta question/historique est trop long" → expérience trompeuse.
  //
  // - **H2 (504 timeout backend)** : Claudette retournera 504 si le pipeline RAG
  //   dépasse son budget temps interne (décision Jarvis 2026-05-13 = réutiliser
  //   le code Zod existant `ORIENTIA_TIMEOUT`). Notre client traite 504 comme
  //   un 5xx retryable → retry 3× puis throw `OrientiaUnavailableError`. La
  //   route Hono renvoie alors 502 au lieu de 504. User voit "indisponible"
  //   au lieu de "OrientIA a mis trop de temps".
  //
  // Ces 2 tests restent `it.todo` jusqu'à ce que Fix #4 (cross-issue dispatché
  // séparément) modifie `orientia-client.ts` pour distinguer 422 / 504 du cas
  // général. Quand Fix #4 land, remplacer `it.todo` par `it` + l'assertion
  // appropriée (probablement un nouveau type d'erreur `OrientiaValidationError`
  // côté 422 + re-route 504 vers `OrientiaTimeoutError` existant côté H2).
  //
  // Ref : order-cross-issue 2026-05-13 (Frontia → Jarvis) suite Fix #3 brief
  // 2026-05-13-2226-frontia-fix-opportunites-structurelles.

  it.todo(
    "propagates 422 from backend as validation-mappable error (cross-issue Fix #4 H1 propagation)",
  )
  it.todo(
    "propagates 504 from backend as OrientiaTimeoutError (cross-issue Fix #4 H2 propagation)",
  )
})
