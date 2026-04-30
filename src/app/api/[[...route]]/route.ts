import { Hono } from "hono"
import { handle } from "hono/vercel"
import { zValidator } from "@hono/zod-validator"

import { QuestionInputSchema } from "@/lib/api/schemas"
import {
  askOrientia,
  OrientiaContractDriftError,
  OrientiaTimeoutError,
  OrientiaUnavailableError,
} from "@/lib/orientia-client"

export const runtime = "nodejs"

const app = new Hono().basePath("/api")

app.get("/health", (c) =>
  c.json({ ok: true, service: "orientai-platform", time: new Date().toISOString() }),
)

app.post(
  "/v1/ask",
  zValidator("json", QuestionInputSchema, (result, c) => {
    if (!result.success) {
      const requestId = crypto.randomUUID()
      const firstIssue = result.error.issues[0]
      return c.json(
        {
          error:
            firstIssue?.message ??
            "Question invalide. Elle doit contenir entre 3 et 500 caractères.",
          code: "VALIDATION_ERROR",
          request_id: requestId,
        },
        400,
      )
    }
  }),
  async (c) => {
    const input = c.req.valid("json")
    const requestId = crypto.randomUUID()
    const apiUrl = process.env.ORIENTIA_API_URL

    if (!apiUrl) {
      console.error(
        JSON.stringify({
          level: "error",
          route: "/api/v1/ask",
          request_id: requestId,
          error: "ORIENTIA_API_URL not configured",
        }),
      )
      return c.json(
        { error: "OrientIA backend not configured", code: "INTERNAL", request_id: requestId },
        500,
      )
    }

    const startedAt = Date.now()

    try {
      const answer = await askOrientia(input, {
        apiUrl,
        apiKey: process.env.ORIENTIA_API_KEY,
      })

      console.info(
        JSON.stringify({
          level: "info",
          route: "/api/v1/ask",
          request_id: requestId,
          latency_ms: Date.now() - startedAt,
          faithfulness_score: answer.faithfulness_score,
          sources_count: answer.sources.length,
        }),
      )

      return c.json(answer)
    } catch (error) {
      const baseLog = {
        level: "error",
        route: "/api/v1/ask",
        request_id: requestId,
        latency_ms: Date.now() - startedAt,
      }

      if (error instanceof OrientiaTimeoutError) {
        console.error(JSON.stringify({ ...baseLog, error_type: "timeout" }))
        return c.json(
          {
            error: "OrientIA a mis trop de temps à répondre. Réessaie dans un instant.",
            code: "ORIENTIA_TIMEOUT",
            request_id: requestId,
          },
          504,
        )
      }

      if (error instanceof OrientiaContractDriftError) {
        console.error(
          JSON.stringify({ ...baseLog, error_type: "contract_drift", issues: error.issues }),
        )
        return c.json(
          {
            error: "Réponse OrientIA inattendue. Cet incident a été noté.",
            code: "CONTRACT_DRIFT",
            request_id: requestId,
          },
          422,
        )
      }

      if (error instanceof OrientiaUnavailableError) {
        console.error(
          JSON.stringify({
            ...baseLog,
            error_type: "unavailable",
            cause: error.cause instanceof Error ? error.cause.message : String(error.cause),
          }),
        )
        return c.json(
          {
            error: "OrientIA est temporairement indisponible. Réessaie dans un instant.",
            code: "ORIENTIA_UNAVAILABLE",
            request_id: requestId,
          },
          502,
        )
      }

      console.error(
        JSON.stringify({
          ...baseLog,
          error_type: "unknown",
          message: error instanceof Error ? error.message : String(error),
        }),
      )
      return c.json(
        { error: "Erreur interne", code: "INTERNAL", request_id: requestId },
        500,
      )
    }
  },
)

export const GET = handle(app)
export const POST = handle(app)
