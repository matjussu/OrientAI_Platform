import { AnswerOutputSchema, type AnswerOutput, type QuestionInput } from "@/lib/api/schemas"

export class OrientiaUnavailableError extends Error {
  constructor(cause?: unknown) {
    super("OrientIA backend unavailable")
    this.name = "OrientiaUnavailableError"
    this.cause = cause
  }
}

export class OrientiaTimeoutError extends Error {
  constructor() {
    super("OrientIA backend timed out")
    this.name = "OrientiaTimeoutError"
  }
}

export class OrientiaContractDriftError extends Error {
  constructor(public readonly issues: unknown) {
    super("OrientIA backend response shape unexpected")
    this.name = "OrientiaContractDriftError"
  }
}

/**
 * Levée quand le backend OrientIA refuse explicitement la demande pour cause de
 * validation (HTTP 422). Typique : `history[].content` dépasse `max_length`
 * serveur, ou input mal formaté côté backend. **Pas retryée** — c'est un input
 * problem côté client, pas une indisponibilité transitoire.
 *
 * Le `body` brut backend est exposé pour debug (à tronquer côté UI avant
 * affichage user — il peut contenir des détails serveur Pydantic verbose).
 *
 * Mappée par `route.ts` Hono sur le code `ApiError` Zod `VALIDATION_ERROR`
 * (qui existe déjà dans l'enum, pas de schema migration).
 */
export class OrientiaValidationError extends Error {
  constructor(public readonly body: string) {
    super("OrientIA backend rejected request (validation)")
    this.name = "OrientiaValidationError"
  }
}

interface AskOptions {
  apiUrl: string
  apiKey?: string
  timeoutMs?: number
  maxRetries?: number
  fetchImpl?: typeof fetch
}

const DEFAULT_TIMEOUT_MS = 30_000
const DEFAULT_MAX_RETRIES = 3
const RETRY_BASE_DELAY_MS = 500

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const isRetryable5xx = (status: number) => status >= 500 && status < 600

export async function askOrientia(
  input: QuestionInput,
  options: AskOptions,
): Promise<AnswerOutput> {
  const {
    apiUrl,
    apiKey,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    maxRetries = DEFAULT_MAX_RETRIES,
    fetchImpl = fetch,
  } = options

  const startedAt = Date.now()
  let lastError: unknown
  let timedOut = false

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController()
    const timeoutHandle = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, timeoutMs)

    try {
      const response = await fetchImpl(`${apiUrl.replace(/\/$/, "")}/answer`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(apiKey ? { authorization: `Bearer ${apiKey}` } : {}),
        },
        body: JSON.stringify(input),
        signal: controller.signal,
      })

      clearTimeout(timeoutHandle)

      if (!response.ok) {
        const body = await response.text().catch(() => "")

        // 422 backend = validation rejected (e.g., history.content trop long
        // depuis le bump `max_tokens` côté OrientIA). Pas une indisponibilité,
        // pas de retry — c'est un input problem que la couche UX doit signaler
        // distinctement à l'utilisateur (cf route.ts → code VALIDATION_ERROR).
        if (response.status === 422) {
          throw new OrientiaValidationError(body)
        }

        // 504 backend = timeout côté pipeline OrientIA (RAG + Mistral + judge).
        // Distinct du timeout local AbortController (timedOut flag) — ici le
        // backend a explicitement répondu 504, donc on bypasse le retry 5xx
        // pour signaler clairement le timeout (cf route.ts → ORIENTIA_TIMEOUT).
        // Cohérent décision peer Jarvis 2026-05-13 : réutiliser code Zod existant
        // (pas de schema migration côté ApiErrorSchema).
        if (response.status === 504) {
          throw new OrientiaTimeoutError()
        }

        // Autres 5xx transients → retry exponential backoff (logic existante)
        if (isRetryable5xx(response.status) && attempt < maxRetries) {
          await sleep(RETRY_BASE_DELAY_MS * 2 ** attempt)
          continue
        }

        // Fallback : 4xx non-422 + 5xx épuisés → unavailable (catch-all)
        throw new OrientiaUnavailableError(
          `Upstream HTTP ${response.status}: ${body}`,
        )
      }

      const json: unknown = await response.json()
      const parsed = AnswerOutputSchema.safeParse({
        ...(typeof json === "object" && json !== null ? json : {}),
        latency_ms:
          typeof (json as { latency_ms?: number })?.latency_ms === "number"
            ? (json as { latency_ms: number }).latency_ms
            : Date.now() - startedAt,
      })

      if (!parsed.success) {
        throw new OrientiaContractDriftError(parsed.error.issues)
      }

      return parsed.data
    } catch (error) {
      clearTimeout(timeoutHandle)
      lastError = error

      if (timedOut) {
        throw new OrientiaTimeoutError()
      }

      if (
        error instanceof OrientiaContractDriftError ||
        error instanceof OrientiaTimeoutError ||
        error instanceof OrientiaValidationError
      ) {
        throw error
      }

      if (attempt < maxRetries) {
        await sleep(RETRY_BASE_DELAY_MS * 2 ** attempt)
        continue
      }
    }
  }

  throw new OrientiaUnavailableError(lastError)
}
