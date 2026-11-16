/**
 * Client streaming OrientAI — consume un endpoint SSE `/answer/stream`
 * (à venir Sprint 12 Axe 2 côté Claudette) ou émet un stream mock depuis
 * les seeds locaux quand le backend n'est pas exposé.
 *
 * Design contract-driven : le format des événements suit `StreamEventSchema`,
 * le frontend pourra basculer mock → real sans modifier le consumer
 * `home-chat.tsx`.
 *
 * Usage :
 * ```ts
 * for await (const event of askOrientiaStream({ question }, options)) {
 *   if (event.type === "token") setText(prev => prev + event.content)
 *   if (event.type === "sources") setSources(event.sources)
 *   ...
 * }
 * ```
 */

import { StreamEventSchema, type QuestionInput, type StreamEvent } from "@/lib/api/schemas"
import { findSeedForQuestion } from "@/lib/api/seed/answers"

interface StreamOptions {
  /**
   * URL backend OrientAI. Si absent ou égal à "mock" → utilise mockStream.
   * Pattern : le client appelle directement le FastAPI OrientIA via cette URL.
   * Suffixé automatiquement par `/answer/stream` dans `realSSEStream`.
   */
  apiUrl?: string
  /**
   * URL endpoint SSE complet (relative ou absolue) — bypass la construction
   * automatique `apiUrl + /answer/stream`. Cas d'usage : appeler la route
   * Hono côté plateforme (e.g. `/api/v1/ask/stream`) qui proxy l'upstream
   * FastAPI. Force le mode "real" si défini (skip mock fallback).
   */
  endpointUrl?: string
  /** API key Bearer (forwardée si présente) */
  apiKey?: string
  /** Force mock mode même si apiUrl/endpointUrl est défini (utile tests / démo) */
  useMock?: boolean
  /** Timeout total en ms (défaut 60s, plus large que non-streaming car SSE long) */
  timeoutMs?: number
  /** AbortSignal externe (pour cancel from React on unmount) */
  signal?: AbortSignal
  /** Vitesse mock : ms par caractère (défaut 18 ≈ 55 char/s) */
  mockSpeedMs?: number
  /** Override fetch (testabilité) */
  fetchImpl?: typeof fetch
}

const DEFAULT_TIMEOUT_MS = 60_000
const DEFAULT_MOCK_SPEED = 18

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort)
      resolve()
    }, ms)
    const onAbort = () => {
      clearTimeout(timer)
      reject(new DOMException("Aborted", "AbortError"))
    }
    signal?.addEventListener("abort", onAbort, { once: true })
  })

/**
 * Génère un stream mock depuis les seeds locaux.
 * Émet : sources → N×token → faithfulness → done.
 *
 * **Ordre aligné sur la doc `docs/integration/02-http-contract.md:255`** (source
 * de vérité explicite — backend Claudette suit la même).
 *
 * Rationale UX du ordering `sources` AVANT `tokens` :
 * - Les sources retrievées par le RAG sont disponibles AVANT que Mistral commence
 *   à générer du texte (étape retrieve termine côté backend avant l'étape generate).
 *   Les exposer immédiatement = user voit ce qui va alimenter la réponse pendant
 *   que les tokens streament en parallèle.
 * - UX cohérence : cards sources visibles dès le début du stream plutôt qu'après.
 *   Réduit l'anxiété ("d'où vient cette info ?") en parallèle de la lecture.
 *
 * Précédente version émettait tokens AVANT sources — mismatch doc + Claudette
 * détecté par cross-check Pattern #4 Jarvis 2026-05-13 22:58 CEST.
 */
export async function* mockStream(
  input: QuestionInput,
  speedMs = DEFAULT_MOCK_SPEED,
  signal?: AbortSignal,
): AsyncGenerator<StreamEvent, void, undefined> {
  const seed = findSeedForQuestion(input.question)
  const startedAt = Date.now()

  // Petit délai initial pour mimer la latence d'embedding + retrieve
  await sleep(180, signal)

  // Sources émises EN PREMIER (post-retrieve, pre-generate) — alignement doc.
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError")
  yield { type: "sources", sources: [...seed.sources] }

  // Petit délai entre retrieve done et début generate (perçu naturel)
  await sleep(120, signal)

  // Stream tokens par mots (plus naturel que char-by-char pour les longs textes)
  const tokens = chunkIntoTokens(seed.answer)
  for (const token of tokens) {
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError")
    yield { type: "token", content: token }
    await sleep(speedMs, signal)
  }

  // Faithfulness (calculé par le judge post-generate)
  if (typeof seed.faithfulness_score === "number") {
    await sleep(60, signal)
    yield {
      type: "faithfulness",
      score: seed.faithfulness_score,
      ...(seed.faithfulness_verdict ? { verdict: seed.faithfulness_verdict } : {}),
    }
  }

  // Done
  yield { type: "done", latency_ms: Date.now() - startedAt }
}

/**
 * Découpe une réponse en "tokens" pour le streaming mock.
 * Stratégie : split par mot + ponctuation, conservant les espaces.
 * Pour un effet plus humain qu'un split char-by-char.
 */
function chunkIntoTokens(text: string): string[] {
  const tokens: string[] = []
  let i = 0
  while (i < text.length) {
    // Bloc de whitespace (préserve newlines)
    if (/\s/.test(text[i])) {
      let j = i
      while (j < text.length && /\s/.test(text[j])) j++
      tokens.push(text.slice(i, j))
      i = j
      continue
    }
    // Bloc de mot/ponctuation
    let j = i
    while (j < text.length && !/\s/.test(text[j])) j++
    tokens.push(text.slice(i, j))
    i = j
  }
  return tokens
}

/**
 * Parse un buffer SSE et retourne les événements complets + le reste du buffer.
 * Format SSE : lignes `event:` / `data:` séparées par double newline.
 */
function parseSSEChunks(buffer: string): { events: string[]; remaining: string } {
  const events: string[] = []
  let lastSplit = 0

  for (let i = 0; i < buffer.length - 1; i++) {
    if (buffer[i] === "\n" && buffer[i + 1] === "\n") {
      events.push(buffer.slice(lastSplit, i))
      lastSplit = i + 2
      i += 1
    }
  }

  return {
    events,
    remaining: buffer.slice(lastSplit),
  }
}

/**
 * Extrait le payload `data:` d'un événement SSE et le parse en JSON.
 * Retourne null si l'événement n'a pas de data (heartbeat) ou JSON invalide.
 */
function extractEventPayload(rawEvent: string): unknown | null {
  const dataLines = rawEvent
    .split("\n")
    .filter((l) => l.startsWith("data:"))
    .map((l) => l.slice(5).trim())

  if (dataLines.length === 0) return null
  const dataStr = dataLines.join("\n")
  if (!dataStr || dataStr === "[DONE]") return null

  try {
    return JSON.parse(dataStr)
  } catch {
    return null
  }
}

/**
 * Stream réel depuis le backend OrientAI via SSE.
 *
 * Deux modes :
 * - `endpointUrl` défini → POST directement vers cette URL (usage côté plateforme :
 *   route Hono `/api/v1/ask/stream` qui proxy l'upstream FastAPI)
 * - `apiUrl` défini → POST `${apiUrl}/answer/stream` (usage direct backend FastAPI,
 *   bypass plateforme — rare, plutôt pour tests intégration server-to-server)
 *
 * Contrat attendu : réponse `text/event-stream` avec événements
 * `data: {<StreamEvent JSON>}\n\n` matchant `StreamEventSchema` discriminated union.
 */
export async function* realSSEStream(
  input: QuestionInput,
  options: StreamOptions,
): AsyncGenerator<StreamEvent, void, undefined> {
  const {
    apiUrl,
    endpointUrl,
    apiKey,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    signal,
    fetchImpl = fetch,
  } = options

  // endpointUrl prend priorité sur apiUrl (cas plateforme via Hono).
  const resolvedUrl = endpointUrl ?? (apiUrl ? `${apiUrl.replace(/\/$/, "")}/answer/stream` : null)

  if (!resolvedUrl) {
    throw new Error("realSSEStream: either endpointUrl or apiUrl is required")
  }

  const controller = new AbortController()
  // Distingue l'expiration du délai d'un Stop de l'élève : les deux passent par abort(), mais l'expiration doit
  // s'afficher comme une erreur (avant : traitée en silence comme un Stop, OrientIA docs/prod/mesures/front_2026-09-28.md).
  let delaiExpire = false
  const timeoutId = setTimeout(() => {
    delaiExpire = true
    controller.abort()
  }, timeoutMs)
  const externalAbortHandler = () => controller.abort()
  signal?.addEventListener("abort", externalAbortHandler, { once: true })

  try {
    const response = await fetchImpl(resolvedUrl, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "text/event-stream",
        ...(apiKey ? { authorization: `Bearer ${apiKey}` } : {}),
      },
      body: JSON.stringify(input),
      signal: controller.signal,
    })

    if (!response.ok) {
      // La route Hono /api/v1/ask/stream renvoie un JSON `ApiError` (pas du SSE)
      // sur erreur pre-stream (4xx/5xx) — typiquement 400 VALIDATION_ERROR
      // (H1 max_length Claudette), 504 ORIENTIA_TIMEOUT (H2 timeout), 502
      // ORIENTIA_UNAVAILABLE (upstream down), 429 RATE_LIMITED, etc.
      //
      // On parse le body et on yield un `type: "error"` event avec le code Zod
      // approprié plutôt que de throw une `Error` générique — sinon le consumer
      // côté home-chat catch tomberait dans le fallback ORIENTIA_UNAVAILABLE
      // générique et perdrait la sémantique mappée par Fix #4 (PR #29 mergée).
      //
      // Fallback gracieux si JSON malformé ou body absent : on émet quand même
      // un event error pour que le consumer puisse afficher une UX cohérente.
      let errorPayload: { error: string; code: string; request_id?: string; compte?: boolean | null } | null = null
      try {
        const json: unknown = await response.json()
        if (
          typeof json === "object" &&
          json !== null &&
          typeof (json as Record<string, unknown>).error === "string" &&
          typeof (json as Record<string, unknown>).code === "string"
        ) {
          const requestId = (json as Record<string, unknown>).request_id
          const compte = (json as Record<string, unknown>).compte
          errorPayload = {
            error: (json as { error: string }).error,
            code: (json as { code: string }).code,
            ...(typeof requestId === "string" ? { request_id: requestId } : {}),
            // Contrat de reprise, 6.1 : la ligne « introuvable » ne dit « ne compte pas » que si c'est vrai.
            ...(typeof compte === "boolean" || compte === null ? { compte } : {}),
          }
        }
      } catch {
        // Parse JSON failed (body vide, malformé, ou pas JSON) — fallback générique
      }
      yield {
        type: "error",
        error: errorPayload?.error ?? `OrientAI streaming HTTP ${response.status}`,
        code: errorPayload?.code ?? "ORIENTIA_UNAVAILABLE",
        ...(errorPayload?.request_id ? { request_id: errorPayload.request_id } : {}),
        ...(errorPayload && "compte" in errorPayload ? { compte: errorPayload.compte } : {}),
      }
      return
    }
    if (!response.body) {
      yield {
        type: "error",
        error: "OrientAI streaming response has no body",
        code: "ORIENTIA_UNAVAILABLE",
      }
      return
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ""

    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })

      const { events, remaining } = parseSSEChunks(buffer)
      buffer = remaining

      for (const rawEvent of events) {
        const payload = extractEventPayload(rawEvent)
        if (!payload) continue
        const parsed = StreamEventSchema.safeParse(payload)
        // Forward-compat (ordre 1738) : une frame qui ne matche AUCUNE variante du
        // discriminatedUnion (ex. un `structured` émis par un backend plus récent
        // que ce front) est silencieusement SKIPPÉE — pas de yield, pas d'event
        // `error`. Garantit qu'un désync back/front ne casse jamais le stream
        // (le rendu retombe sur le markdown plat). NE PAS throw sur frame inconnue.
        if (parsed.success) {
          yield parsed.data
          if (parsed.data.type === "done" || parsed.data.type === "error") return
        }
      }
    }
  } catch (err) {
    if (delaiExpire && err instanceof DOMException && err.name === "AbortError") {
      yield {
        type: "error",
        error: `Claire n'a pas répondu en ${Math.round(timeoutMs / 1000)} secondes. Réessaie dans un instant.`,
        code: "ORIENTIA_TIMEOUT",
      }
      return
    }
    throw err
  } finally {
    clearTimeout(timeoutId)
    signal?.removeEventListener("abort", externalAbortHandler)
  }
}

/**
 * Point d'entrée principal — bascule automatiquement entre mock et real selon
 * la disponibilité de `apiUrl`.
 *
 * Le consumer (`home-chat.tsx`) n'a pas à se soucier du mode : il itère le
 * stream et applique les événements à l'état React.
 */
export async function* askOrientiaStream(
  input: QuestionInput,
  options: StreamOptions = {},
): AsyncGenerator<StreamEvent, void, undefined> {
  const { apiUrl, endpointUrl, useMock = false, signal, mockSpeedMs } = options
  // Mock si : (a) useMock explicit, (b) aucune URL fournie, (c) apiUrl sentinel "mock"
  const shouldMock =
    useMock || (apiUrl === undefined && endpointUrl === undefined) || apiUrl === "mock"

  if (shouldMock) {
    yield* mockStream(input, mockSpeedMs, signal)
    return
  }

  yield* realSSEStream(input, options)
}
