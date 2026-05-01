"use client"

import { motion } from "motion/react"
import { ArrowUpRight, Code2, RefreshCcw, Stethoscope, Wallet } from "lucide-react"

import { cn } from "@/lib/utils"

const REVEAL = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as const },
}

interface EmptyStateProps {
  onSelectSuggestion: (text: string) => void
}

interface SuggestionDef {
  text: string
  shortLabel: string
  icon: typeof Stethoscope
  /** thématique de couleur (mappée sur tokens Tailwind) */
  tone: "blue" | "green" | "coral" | "amber"
}

const SUGGESTIONS: SuggestionDef[] = [
  {
    text: "J'hésite entre PASS et L.AS, comment choisir ?",
    shortLabel: "Études de santé",
    icon: Stethoscope,
    tone: "coral",
  },
  {
    text: "Reconversion à 22 ans, par où commencer ?",
    shortLabel: "Reconversion",
    icon: RefreshCcw,
    tone: "blue",
  },
  {
    text: "Mon BUT informatique, ça mène à quels métiers ?",
    shortLabel: "Débouchés métier",
    icon: Code2,
    tone: "green",
  },
  {
    text: "Bourses CROUS échelon 5, comment ça marche ?",
    shortLabel: "Financement",
    icon: Wallet,
    tone: "amber",
  },
]

const TONE_CLASSES: Record<SuggestionDef["tone"], string> = {
  blue: "from-primary/8 to-primary/[0.02] border-primary/15 text-primary",
  green: "from-secondary/60 to-secondary/10 border-secondary text-secondary-foreground",
  coral: "from-accent/15 to-accent/[0.03] border-accent/25 text-accent-foreground",
  amber: "from-amber-100/60 to-amber-50/20 border-amber-200/60 text-amber-900 dark:from-amber-500/15 dark:to-amber-500/5 dark:text-amber-200",
}

const TONE_ICON_CLASSES: Record<SuggestionDef["tone"], string> = {
  blue: "bg-primary/10 text-primary",
  green: "bg-primary/10 text-primary",
  coral: "bg-accent/15 text-accent",
  amber: "bg-amber-200/50 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300",
}

export function EmptyState({ onSelectSuggestion }: EmptyStateProps) {
  return (
    <section
      aria-label="Bienvenue sur OrientAI"
      className="flex w-full flex-col gap-8 sm:gap-10"
    >
      <motion.div
        {...REVEAL}
        transition={{ ...REVEAL.transition, delay: 0 }}
        className="flex flex-col items-center gap-4 text-center"
      >
        <h1 className="font-heading text-3xl font-bold leading-[1.1] tracking-tight text-primary sm:text-5xl">
          Pose ta question d&apos;orientation.
        </h1>
        <p className="max-w-xl text-base italic text-muted-foreground sm:text-lg">
          « L&apos;humain au centre, la technologie comme boussole. »
        </p>
      </motion.div>

      <motion.ul
        {...REVEAL}
        transition={{ ...REVEAL.transition, delay: 0.15 }}
        className="grid gap-3 sm:grid-cols-2"
      >
        {SUGGESTIONS.map((suggestion, index) => {
          const Icon = suggestion.icon
          return (
            <motion.li
              key={suggestion.text}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.4,
                delay: 0.2 + index * 0.06,
                ease: [0.16, 1, 0.3, 1] as const,
              }}
            >
              <button
                type="button"
                onClick={() => onSelectSuggestion(suggestion.text)}
                className={cn(
                  "group/chip relative flex w-full items-start gap-3 overflow-hidden rounded-2xl border bg-gradient-to-br p-4 text-left shadow-[0_1px_0_oklch(0_0_0/0.02)] outline-none transition-all duration-300 hover:-translate-y-1 hover:shadow-md focus-visible:ring-2 focus-visible:ring-accent/50",
                  TONE_CLASSES[suggestion.tone],
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-xl transition-transform group-hover/chip:scale-110",
                    TONE_ICON_CLASSES[suggestion.tone],
                  )}
                >
                  <Icon className="size-4" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-foreground/60">
                    {suggestion.shortLabel}
                  </span>
                  <span className="text-sm font-medium leading-snug text-foreground">
                    {suggestion.text}
                  </span>
                </div>
                <ArrowUpRight
                  aria-hidden="true"
                  className="size-4 shrink-0 text-foreground/40 transition-all group-hover/chip:translate-x-0.5 group-hover/chip:-translate-y-0.5 group-hover/chip:text-foreground"
                />
              </button>
            </motion.li>
          )
        })}
      </motion.ul>
    </section>
  )
}
