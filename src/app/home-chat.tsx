"use client"

import { useState } from "react"
import { toast } from "sonner"

import { Conversation } from "@/components/chat/Conversation"
import { EmptyState } from "@/components/chat/EmptyState"
import { MessageInput } from "@/components/chat/MessageInput"
import type { MessageData } from "@/components/chat/Message"
import { useConversations } from "@/contexts/conversations-context"
import type { AnswerOutput, ApiError } from "@/lib/api/schemas"

export function HomeChat() {
  const {
    activeConversation,
    status,
    setStatus,
    appendUserMessage,
    appendAssistantMessage,
    deleteConversation,
  } = useConversations()
  const [draft, setDraft] = useState("")
  const [error, setError] = useState<ApiError | undefined>(undefined)

  const messages: MessageData[] = (activeConversation?.messages ?? []) as MessageData[]
  const isEmpty = messages.length === 0 && status !== "loading"

  const askOrientAI = async (question: string) => {
    appendUserMessage(question)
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
      appendAssistantMessage({
        content: answer.answer,
        sources: answer.sources,
        faithfulness_score: answer.faithfulness_score,
        faithfulness_verdict: answer.faithfulness_verdict,
      })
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
    if (!activeConversation) return
    const lastUser = [...activeConversation.messages].reverse().find((m) => m.role === "user")
    if (!lastUser) return

    if (activeConversation.messages.length === 1) {
      // Only user message, conversation just created — delete it then re-create
      const id = activeConversation.id
      const content = lastUser.content
      deleteConversation(id)
      void askOrientAI(content)
      return
    }

    void askOrientAI(lastUser.content)
  }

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
