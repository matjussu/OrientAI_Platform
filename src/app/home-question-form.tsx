"use client"

import { useState, useTransition } from "react"

import { QuestionInput } from "@/components/question/QuestionInput"
import type { AnswerOutput, ApiError } from "@/lib/api/schemas"

type SubmitState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "answer"; data: AnswerOutput }
  | { kind: "error"; data: ApiError }

export function HomeQuestionForm() {
  const [state, setState] = useState<SubmitState>({ kind: "idle" })
  const [, startTransition] = useTransition()

  const handleSubmit = (question: string) => {
    setState({ kind: "loading" })
    startTransition(async () => {
      try {
        const response = await fetch("/api/v1/ask", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ question }),
        })
        const json = (await response.json()) as AnswerOutput | ApiError
        if (!response.ok) {
          setState({ kind: "error", data: json as ApiError })
          return
        }
        setState({ kind: "answer", data: json as AnswerOutput })
      } catch (error) {
        setState({
          kind: "error",
          data: {
            error:
              error instanceof Error
                ? "Connexion impossible. Réessaie dans un instant."
                : "Erreur inattendue.",
            code: "ORIENTIA_UNAVAILABLE",
          },
        })
      }
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <QuestionInput onSubmit={handleSubmit} isLoading={state.kind === "loading"} />

      {state.kind === "error" && (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
        >
          <p className="font-medium">Une erreur est survenue.</p>
          <p>{state.data.error}</p>
          {state.data.request_id && (
            <p className="mt-2 font-mono text-xs opacity-70">
              Identifiant technique : {state.data.request_id}
            </p>
          )}
        </div>
      )}

      {state.kind === "answer" && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col gap-3 rounded-md border border-border bg-muted/30 p-4 text-sm"
        >
          <p className="whitespace-pre-wrap text-base text-foreground">{state.data.answer}</p>
          {state.data.sources.length > 0 && (
            <ul className="flex flex-col gap-1 text-xs text-muted-foreground">
              <li className="font-medium text-foreground">Sources :</li>
              {state.data.sources.map((source) => (
                <li key={source.fiche_id}>
                  {source.fiche_nom}{" "}
                  <span className="opacity-60">(score {(source.score * 100).toFixed(0)}%)</span>
                </li>
              ))}
            </ul>
          )}
          {typeof state.data.faithfulness_score === "number" &&
            state.data.faithfulness_score < 0.3 && (
              <p className="text-xs text-amber-700 dark:text-amber-400">
                ⚠️ Cette réponse contient des éléments à vérifier. Recoupe avec ton CIO ou{" "}
                <a
                  href="https://www.onisep.fr"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-2"
                >
                  onisep.fr
                </a>
                .
              </p>
            )}
        </div>
      )}
    </div>
  )
}
