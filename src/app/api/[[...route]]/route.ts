import { gateway } from "@ai-sdk/gateway"
import { generateText } from "ai"
import { Hono } from "hono"
import { handle } from "hono/vercel"
import { zValidator } from "@hono/zod-validator"

import { QuestionInputSchema } from "@/lib/api/schemas"
import {
  askOrientia,
  OrientiaContractDriftError,
  OrientiaTimeoutError,
  OrientiaUnavailableError,
  OrientiaValidationError,
} from "@/lib/orientia-client"
import {
  COUNSELOR_SUMMARY_SYSTEM_PROMPT,
  formatConversationForSummary,
} from "@/lib/booking/prompts"
import { SummarizeInputSchema } from "@/lib/booking/schemas"

export const runtime = "nodejs"

const app = new Hono().basePath("/api")

app.get("/health", (c) =>
  c.json({ ok: true, service: "orientai-platform", time: new Date().toISOString() }),
)

/**
 * POST /api/v1/falc-rewrite — RGAA niveau 2 actionnable, FALC (Facile à Lire et à
 * Comprendre). Stub volontairement explicite : la reformulation automatique
 * d'une réponse OrientIA en FALC nécessite un LLM dédié coordonné avec le
 * pipeline OrientIA (Claudette, Sprint 14). Retourner 503 + Retry-After permet
 * au frontend de tester la chaîne contractuelle dès maintenant et de remplacer
 * le payload par l'appel réel sans changement côté UI.
 */
app.post("/v1/falc-rewrite", (c) => {
  c.header("Retry-After", "1209600") // ~14 jours, cible Sprint 14
  return c.json(
    {
      error:
        "La reformulation FALC automatique n'est pas encore disponible. Endpoint prévu Sprint 14 (coordination backend OrientIA).",
      code: "FALC_NOT_YET_AVAILABLE",
      sprint_target: "S14",
    },
    503,
  )
})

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

      if (error instanceof OrientiaValidationError) {
        // body backend tronqué : il peut contenir des détails Pydantic verbose
        // qu'on ne veut ni leak intégralement aux logs ni renvoyer à l'utilisateur.
        // 500 chars suffisent pour debug, le user-facing reste un message générique.
        console.error(
          JSON.stringify({
            ...baseLog,
            error_type: "validation_upstream",
            body: error.body.slice(0, 500),
          }),
        )
        return c.json(
          {
            error:
              "OrientIA n'a pas pu traiter cette demande : ta question ou l'historique est trop long. Réessaie avec une question plus courte.",
            code: "VALIDATION_ERROR",
            request_id: requestId,
          },
          400,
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

/**
 * POST /api/v1/summarize — résumé d'une conversation OrientAI à destination
 * d'un conseiller d'orientation, généré par Mistral Small via Vercel AI Gateway.
 *
 * Pattern : le client envoie les messages depuis localStorage (les conversations
 * ne sont pas en DB). On limite à 20 messages × 8000 caractères pour borner les
 * coûts gateway. Anti-hallu : prompt système strict, temperature 0.2.
 */
const SUMMARIZE_TIMEOUT_MS = 20_000
const SUMMARIZE_MODEL = "mistral/mistral-small-latest"

app.post(
  "/v1/summarize",
  zValidator("json", SummarizeInputSchema, (result, c) => {
    if (!result.success) {
      const requestId = crypto.randomUUID()
      const firstIssue = result.error.issues[0]
      return c.json(
        {
          error: firstIssue?.message ?? "Conversation invalide.",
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
    const startedAt = Date.now()

    if (!process.env.AI_GATEWAY_API_KEY) {
      console.error(
        JSON.stringify({
          level: "error",
          route: "/api/v1/summarize",
          request_id: requestId,
          error: "AI_GATEWAY_API_KEY not configured",
        }),
      )
      return c.json(
        {
          error: "Service de résumé non configuré.",
          code: "INTERNAL",
          request_id: requestId,
        },
        500,
      )
    }

    try {
      const result = await Promise.race([
        generateText({
          model: gateway(SUMMARIZE_MODEL),
          system: COUNSELOR_SUMMARY_SYSTEM_PROMPT,
          prompt: formatConversationForSummary(input.messages),
          temperature: 0.2,
          maxOutputTokens: 350,
        }),
        new Promise<never>((_, reject) =>
          setTimeout(
            () => reject(new Error("GATEWAY_TIMEOUT")),
            SUMMARIZE_TIMEOUT_MS,
          ),
        ),
      ])

      const summary = result.text.trim()

      if (summary.length < 20) {
        console.error(
          JSON.stringify({
            level: "error",
            route: "/api/v1/summarize",
            request_id: requestId,
            error: "summary_too_short",
            length: summary.length,
          }),
        )
        return c.json(
          {
            error: "Résumé invalide. Réessayez ou décrivez votre sujet à la main.",
            code: "INTERNAL",
            request_id: requestId,
          },
          502,
        )
      }

      const latency = Date.now() - startedAt
      console.info(
        JSON.stringify({
          level: "info",
          route: "/api/v1/summarize",
          request_id: requestId,
          latency_ms: latency,
          model: SUMMARIZE_MODEL,
          tokens_used: result.usage?.totalTokens,
          input_messages: input.messages.length,
        }),
      )

      return c.json({
        summary,
        model: SUMMARIZE_MODEL,
        latency_ms: latency,
        tokens_used: result.usage?.totalTokens,
      })
    } catch (error) {
      const latency = Date.now() - startedAt
      const message = error instanceof Error ? error.message : String(error)

      if (message === "GATEWAY_TIMEOUT") {
        console.error(
          JSON.stringify({
            level: "error",
            route: "/api/v1/summarize",
            request_id: requestId,
            latency_ms: latency,
            error_type: "timeout",
          }),
        )
        return c.json(
          {
            error: "Le résumé a mis trop de temps. Réessayez dans un instant.",
            code: "GATEWAY_TIMEOUT",
            request_id: requestId,
          },
          504,
        )
      }

      console.error(
        JSON.stringify({
          level: "error",
          route: "/api/v1/summarize",
          request_id: requestId,
          latency_ms: latency,
          error_type: "gateway_error",
          message,
        }),
      )
      return c.json(
        {
          error: "Le service de résumé est temporairement indisponible.",
          code: "GATEWAY_UNAVAILABLE",
          request_id: requestId,
        },
        502,
      )
    }
  },
)

export const GET = handle(app)
export const POST = handle(app)
