"use client"

import { ChevronDown } from "lucide-react"
import { motion } from "motion/react"

import type { CalendarEvent } from "@/lib/calendar/timeline"
import { cn } from "@/lib/utils"

import { EventLine } from "./EventLine"
import { SectionEyebrow } from "./SectionEyebrow"

interface CalendarBucketProps {
  /** Titre court : "Cette semaine", "Ce mois-ci", "Plus tard". */
  eyebrow: string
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
 * Section bucket temporel.
 *
 * Header minimal = SectionEyebrow ("CETTE SEMAINE · 3 ACTIONS") en font-sans
 * uppercase, plus d'introduction phrase éditoriale (qui était redondante).
 * Liste d'events en <ol> sans bordure-card, séparés par fines divider lines.
 *
 * Le bucket "Plus tard" est replié via <details>/<summary> natif — a11y gratis.
 */
export function CalendarBucket({
  eyebrow,
  events,
  today,
  collapsible = false,
  index = 0,
  emptyHint,
}: CalendarBucketProps) {
  if (events.length === 0 && !emptyHint) return null

  const head = <SectionEyebrow count={events.length}>{eyebrow}</SectionEyebrow>

  const list =
    events.length > 0 ? (
      <ol className="flex flex-col">
        {events.map((event, i) => (
          <EventLine key={event.id} event={event} today={today} index={i} />
        ))}
      </ol>
    ) : emptyHint ? (
      <p className="text-[14px] text-muted-foreground">{emptyHint}</p>
    ) : null

  if (!collapsible) {
    return (
      <motion.section
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 0.5,
          delay: 0.18 + index * 0.06,
          ease: [0.16, 1, 0.3, 1] as const,
        }}
        aria-label={eyebrow}
        className="flex flex-col gap-4"
      >
        {head}
        {list}
      </motion.section>
    )
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.5,
        delay: 0.18 + index * 0.06,
        ease: [0.16, 1, 0.3, 1] as const,
      }}
      aria-label={eyebrow}
    >
      <details className="group/bucket flex flex-col gap-4">
        <summary
          className={cn(
            "focus-ring-strong flex cursor-pointer list-none items-center justify-between gap-3 rounded outline-none",
            "[&::-webkit-details-marker]:hidden",
          )}
        >
          {head}
          <ChevronDown
            aria-hidden="true"
            className="size-4 shrink-0 text-muted-foreground transition-transform group-open/bucket:rotate-180"
          />
        </summary>
        <div className="pt-2">{list}</div>
      </details>
    </motion.section>
  )
}
