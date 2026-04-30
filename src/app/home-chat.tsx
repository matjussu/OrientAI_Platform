"use client"

import { useState } from "react"
import { toast } from "sonner"

import { Conversation } from "@/components/chat/Conversation"
import { EmptyState } from "@/components/chat/EmptyState"
import { MessageInput } from "@/components/chat/MessageInput"
import type { MessageData } from "@/components/chat/Message"
import type { AnswerOutput, ApiError } from "@/lib/api/schemas"

type Status = "idle" | "loading" | "error"

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `id-${Date.now()}`

export function HomeChat() {
  const [draft, setDraft] = useState("")
  const [messages, setMessages] = useState<MessageData[]>([])
  const [status, setStatus] = useState<Status>("idle")
  const [error, setError] = useState<ApiError | undefined>(undefined)

  const askOrientAI = async (question: string) => {
    const userMessage: MessageData = {
      id: newId(),
      role: "user",
      content: question,
      createdAt: new Date().toISOString(),
    }
    setMessages((prev) => [...prev, userMessage])
    setDraft("")
    setStatus("loading")
    setError(undefined)

    try {
      const response = await fetch("/api/v1/ask", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question }),
      })
      const json = (await response.json()) as AnswerOutput | ApiError

      if (!response.ok) {
        const apiError = json as ApiError
        setError(apiError)
        setStatus("error")
        toast.error("OrientAI n'a pas pu répondre", { description: apiError.error })
        return
      }

      const answer = json as AnswerOutput
      const assistantMessage: MessageData = {
        id: newId(),
        role: "assistant",
        content: answer.answer,
        sources: answer.sources,
        faithfulness_score: answer.faithfulness_score,
        faithfulness_verdict: answer.faithfulness_verdict,
        createdAt: new Date().toISOString(),
      }
      setMessages((prev) => [...prev, assistantMessage])
      setStatus("idle")
    } catch (err) {
      const fallback: ApiError = {
        error: "Connexion impossible. Vérifie ta connexion réseau et réessaie.",
        code: "ORIENTIA_UNAVAILABLE",
      }
      setError(fallback)
      setStatus("error")
      toast.error("Erreur réseau", { description: fallback.error })
      console.error("[HomeChat] fetch failure", err)
    }
  }

  const handleRetry = () => {
    const lastUser = [...messages].reverse().find((m) => m.role === "user")
    if (!lastUser) return
    setMessages((prev) => prev.filter((m) => m.id !== lastUser.id))
    void askOrientAI(lastUser.content)
  }

  const isEmpty = messages.length === 0 && status !== "loading"

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex-1 overflow-y-auto">
        {isEmpty ? (
          <EmptyState onSelectSuggestion={setDraft} />
        ) : (
          <Conversation
            messages={messages}
            status={status}
            error={error}
            onRetry={handleRetry}
          />
        )}
      </div>
      <MessageInput
        value={draft}
        onValueChange={setDraft}
        onSubmit={askOrientAI}
        isLoading={status === "loading"}
      />
    </div>
  )
}
