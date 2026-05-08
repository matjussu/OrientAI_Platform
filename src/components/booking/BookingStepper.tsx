"use client"

import { Check } from "lucide-react"

import { cn } from "@/lib/utils"

export interface BookingStep {
  id: string
  label: string
  complete: boolean
}

interface BookingStepperProps {
  steps: BookingStep[]
}

/**
 * Stepper compact horizontal — 5 pills connectés indiquant la progression
 * du rendez-vous. Mobile : pills + numéros, labels masqués. Desktop : tout
 * affiché. Pill courant = primary plein + ombre, pills complétés = primary/10
 * + checkmark, pills à venir = soft + numéro discret.
 */
export function BookingStepper({ steps }: BookingStepperProps) {
  const completedCount = steps.filter((s) => s.complete).length
  const currentIdx = steps.findIndex((s) => !s.complete)
  const allDone = currentIdx === -1

  return (
    <div
      role="progressbar"
      aria-label="Progression du rendez-vous"
      aria-valuemin={0}
      aria-valuemax={steps.length}
      aria-valuenow={completedCount}
      className="mb-6 flex items-center gap-1 overflow-x-auto pb-1 sm:gap-1.5"
    >
      {steps.map((step, i) => {
        const isDone = step.complete
        const isCurrent = !allDone && i === currentIdx
        const isPending = !isDone && !isCurrent

        return (
          <div key={step.id} className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <span
              aria-current={isCurrent ? "step" : undefined}
              className={cn(
                "flex h-7 shrink-0 items-center gap-1.5 rounded-full px-2 text-[11.5px] font-semibold transition-all duration-300",
                isDone && "bg-primary/10 text-primary",
                isCurrent &&
                  "bg-primary text-primary-foreground shadow-[0_2px_10px_rgba(31,63,181,0.28)]",
                isPending && "bg-soft text-muted-foreground/75",
              )}
            >
              {isDone ? (
                <Check aria-hidden="true" className="size-3 stroke-[3]" />
              ) : (
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex size-4 items-center justify-center rounded-full text-[10px] font-bold tabular-nums",
                    isCurrent ? "bg-primary-foreground/20" : "bg-current/15",
                  )}
                >
                  {i + 1}
                </span>
              )}
              <span className="hidden pr-0.5 sm:inline">{step.label}</span>
            </span>
            {i < steps.length - 1 && (
              <span
                aria-hidden="true"
                className={cn(
                  "h-px w-3 transition-colors duration-300 sm:w-5",
                  isDone ? "bg-primary/40" : "bg-border",
                )}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}
