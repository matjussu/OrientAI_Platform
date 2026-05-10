"use client"

import { ChevronDown } from "lucide-react"
import { motion } from "motion/react"

import type { CalendarEvent } from "@/lib/calendar/timeline"
import { cn } from "@/lib/utils"

import { CalendarItem } from "./CalendarItem"

interface CalendarBucketProps {
  /** Titre humain du bucket ("Cette semaine", "Ce mois-ci", "Plus tard cette année"). */
  title: string
  /** Sous-titre éditorial optionnel ("Tu y es presque" / "À préparer"). */
  subtitle?: string
  events: readonly CalendarEvent[]
  today: Date
  /** Si true, le bucket se replie via <details>. Par défaut `false`. */
  collapsible?: boolean
  /** Force open sur les buckets collapsibles (utile pour tests, debug). */
  defaultOpen?: boolean
  /** Cascade animation index. */
  index?: number
  /** Texte affiché si la liste est vide (sinon le bucket est masqué). */
  emptyHint?: string
}

/**
 * Section "Cette semaine / Ce mois-ci / Plus tard cette année".
 *
 * UX choisie :
 *  - Les buckets vides sont masqués (pas de "0 échéances" anxiogène).
 *  - "Plus tard cette année" est collapsible (réduit la charge cognitive).
 *  - <details>/<summary> natif = a11y gratis (rotor screen reader, clavier ↵/␣).
 */
export function CalendarBucket({
  title,
  subtitle,
  events,
  today,
  collapsible = false,
  defaultOpen = false,
  index = 0,
  emptyHint,
}: CalendarBucketProps) {
  if (events.length === 0 && !emptyHint) return null

  const heading = (
    <div className="flex items-baseline justify-between gap-3">
      <div className="flex flex-col">
        <h2 className="font-heading text-[22px] font-normal italic leading-tight text-ink sm:text-[26px]">
          {title}
        </h2>
        {subtitle && <p className="text-[13px] text-muted-foreground">{subtitle}</p>}
      </div>
      <span className="rounded-full bg-secondary/70 px-2.5 py-0.5 text-[12px] font-semibold text-foreground">
        {events.length}
      </span>
    </div>
  )

  const list =
    events.length > 0 ? (
      <ol className="flex flex-col gap-3 sm:gap-3.5">
        {events.map((event, i) => (
          <CalendarItem key={event.id} event={event} today={today} index={i} />
        ))}
      </ol>
    ) : emptyHint ? (
      <p className="rounded-xl border border-dashed border-border bg-paper/60 px-4 py-6 text-center text-[14px] text-muted-foreground">
        {emptyHint}
      </p>
    ) : null

  if (!collapsible) {
    return (
      <motion.section
        initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{
          duration: 0.6,
          delay: 0.18 + index * 0.08,
          ease: [0.16, 1, 0.3, 1] as const,
        }}
        className="flex flex-col gap-4"
        aria-label={title}
      >
        {heading}
        {list}
      </motion.section>
    )
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{
        duration: 0.6,
        delay: 0.18 + index * 0.08,
        ease: [0.16, 1, 0.3, 1] as const,
      }}
      className="flex flex-col gap-4"
    >
      <details
        className={cn(
          "group/bucket flex flex-col gap-4 rounded-2xl border border-dashed border-border bg-soft/40 p-4 sm:p-5",
        )}
        open={defaultOpen}
      >
        <summary
          className={cn(
            "focus-ring-strong flex cursor-pointer list-none items-baseline justify-between gap-3 rounded-md outline-none",
            "[&::-webkit-details-marker]:hidden",
          )}
        >
          <div className="flex flex-col">
            <h2 className="font-heading text-[22px] font-normal italic leading-tight text-ink sm:text-[24px]">
              {title}
            </h2>
            {subtitle && <p className="text-[13px] text-muted-foreground">{subtitle}</p>}
          </div>
          <span className="flex items-center gap-2">
            <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[12px] font-semibold text-foreground">
              {events.length}
            </span>
            <ChevronDown
              aria-hidden="true"
              className="size-4 text-muted-foreground transition-transform group-open/bucket:rotate-180"
            />
          </span>
        </summary>
        <div className="pt-2">{list}</div>
      </details>
    </motion.section>
  )
}
