"use client"

import { motion } from "motion/react"
import { Sparkles, User } from "lucide-react"

import { cn } from "@/lib/utils"
import type { Source } from "@/lib/api/schemas"

import { FaithfulnessWarning } from "./FaithfulnessWarning"
import { SourceTag } from "./SourceTag"

export interface MessageData {
  id: string
  role: "user" | "assistant"
  content: string
  sources?: Source[]
  faithfulness_score?: number
  faithfulness_verdict?: "FIDELE" | "INFIDELE"
  createdAt: string
}

interface MessageProps {
  message: MessageData
}

export function Message({ message }: MessageProps) {
  const isUser = message.role === "user"

  return (
    <motion.article
      aria-label={isUser ? "Ta question" : "Réponse OrientAI"}
      initial={{ opacity: 0, y: 12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className={cn(
        "flex w-full gap-3",
        isUser ? "justify-end" : "justify-start",
      )}
    >
      {!isUser && (
        <div
          aria-hidden="true"
          className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"
        >
          <Sparkles className="size-4" />
        </div>
      )}

      <div
        className={cn(
          "flex max-w-[85%] flex-col gap-3 sm:max-w-[75%]",
          isUser ? "items-end" : "items-start",
        )}
      >
        <div
          className={cn(
            isUser
              ? "rounded-2xl rounded-br-sm border border-primary/15 bg-primary/8 px-4 py-3 text-foreground"
              : "prose prose-sm prose-neutral max-w-none text-foreground prose-p:my-2 prose-p:leading-relaxed prose-strong:text-primary prose-a:text-primary",
          )}
        >
          <p className="whitespace-pre-wrap text-base leading-relaxed">{message.content}</p>
        </div>

        {!isUser && message.sources && message.sources.length > 0 && (
          <div className="flex flex-col gap-2">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Sources citées
            </p>
            <ul className="flex flex-wrap gap-2">
              {message.sources.map((source, index) => (
                <li key={source.fiche_id}>
                  <SourceTag source={source} index={index} />
                </li>
              ))}
            </ul>
          </div>
        )}

        {!isUser && typeof message.faithfulness_score === "number" && (
          <FaithfulnessWarning
            score={message.faithfulness_score}
            verdict={message.faithfulness_verdict}
          />
        )}
      </div>

      {isUser && (
        <div
          aria-hidden="true"
          className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground"
        >
          <User className="size-4" />
        </div>
      )}
    </motion.article>
  )
}
