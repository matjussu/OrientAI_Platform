"use client"

import { useState } from "react"
import { motion } from "motion/react"
import { toast } from "sonner"

import { Conversation } from "@/components/chat/Conversation"
import { EmptyStateHero, EmptyStatePrompts } from "@/components/chat/EmptyState"
import { MessageInput } from "@/components/chat/MessageInput"
import type { MessageData } from "@/components/chat/Message"
import { useConversations } from "@/contexts/conversations-context"
import { useProfile } from "@/contexts/profile-context"
import { useA11yPrefs } from "@/hooks/use-a11y-prefs"
import type { AnswerOutput, ApiError } from "@/lib/api/schemas"

/**
 * Entry animation MessageInput — alignée Hero + PromptCard + booking-enter.
 * duration 0.6s · ease easeOutExpo · y 8 · blur 4px → 0 · delay 70ms (entre Hero et cards).
 */
const MESSAGE_INPUT_REVEAL = {
  initial: { opacity: 0, y: 8, filter: "blur(4px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  transition: { duration: 0.6, delay: 0.07, ease: [0.16, 1, 0.3, 1] as const },
}

export function HomeChat() {
  const {
    activeConversation,
    status,
    setStatus,
    appendUserMessage,
    appendAssistantMessage,
    deleteConversation,
  } = useConversations()
  const { prefs } = useA11yPrefs()
  const { profile } = useProfile()

  const [draft, setDraft] = useState("")
  const [error, setError] = useState<ApiError | undefined>(undefined)

  // Track UNIQUEMENT l'ID du dernier message assistant créé pendant cette
  // session de page (entre 2 mounts de HomeChat). Quand l'utilisateur navigue
  // ailleurs et revient, le composant remount, freshAssistantId revient à
  // null → aucun message ancien ne joue le typewriter. C'est plus robuste
  // que de comparer createdAt vs mountedAt (timestamps proches au ms = fragile).
  const [freshAssistantId, setFreshAssistantId] = useState<string | null>(null)

  const messages: MessageData[] = (activeConversation?.messages ?? []) as MessageData[]
  const isEmpty = messages.length === 0 && status !== "loading"

  const askOrientAI = async (question: string) => {
    // Capture l'historique AVANT d'ajouter la nouvelle question pour éviter
    // de la dupliquer (sinon `question` ET `history[last]` seraient identiques).
    // Cap à 6 messages : aligné avec le `max_length=6` du backend FastAPI
    // (anti prompt-injection, cf src/api/schemas.py côté OrientIA).
    const historyPayload = messages
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }))

    appendUserMessage(question)
    setDraft("")
    setStatus("loading")
    setError(undefined)

    try {
      const response = await fetch("/api/v1/ask", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          question,
          audience: profile?.audience,
          ...(historyPayload.length > 0 ? { history: historyPayload } : {}),
        }),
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
      const newId = appendAssistantMessage({
        content: answer.answer,
        sources: answer.sources,
        faithfulness_score: answer.faithfulness_score,
        faithfulness_verdict: answer.faithfulness_verdict,
      })
      if (newId) setFreshAssistantId(newId)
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
      const id = activeConversation.id
      const content = lastUser.content
      deleteConversation(id)
      void askOrientAI(content)
      return
    }

    void askOrientAI(lastUser.content)
  }

  if (isEmpty) {
    return (
      <div className="flex flex-1 flex-col px-6 py-10 sm:py-14">
        <div className="mx-auto flex w-full max-w-[880px] flex-col gap-7">
          <EmptyStateHero />
          <motion.div {...MESSAGE_INPUT_REVEAL}>
            <MessageInput
              value={draft}
              onValueChange={setDraft}
              onSubmit={askOrientAI}
              isLoading={false}
              sticky={false}
              impact
              placeholder="Posez votre question à OrientAI…"
              className="max-w-[880px]"
            />
          </motion.div>
          <EmptyStatePrompts onSelectSuggestion={setDraft} />
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex-1 overflow-y-auto">
        <Conversation
          messages={messages}
          status={status}
          error={error}
          onRetry={handleRetry}
          freshAssistantId={freshAssistantId}
          streamingDisabled={prefs.streamingDisabled}
          voiceOutput={prefs.voiceOutput}
        />
      </div>
      <MessageInput
        value={draft}
        onValueChange={setDraft}
        onSubmit={askOrientAI}
        isLoading={status === "loading"}
        sticky
      />
    </div>
  )
}
