/**
 * MessageInput — Textarea pour poser une question à OrientAI.
 *
 * - Composant contrôlé (value + onValueChange + onSubmit).
 * - Validation Zod live via QuestionInputSchema (3-500 caractères).
 * - Autosize via CSS `field-sizing: content` (fallback min/max-h).
 * - Raccourci Cmd/Ctrl+Enter pour envoyer (titre du bouton).
 * - Mode `sticky` (default true) pour ancrage bottom de la zone chat,
 *   ou non-sticky pour layout centré (empty state).
 */
"use client"

import {
  type KeyboardEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react"
import { ArrowUp } from "lucide-react"

import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { QuestionInputSchema } from "@/lib/api/schemas"

const QuestionFieldSchema = QuestionInputSchema.shape.question
const MAX_LENGTH = 500
const MIN_LENGTH = 3
const COUNTER_VISIBLE_THRESHOLD = 100 // remaining caractères à partir desquels on affiche le compteur

export interface MessageInputProps {
  value: string
  onValueChange: (next: string) => void
  onSubmit: (question: string) => void
  isLoading?: boolean
  autoFocus?: boolean
  sticky?: boolean
  placeholder?: string
  className?: string
}

export function MessageInput({
  value,
  onValueChange,
  onSubmit,
  isLoading = false,
  autoFocus = false,
  sticky = true,
  placeholder = "Décris ta situation, ton doute, ton envie. Plus c'est précis, plus la réponse est utile.",
  className,
}: MessageInputProps) {
  const fieldId = useId()
  const counterId = useId()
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
  const showCounter = remaining < COUNTER_VISIBLE_THRESHOLD
  const showInvalid = value.length > 0 && !isValid

  const handleSubmit = () => {
    if (isValid && !isLoading) onSubmit(trimmed)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault()
      handleSubmit()
    }
  }

  const shortcutHint = `Envoyer · ${isMac ? "⌘" : "Ctrl"} + Entrée`

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        handleSubmit()
      }}
      aria-busy={isLoading}
      className={cn(
        "mx-auto w-full max-w-3xl",
        sticky ? "sticky bottom-0 z-30 px-4 pb-4 pt-2 sm:pb-6" : "",
        className,
      )}
    >
      <div
        className={cn(
          "group/input relative flex items-end gap-2 rounded-3xl border border-primary/15 bg-background p-2 shadow-[0_1px_0_oklch(0.3_0.1_257/0.05),0_8px_24px_-12px_oklch(0.3_0.1_257/0.18)] transition-all duration-200",
          "focus-within:border-primary/35 focus-within:shadow-[0_2px_0_oklch(0.3_0.1_257/0.08),0_12px_32px_-12px_oklch(0.3_0.1_257/0.28)]",
        )}
      >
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
          placeholder={placeholder}
          disabled={isLoading}
          maxLength={MAX_LENGTH}
          minLength={MIN_LENGTH}
          required
          rows={1}
          aria-describedby={showCounter ? counterId : undefined}
          aria-invalid={showInvalid}
          className="min-h-[44px] flex-1 resize-none border-0 bg-transparent px-3 py-2.5 text-base leading-relaxed shadow-none [field-sizing:content] focus-visible:ring-0 focus-visible:ring-offset-0 sm:text-base"
          style={{ maxHeight: "12rem" }}
        />
        <button
          type="submit"
          title={shortcutHint}
          disabled={!isValid || isLoading}
          aria-disabled={!isValid || isLoading}
          aria-label={isLoading ? "OrientAI réfléchit" : shortcutHint}
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-sm transition-all",
            "hover:bg-accent/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
            "disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none",
            "active:scale-95",
          )}
        >
          {isLoading ? (
            <span
              aria-hidden="true"
              className="size-3 animate-pulse rounded-full bg-accent-foreground"
            />
          ) : (
            <ArrowUp aria-hidden="true" className="size-5" />
          )}
        </button>
      </div>

      {showCounter && (
        <p
          id={counterId}
          aria-live="polite"
          aria-atomic="true"
          className={cn(
            "mt-2 text-right text-[11px]",
            remaining < 0
              ? "text-destructive"
              : remaining < 30
                ? "text-amber-700 dark:text-amber-400"
                : "text-muted-foreground",
          )}
        >
          {remaining < 0
            ? `${Math.abs(remaining)} caractère${Math.abs(remaining) === 1 ? "" : "s"} de trop`
            : `${remaining} caractère${remaining === 1 ? "" : "s"} restant${remaining === 1 ? "" : "s"}`}
        </p>
      )}
    </form>
  )
}
