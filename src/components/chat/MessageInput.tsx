/**
 * MessageInput — Textarea sticky bottom pour poser une question à OrientAI.
 *
 * - Composant contrôlé (value + onValueChange + onSubmit).
 * - Validation Zod live via QuestionInputSchema (3-500 caractères).
 * - Autosize via CSS `field-sizing: content` (fallback min/max-h pour navigateurs anciens).
 * - Raccourci Cmd/Ctrl+Enter pour envoyer.
 * - A11y : useId, aria-busy, aria-live (counter), aria-invalid, aria-describedby.
 */
"use client"

import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react"
import { ArrowUp } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { QuestionInputSchema } from "@/lib/api/schemas"

const QuestionFieldSchema = QuestionInputSchema.shape.question
const MAX_LENGTH = 500
const MIN_LENGTH = 3

export interface MessageInputProps {
  value: string
  onValueChange: (next: string) => void
  onSubmit: (question: string) => void
  isLoading?: boolean
  autoFocus?: boolean
  className?: string
}

export function MessageInput({
  value,
  onValueChange,
  onSubmit,
  isLoading = false,
  autoFocus = false,
  className,
}: MessageInputProps) {
  const fieldId = useId()
  const counterId = useId()
  const helpId = useId()
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const [isMac, setIsMac] = useState(false)

  useEffect(() => {
    if (autoFocus) textareaRef.current?.focus()
    if (typeof navigator !== "undefined" && /mac|iphone|ipad/i.test(navigator.userAgent)) {
      setIsMac(true)
    }
  }, [autoFocus])

  const trimmed = value.trim()
  const isValid = QuestionFieldSchema.safeParse(trimmed).success
  const remaining = MAX_LENGTH - value.length
  const showInvalid = value.length > 0 && !isValid

  const handleSubmit = () => {
    if (isValid && !isLoading) {
      onSubmit(trimmed)
    }
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault()
      handleSubmit()
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        handleSubmit()
      }}
      aria-busy={isLoading}
      className={cn(
        "sticky bottom-0 z-30 mx-auto w-full max-w-3xl px-4 pb-4 pt-2 sm:pb-6",
        className,
      )}
    >
      <div className="overflow-hidden rounded-2xl border border-primary/15 bg-background shadow-[0_-8px_32px_-12px_oklch(0.3_0.1_257/0.18)] ring-1 ring-primary/5 transition-all focus-within:border-primary/30 focus-within:shadow-[0_-12px_40px_-12px_oklch(0.3_0.1_257/0.25)] focus-within:ring-accent/30">
        <label htmlFor={fieldId} className="sr-only">
          Ta question d&apos;orientation
        </label>
        <Textarea
          id={fieldId}
          ref={textareaRef}
          name="question"
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Décris ta situation, ton doute, ton envie. Plus c'est précis, plus la réponse est utile."
          disabled={isLoading}
          maxLength={MAX_LENGTH}
          minLength={MIN_LENGTH}
          required
          rows={1}
          aria-describedby={`${helpId} ${counterId}`}
          aria-invalid={showInvalid}
          className="min-h-14 resize-none border-0 bg-transparent text-base leading-relaxed shadow-none [field-sizing:content] focus-visible:ring-0 focus-visible:ring-offset-0 sm:text-base"
          style={{ maxHeight: "12rem" }}
        />
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-primary/10 bg-secondary/15 px-3 py-2 text-xs text-muted-foreground">
          <span id={helpId} className="hidden sm:inline">
            <kbd className="rounded border border-primary/20 bg-background px-1.5 py-0.5 font-mono text-[10px]">
              {isMac ? "⌘" : "Ctrl"}
            </kbd>{" "}
            +{" "}
            <kbd className="rounded border border-primary/20 bg-background px-1.5 py-0.5 font-mono text-[10px]">
              Entrée
            </kbd>{" "}
            pour envoyer · 3 à 500 caractères
          </span>
          <span id={helpId + "-mobile"} className="sm:hidden">
            3 à 500 caractères
          </span>
          <div className="flex items-center gap-3">
            <span id={counterId} aria-live="polite" aria-atomic="true">
              {remaining} restant{remaining === 1 ? "" : "s"}
            </span>
            <Button
              type="submit"
              size="lg"
              disabled={!isValid || isLoading}
              aria-disabled={!isValid || isLoading}
              className="min-h-11 gap-2 bg-accent px-5 text-accent-foreground hover:bg-accent/90 focus-visible:ring-accent/40 disabled:bg-muted disabled:text-muted-foreground"
            >
              {isLoading ? (
                <>OrientAI réfléchit…</>
              ) : (
                <>
                  Envoyer
                  <ArrowUp aria-hidden="true" className="size-4" />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </form>
  )
}
