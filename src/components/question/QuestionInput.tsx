/**
 * QuestionInput — Input pour poser une question d'orientation à OrientIA.
 *
 * - Validation Zod (3-500 caractères) côté client (UX) + côté Hono (sécurité).
 * - Compteur live + état disabled quand invalide ou en cours de soumission.
 * - Tutoiement bienveillant (cf .claude/agents/ux-reviewer.md).
 *
 * Usage:
 *   <QuestionInput onSubmit={(q) => mutate(q)} isLoading={isPending} />
 */
"use client"

import { useId, useState } from "react"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { QuestionInputSchema } from "@/lib/api/schemas"

const QuestionFieldSchema = QuestionInputSchema.shape.question

export interface QuestionInputProps {
  onSubmit: (question: string) => void
  isLoading?: boolean
  initialValue?: string
}

const MAX_LENGTH = 500
const MIN_LENGTH = 3

export function QuestionInput({
  onSubmit,
  isLoading = false,
  initialValue = "",
}: QuestionInputProps) {
  const [value, setValue] = useState(initialValue)
  const fieldId = useId()
  const counterId = useId()
  const helpId = useId()

  const trimmed = value.trim()
  const validation = QuestionFieldSchema.safeParse(trimmed)
  const isValid = validation.success
  const remaining = MAX_LENGTH - value.length

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        if (isValid && !isLoading) onSubmit(trimmed)
      }}
      className="flex w-full flex-col gap-3"
      aria-busy={isLoading}
    >
      <label htmlFor={fieldId} className="text-sm font-medium text-foreground">
        Ta question d&apos;orientation
      </label>
      <Textarea
        id={fieldId}
        name="question"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Ex. : J'ai raté ma PASS, est-ce que je peux encore viser kiné ?"
        disabled={isLoading}
        maxLength={MAX_LENGTH}
        minLength={MIN_LENGTH}
        required
        aria-describedby={`${helpId} ${counterId}`}
        aria-invalid={value.length > 0 && !isValid}
        className="min-h-28 resize-none text-base"
      />
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <span id={helpId}>3 caractères minimum, 500 maximum.</span>
        <span id={counterId} aria-live="polite" aria-atomic="true">
          {remaining} caractère{remaining === 1 ? "" : "s"} restant
          {remaining === 1 ? "" : "s"}
        </span>
      </div>
      <div className="flex justify-end">
        <Button
          type="submit"
          size="lg"
          disabled={!isValid || isLoading}
          aria-disabled={!isValid || isLoading}
          className="min-h-11 bg-accent px-6 text-accent-foreground hover:bg-accent/90 focus-visible:ring-accent/40"
        >
          {isLoading ? "OrientIA réfléchit…" : "Poser ma question"}
        </Button>
      </div>
    </form>
  )
}
