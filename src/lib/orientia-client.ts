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
        if (isRetryable5xx(response.status) && attempt < maxRetries) {
          await sleep(RETRY_BASE_DELAY_MS * 2 ** attempt)
          continue
        }
        throw new OrientiaUnavailableError(
          `Upstream HTTP ${response.status}: ${await response.text().catch(() => "")}`,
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
        error instanceof OrientiaTimeoutError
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
