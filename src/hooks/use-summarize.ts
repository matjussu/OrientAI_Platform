"use client"

import { useCallback, useRef, useState } from "react"

import {
  type SummarizeInput,
  type SummarizeOutput,
} from "@/lib/booking/schemas"

export type SummarizeStatus = "idle" | "generating" | "success" | "error"

export interface SummarizeError {
  message: string
  code: string
  requestId?: string
}

interface UseSummarizeReturn {
  status: SummarizeStatus
  summary: string | null
  error: SummarizeError | null
  generate: (input: SummarizeInput) => Promise<SummarizeOutput | null>
  reset: () => void
}

/**
 * Génère un résumé de conversation pour conseiller via /api/v1/summarize
 * (Mistral Small via Vercel AI Gateway).
 *
 * Le hook expose `summary` éditable côté UI — l'apprenant peut affiner avant
 * confirmation. `reset()` repart de zéro (utile quand on change de conversation).
 *
 * Annulation : un nouvel appel à `generate()` annule la requête en cours via
 * AbortController, évitant les race conditions sur double-clic ou changement
 * rapide de conversation source.
 */
export function useSummarize(): UseSummarizeReturn {
  const [status, setStatus] = useState<SummarizeStatus>("idle")
  const [summary, setSummary] = useState<string | null>(null)
  const [error, setError] = useState<SummarizeError | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const reset = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
    setStatus("idle")
    setSummary(null)
    setError(null)
  }, [])

  const generate = useCallback(
    async (input: SummarizeInput): Promise<SummarizeOutput | null> => {
      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller

      setStatus("generating")
      setError(null)

      try {
        const response = await fetch("/api/v1/summarize", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(input),
          signal: controller.signal,
        })

        if (!response.ok) {
          const payload = (await response.json().catch(() => ({}))) as {
            error?: string
            code?: string
            request_id?: string
          }
          const summaryError: SummarizeError = {
            message:
              payload.error ?? "Impossible de générer le résumé pour le moment.",
            code: payload.code ?? "INTERNAL",
            requestId: payload.request_id,
          }
          setError(summaryError)
          setStatus("error")
          return null
        }

        const data = (await response.json()) as SummarizeOutput
        setSummary(data.summary)
        setStatus("success")
        return data
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          // Annulation volontaire — pas d'état d'erreur affiché
          return null
        }
        setError({
          message:
            "Connexion impossible avec le service de résumé. Réessayez dans un instant.",
          code: "NETWORK_ERROR",
        })
        setStatus("error")
        return null
      }
    },
    [],
  )

  return { status, summary, error, generate, reset }
}
