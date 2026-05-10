"use client"

import { useMemo } from "react"
import { motion } from "motion/react"

import { filterByAudience } from "@/lib/calendar/buckets"
import type {
  CalendarAudience,
  CalendarEvent,
  EtudiantSubcase,
} from "@/lib/calendar/timeline"
import { cn } from "@/lib/utils"

interface MonthRibbonProps {
  events: readonly CalendarEvent[]
  audience: CalendarAudience
  today: Date
  etudiantSubcase?: EtudiantSubcase
  className?: string
}

const MONTHS_FR_SHORT = [
  "jan",
  "fév",
  "mar",
  "avr",
  "mai",
  "juin",
  "juil",
  "août",
  "sept",
  "oct",
  "nov",
  "déc",
] as const

const MONTHS_FR_LONG = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
] as const

type MonthState = "past" | "now" | "blocking" | "future"

interface MonthMarker {
  month: number // 1-12
  shortLabel: string
  longLabel: string
  state: MonthState
  blockingCount: number
  totalCount: number
}

function eventOverlapsMonth(event: CalendarEvent, year: number, month: number): boolean {
  const monthStart = new Date(Date.UTC(year, month - 1, 1)).getTime()
  const monthEnd = new Date(Date.UTC(year, month, 0)).getTime() // last day prev month + 0 = last day current
  const evStart = new Date(`${event.start}T00:00:00Z`).getTime()
  const evEnd = new Date(`${event.end}T00:00:00Z`).getTime()
  return evStart <= monthEnd && evEnd >= monthStart
}

function buildMarkers(
  events: readonly CalendarEvent[],
  today: Date,
): MonthMarker[] {
  const year = today.getUTCFullYear()
  const currentMonth = today.getUTCMonth() + 1
  return Array.from({ length: 12 }, (_, i) => {
    const month = i + 1
    const overlapping = events.filter((ev) => eventOverlapsMonth(ev, year, month))
    const blockingCount = overlapping.filter((ev) => ev.criticality === "blocking").length
    let state: MonthState
    if (month < currentMonth) state = "past"
    else if (month === currentMonth) state = "now"
    else if (blockingCount > 0) state = "blocking"
    else state = "future"
    return {
      month,
      shortLabel: MONTHS_FR_SHORT[i],
      longLabel: MONTHS_FR_LONG[i],
      state,
      blockingCount,
      totalCount: overlapping.length,
    }
  })
}

const STATE_GLYPH: Record<MonthState, string> = {
  past: "·",
  now: "●",
  blocking: "○",
  future: "·",
}

const STATE_COLOR: Record<MonthState, string> = {
  past: "text-muted-foreground/40",
  now: "text-accent",
  blocking: "text-accent/70",
  future: "text-muted-foreground/50",
}

const STATE_LABEL: Record<MonthState, string> = {
  past: "passé",
  now: "mois en cours",
  blocking: "échéance bloquante",
  future: "à venir",
}

/**
 * Frise des 12 mois — anchor visuel discret au-dessus du contenu.
 *
 * Pas un calendrier interactif ; un repère temporel typographique. L'œil voit
 * en une fraction de seconde *où on est dans l'année* (corail = aujourd'hui)
 * et où sont les *moments forts à venir* (cercles outline corail).
 *
 * Layout :
 *  - Mobile (<sm) : scroll horizontal naturel (touch swipe), pas sticky.
 *  - Desktop (≥sm) : sticky top, backdrop-blur subtil — reste visible
 *    pendant le scroll des sections.
 *
 * Sémantique : <nav> avec aria-label, chaque mois en <li>. Pas de bouton
 * cliquable (pour l'instant) — c'est un anchor visuel passif. Le scroll-to
 * pourra être ajouté en suivi si Matteo le demande.
 */
export function MonthRibbon({
  events,
  audience,
  today,
  etudiantSubcase,
  className,
}: MonthRibbonProps) {
  const filteredEvents = useMemo(
    () => filterByAudience(events, audience, etudiantSubcase),
    [events, audience, etudiantSubcase],
  )
  const markers = useMemo(() => buildMarkers(filteredEvents, today), [filteredEvents, today])

  const year = today.getUTCFullYear()

  return (
    <motion.nav
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6, delay: 1.3, ease: [0.16, 1, 0.3, 1] as const }}
      aria-label={`Aperçu de l'année ${year}`}
      className={cn(
        "sticky top-0 z-20 -mx-4 border-b border-border/40 bg-background/85 backdrop-blur-md sm:-mx-6",
        className,
      )}
    >
      <ol className="flex items-end justify-start gap-1 overflow-x-auto px-4 py-3 sm:justify-between sm:gap-2 sm:px-6">
        {markers.map((m) => {
          const isNow = m.state === "now"
          const ariaLabel = `${m.longLabel} ${year}, ${STATE_LABEL[m.state]}${
            m.blockingCount > 0 ? `, ${m.blockingCount} échéance bloquante` : ""
          }`
          return (
            <li key={m.month} className="flex shrink-0 flex-col items-center gap-1">
              <span
                aria-label={ariaLabel}
                className={cn(
                  "font-heading inline-flex h-5 w-5 items-center justify-center text-[16px] leading-none",
                  STATE_COLOR[m.state],
                )}
              >
                <span aria-hidden="true">{STATE_GLYPH[m.state]}</span>
              </span>
              <span
                className={cn(
                  "text-[10.5px] tabular-nums tracking-wider uppercase",
                  isNow
                    ? "font-semibold text-accent"
                    : m.state === "past"
                      ? "text-muted-foreground/55"
                      : "text-muted-foreground",
                )}
                aria-hidden="true"
              >
                {m.shortLabel}
              </span>
            </li>
          )
        })}
      </ol>
    </motion.nav>
  )
}
