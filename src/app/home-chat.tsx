"use client"

import { useState } from "react"
import { toast } from "sonner"

import { EmptyState } from "@/components/chat/EmptyState"
import { MessageInput } from "@/components/chat/MessageInput"

export function HomeChat() {
  const [draft, setDraft] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (question: string) => {
    setIsLoading(true)
    // Story 3 — vraie logique conversation + appel /api/v1/ask
    toast.info("Réponse OrientAI à venir Story 3", {
      description: question.length > 80 ? `${question.slice(0, 80)}…` : question,
    })
    setTimeout(() => {
      setIsLoading(false)
      setDraft("")
    }, 600)
  }

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex-1 overflow-y-auto">
        <EmptyState onSelectSuggestion={setDraft} />
      </div>
      <MessageInput
        value={draft}
        onValueChange={setDraft}
        onSubmit={handleSubmit}
        isLoading={isLoading}
      />
    </div>
  )
}
