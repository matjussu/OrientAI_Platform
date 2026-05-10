"use client"

import { ChevronDown } from "lucide-react"
import { motion } from "motion/react"

import type { CalendarEvent } from "@/lib/calendar/timeline"
import { cn } from "@/lib/utils"

import { EventLine } from "./EventLine"
import { SectionEyebrow } from "./SectionEyebrow"

interface CalendarBucketProps {
  /** Eyebrow éditorial ("Cette semaine", "En préparation", "Plus tard"). */
  eyebrow: string
  /** Phrase d'introduction optionnelle ("Trois actions arrivent en juin."). */
  introduction?: string
  events: readonly CalendarEvent[]
  today: Date
  /** Repliable via <details> natif. */
  collapsible?: boolean
  /** Cascade animation index. */
  index?: number
  /** Phrase affichée si la liste est vide (sinon section masquée). */
  emptyHint?: string
}

/**
 * Section éditoriale d'un bucket temporel.
 *
 * Pas de h2 avec count badge ; juste l'eyebrow italique + la phrase
 * d'introduction. Les events sont en <ol> sans bordure-card, séparés par
 * de fines divider lines (gérées dans EventLine).
 *
 * Le bucket "Plus tard" est replié via <details>/<summary> natif —
 * a11y gratis (rotor screen reader, clavier ↵/␣).
 */
export function CalendarBucket({
  eyebrow,
  introduction,
  events,
  today,
  collapsible = false,
  index = 0,
  emptyHint,
}: CalendarBucketProps) {
  if (events.length === 0 && !emptyHint) return null

  const head = (
    <div className="flex flex-col gap-2">
      <SectionEyebrow>{eyebrow}</SectionEyebrow>
      {introduction && (
        <p className="font-heading text-[20px] italic leading-snug text-ink sm:text-[22px]">
          {introduction}
        </p>
      )}
    </div>
  )

  const list =
    events.length > 0 ? (
      <ol className="flex flex-col">
        {events.map((event, i) => (
          <EventLine key={event.id} event={event} today={today} index={i} />
        ))}
      </ol>
    ) : emptyHint ? (
      <p className="text-[14px] italic text-muted-foreground">{emptyHint}</p>
    ) : null

  if (!collapsible) {
    return (
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 0.55,
          delay: 0.2 + index * 0.08,
          ease: [0.16, 1, 0.3, 1] as const,
        }}
        aria-label={eyebrow}
        className="flex flex-col gap-5"
      >
        {head}
        {list}
      </motion.section>
    )
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.55,
        delay: 0.2 + index * 0.08,
        ease: [0.16, 1, 0.3, 1] as const,
      }}
      aria-label={eyebrow}
    >
      <details className="group/bucket flex flex-col gap-5">
        <summary
          className={cn(
            "focus-ring-strong flex cursor-pointer list-none items-center justify-between gap-3 rounded outline-none",
            "[&::-webkit-details-marker]:hidden",
          )}
        >
          {head}
          <ChevronDown
            aria-hidden="true"
            className="size-4 shrink-0 self-end text-muted-foreground transition-transform group-open/bucket:rotate-180"
          />
        </summary>
        <div className="pt-2">{list}</div>
      </details>
    </motion.section>
  )
}
