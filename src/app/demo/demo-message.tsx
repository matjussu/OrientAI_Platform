"use client"

import { Sparkles, User } from "lucide-react"

import { FaithfulnessWarning } from "@/components/chat/FaithfulnessWarning"
import { SourceTag } from "@/components/chat/SourceTag"
import { TTSButton } from "@/components/chat/TTSButton"
import { cn } from "@/lib/utils"
import { getSourceKey, type Source } from "@/lib/api/schemas"

interface DemoMessageProps {
  role: "user" | "assistant"
  content: string
  sources?: Source[]
  faithfulnessScore?: number
  faithfulnessVerdict?: "FIDELE" | "INFIDELE"
}

/**
 * Variante "demo" du composant Message — sans typewriter (les messages sont
 * historiques par construction), sans dépendance au ConversationsContext.
 *
 * Permet à la route `/demo` de fonctionner en standalone sans toucher au state
 * conversation de l'utilisateur réel.
 */
export function DemoMessage({
  role,
  content,
  sources,
  faithfulnessScore,
  faithfulnessVerdict,
}: DemoMessageProps) {
  const isUser = role === "user"

  return (
    <article
      aria-label={isUser ? "Question posée" : "Réponse OrientAI"}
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
          "flex max-w-[85%] flex-col gap-3 sm:max-w-[78%]",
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
          <p className="whitespace-pre-wrap text-base leading-relaxed">{content}</p>
        </div>

        {!isUser && <TTSButton text={content} />}

        {!isUser && sources && sources.length > 0 && (
          <div className="flex flex-col gap-2">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Sources citées
            </p>
            <ul className="flex flex-wrap gap-2">
              {sources.map((source, index) => (
                <li key={getSourceKey(source, index)}>
                  <SourceTag source={source} index={index} />
                </li>
              ))}
            </ul>
          </div>
        )}

        {!isUser && typeof faithfulnessScore === "number" && (
          <FaithfulnessWarning score={faithfulnessScore} verdict={faithfulnessVerdict} />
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
    </article>
  )
}
