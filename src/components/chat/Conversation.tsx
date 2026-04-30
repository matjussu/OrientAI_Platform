"use client"

import { useEffect, useRef } from "react"
import { Loader2, RotateCcw } from "lucide-react"

import { Button } from "@/components/ui/button"
import type { ApiError } from "@/lib/api/schemas"

import { Message, type MessageData } from "./Message"

interface ConversationProps {
  messages: MessageData[]
  status: "idle" | "loading" | "error"
  error?: ApiError
  onRetry?: () => void
}

export function Conversation({ messages, status, error, onRetry }: ConversationProps) {
  const bottomRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" })
  }, [messages.length, status])

  return (
    <section
      aria-label="Conversation avec OrientAI"
      aria-live="polite"
      className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8 sm:py-10"
    >
      {messages.map((message) => (
        <Message key={message.id} message={message} />
      ))}

      {status === "loading" && (
        <div
          role="status"
          aria-label="OrientAI réfléchit"
          className="flex items-center gap-3 self-start rounded-full border border-primary/15 bg-secondary/30 px-4 py-2 text-sm text-muted-foreground"
        >
          <Loader2 aria-hidden="true" className="size-4 animate-spin text-primary" />
          OrientAI consulte ses sources…
        </div>
      )}

      {status === "error" && error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
        >
          <div className="flex flex-col gap-1">
            <p className="font-medium">Une erreur est survenue.</p>
            <p>{error.error}</p>
            {error.request_id && (
              <p className="font-mono text-xs opacity-70">
                Identifiant technique : {error.request_id}
              </p>
            )}
          </div>
          {onRetry && (
            <div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onRetry}
                className="gap-2 border-destructive/30 text-destructive hover:bg-destructive/10"
              >
                <RotateCcw aria-hidden="true" className="size-3.5" />
                Réessayer
              </Button>
            </div>
          )}
        </div>
      )}

      <div ref={bottomRef} aria-hidden="true" />
    </section>
  )
}
