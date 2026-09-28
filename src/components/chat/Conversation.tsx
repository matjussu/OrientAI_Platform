"use client"

import { useEffect, useRef } from "react"
import { AnimatePresence, motion } from "motion/react"
import { RotateCcw } from "lucide-react"

import { Button } from "@/components/ui/button"
import type { ApiError } from "@/lib/api/schemas"

import { Message, type MessageData } from "./Message"
import { ThinkingLoader } from "./ThinkingLoader"

interface ConversationProps {
  messages: MessageData[]
  status: "idle" | "loading" | "error"
  error?: ApiError
  onRetry?: () => void
  /** ID du dernier message assistant ajouté en session courante (typewriter ON
   * uniquement pour ce message ; tous les autres messages historiques restent
   * affichés instantanément même au remount du composant). */
  freshAssistantId: string | null
  /**
   * ID du message en cours de streaming (live SSE). Distinct du freshAssistantId :
   * - streamingMessageId désactive le typewriter (le contenu arrive déjà progressivement
   *   via SSE, pas besoin de re-jouer un fake typewriter par-dessus)
   * - Active le caret-blink visible pour signaler "encore en cours"
   * Null/undefined quand pas de streaming actif (optionnel pour backward-compat
   * avec tests a11y existants pre-P2).
   */
  streamingMessageId?: string | null
  /** Si true, désactive le typewriter effect côté Message */
  streamingDisabled: boolean
  /** Si true, affiche le bouton TTS sur chaque message assistant (RGAA niveau 2) */
  voiceOutput: boolean
  /** Dernière étape annoncée par le backend v2 pendant l'attente, affichée par le loader */
  etape?: string | null
}

export function Conversation({
  messages,
  status,
  error,
  onRetry,
  freshAssistantId,
  streamingMessageId = null,
  streamingDisabled,
  voiceOutput,
  etape = null,
}: ConversationProps) {
  const bottomRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" })
  }, [messages.length, status])

  return (
    <section
      id="conversation"
      role="log"
      aria-label="Conversation avec OrientAI"
      aria-live="polite"
      aria-relevant="additions"
      className="mx-auto flex w-full max-w-[780px] flex-1 flex-col gap-6 px-6 py-8 sm:py-10"
    >
      {messages.map((message) => (
        <Message
          key={message.id}
          message={message}
          isFresh={message.id === freshAssistantId}
          isStreaming={message.id === streamingMessageId}
          streamingDisabled={streamingDisabled}
          voiceOutput={voiceOutput}
        />
      ))}

      <AnimatePresence>
        {status === "loading" && !streamingMessageId && <ThinkingLoader key="loader" etape={etape} />}
      </AnimatePresence>

      {status === "error" && error && (
        // D3 "Premium & Distinctif" — apparition signature error state.
        // Slide top + zoom-in + blur 3→0 + opacity, 600ms easeOutExpo.
        // Attire l'attention sans paniquer (anti-flash rouge agressif).
        <motion.div
          role="alert"
          initial={{ opacity: 0, y: -8, scale: 0.95, filter: "blur(3px)" }}
          animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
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
        </motion.div>
      )}

      <div ref={bottomRef} aria-hidden="true" />
    </section>
  )
}
