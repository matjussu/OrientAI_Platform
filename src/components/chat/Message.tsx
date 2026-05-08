"use client"

import { motion } from "motion/react"

import { useTypewriter } from "@/hooks/use-typewriter"
import { cn } from "@/lib/utils"
import { getSourceKey, type Source } from "@/lib/api/schemas"

import { FaithfulnessWarning } from "./FaithfulnessWarning"
import { SourceTag } from "./SourceTag"
import { TTSButton } from "./TTSButton"

export interface MessageData {
  id: string
  role: "user" | "assistant"
  content: string
  sources?: Source[]
  faithfulness_score?: number | null
  faithfulness_verdict?: "FIDELE" | "INFIDELE" | null
  createdAt: string
}

interface MessageProps {
  message: MessageData
  /** ISO datetime du mount HomeChat — typewriter actif si message créé après ce timestamp */
  mountedAt?: string
  /** Si true, désactive le typewriter (RGAA niveau 2) */
  streamingDisabled?: boolean
  /** Si true, affiche le bouton TTS (RGAA niveau 2 — synthèse vocale) */
  voiceOutput?: boolean
}

/**
 * Bulle de message — Direction A.
 * - User : bg-primary, coin bottom-right pincé, aligné à droite, max-w 78%.
 * - Assistant : avatar "O" carré 32px à gauche + body flex-1 + sources tags + faithfulness banner + TTS.
 */
export function Message({
  message,
  mountedAt,
  streamingDisabled = false,
  voiceOutput = false,
}: MessageProps) {
  const isUser = message.role === "user"
  const isFresh = mountedAt ? message.createdAt > mountedAt : false
  const typewriterEnabled = !streamingDisabled && !isUser && isFresh

  const { displayed, isTyping } = useTypewriter(message.content, {
    enabled: typewriterEnabled,
  })

  const renderedContent = isUser ? message.content : displayed

  if (isUser) {
    return (
      <motion.article
        aria-label="Votre question"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="flex w-full justify-end"
      >
        <div className="max-w-[78%] rounded-[18px_18px_4px_18px] bg-primary px-4 py-3 text-[14.5px] leading-snug text-primary-foreground">
          <p className="whitespace-pre-wrap">{renderedContent}</p>
        </div>
      </motion.article>
    )
  }

  return (
    <motion.article
      aria-label="Réponse OrientAI"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="flex w-full gap-3.5"
    >
      <div
        aria-hidden="true"
        className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-[13px] font-bold text-primary-foreground"
      >
        O
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-3.5">
        <div className="prose prose-sm max-w-none text-ink prose-p:my-2 prose-p:leading-relaxed prose-strong:text-primary prose-a:text-primary">
          <p
            className={cn(
              "whitespace-pre-wrap text-[14.5px] leading-relaxed",
              isTyping && "typewriter-caret",
            )}
          >
            {renderedContent}
          </p>
        </div>

        {voiceOutput && !isTyping && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="-mt-1"
          >
            <TTSButton text={message.content} />
          </motion.div>
        )}

        {!isTyping && message.sources && message.sources.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col gap-2 border-t border-border pt-3.5"
          >
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              Sources
            </p>
            <ul className="flex flex-wrap gap-2">
              {message.sources.map((source, index) => (
                <motion.li
                  key={getSourceKey(source, index)}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.3,
                    delay: index * 0.05,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                >
                  <SourceTag source={source} index={index} />
                </motion.li>
              ))}
            </ul>
          </motion.div>
        )}

        {!isTyping && typeof message.faithfulness_score === "number" && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
          >
            <FaithfulnessWarning
              score={message.faithfulness_score}
              verdict={message.faithfulness_verdict ?? undefined}
            />
          </motion.div>
        )}
      </div>
    </motion.article>
  )
}
