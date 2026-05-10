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

type MonthState = "past" | "now" | "blocking" | "future-actions" | "future-empty"

interface MonthMarker {
  month: number // 1-12
  shortLabel: string
  longLabel: string
  state: MonthState
  totalCount: number
  firstEventId: string | null
}

function eventOverlapsMonth(event: CalendarEvent, year: number, month: number): boolean {
  const monthStart = new Date(Date.UTC(year, month - 1, 1)).getTime()
  const monthEnd = new Date(Date.UTC(year, month, 0)).getTime()
  const evStart = new Date(`${event.start}T00:00:00Z`).getTime()
  const evEnd = new Date(`${event.end}T00:00:00Z`).getTime()
  return evStart <= monthEnd && evEnd >= monthStart
}

function buildMarkers(events: readonly CalendarEvent[], today: Date): MonthMarker[] {
  const year = today.getUTCFullYear()
  const currentMonth = today.getUTCMonth() + 1
  return Array.from({ length: 12 }, (_, i) => {
    const month = i + 1
    const overlapping = events.filter((ev) => eventOverlapsMonth(ev, year, month))
    const blockingCount = overlapping.filter((ev) => ev.criticality === "blocking").length
    const totalCount = overlapping.length
    const firstEventId = overlapping[0]?.id ?? null

    let state: MonthState
    if (month < currentMonth) state = "past"
    else if (month === currentMonth) state = "now"
    else if (blockingCount > 0) state = "blocking"
    else if (totalCount > 0) state = "future-actions"
    else state = "future-empty"

    return {
      month,
      shortLabel: MONTHS_FR_SHORT[i],
      longLabel: MONTHS_FR_LONG[i],
      state,
      totalCount,
      firstEventId,
    }
  })
}

const STATE_COLOR: Record<MonthState, string> = {
  past: "text-muted-foreground/50",
  now: "text-accent",
  blocking: "text-accent",
  "future-actions": "text-primary",
  "future-empty": "text-muted-foreground/35",
}

const STATE_BG: Record<MonthState, string> = {
  past: "bg-muted-foreground/8",
  now: "bg-accent",
  blocking: "bg-transparent ring-2 ring-inset ring-accent/60",
  "future-actions": "bg-primary/10 ring-1 ring-inset ring-primary/30",
  "future-empty": "bg-transparent",
}

const STATE_DOT: Record<MonthState, string> = {
  past: "bg-muted-foreground/40",
  now: "bg-paper",
  blocking: "bg-accent",
  "future-actions": "bg-primary",
  "future-empty": "bg-transparent",
}

function stateLabel(m: MonthMarker): string {
  if (m.state === "past") return "passé"
  if (m.state === "now") return "mois en cours"
  if (m.state === "blocking") return `${m.totalCount} ${m.totalCount === 1 ? "action" : "actions"}, dont au moins une bloquante`
  if (m.state === "future-actions") return `${m.totalCount} ${m.totalCount === 1 ? "action" : "actions"}`
  return "rien à faire"
}

function scrollToEvent(id: string) {
  if (typeof window === "undefined") return
  const el = document.getElementById(`event-${id}`)
  if (!el) return
  el.scrollIntoView({ behavior: "smooth", block: "start" })
  // Focus optionnel : posé sur le ring 2 frames pour signaler visuellement
  // mais le scroll smooth suffit comme feedback UX.
}

/**
 * Frise des 12 mois — boutons cliquables qui scrollent vers la première
 * échéance du mois.
 *
 * Layout :
 *  - Mobile : scroll horizontal (touch swipe), boutons 44×56px tap targets.
 *  - Desktop : sticky-top, justify-between, boutons 56×64px.
 *
 * États visuels (du plus calme au plus saillant) :
 *   future-empty   = point invisible, label muted
 *   past           = pastille grise, label muted
 *   future-actions = pastille bleue + ring, label "(N)" en compteur discret
 *   blocking       = pastille avec ring corail (signal d'attention)
 *   now            = pastille pleine corail (today)
 *
 * RGAA : aria-label complet par bouton ("juin 2026, 3 actions, dont une bloquante").
 * Disabled si totalCount=0 — pas de scroll-to bidon.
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
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.4, ease: [0.16, 1, 0.3, 1] as const }}
      aria-label={`Aperçu de l'année ${year}`}
      className={cn(
        "sticky top-0 z-20 -mx-4 border-y border-border/40 bg-background/90 backdrop-blur-md sm:-mx-6",
        className,
      )}
    >
      <ol className="flex items-stretch justify-start gap-1 overflow-x-auto px-3 py-3 sm:justify-between sm:gap-2 sm:px-6 sm:py-4">
        {markers.map((m) => {
          const disabled = m.firstEventId === null
          const isNow = m.state === "now"
          const ariaLabel = `${m.longLabel} ${year}, ${stateLabel(m)}`
          const handleClick = disabled
            ? undefined
            : () => m.firstEventId && scrollToEvent(m.firstEventId)

          return (
            <li key={m.month} className="flex shrink-0 grow basis-0">
              <button
                type="button"
                onClick={handleClick}
                disabled={disabled}
                aria-label={ariaLabel}
                className={cn(
                  "focus-ring-strong group/month relative flex w-full min-w-[44px] flex-col items-center justify-center gap-1.5 rounded-xl py-2 transition-all sm:min-w-[56px] sm:py-2.5",
                  STATE_BG[m.state],
                  isNow ? "" : "hover:scale-[1.05] active:scale-[0.98]",
                  disabled && "cursor-not-allowed opacity-70",
                )}
              >
                <span className="relative flex h-3 w-3 items-center justify-center sm:h-3.5 sm:w-3.5">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "h-full w-full rounded-full",
                      STATE_DOT[m.state],
                      isNow && "animate-pulse",
                    )}
                  />
                </span>
                <span
                  className={cn(
                    "text-[10.5px] font-semibold uppercase tracking-[0.08em] sm:text-[11.5px]",
                    isNow
                      ? "text-paper"
                      : m.state === "past"
                        ? "text-muted-foreground/55"
                        : STATE_COLOR[m.state],
                  )}
                  aria-hidden="true"
                >
                  {m.shortLabel}
                </span>
                {m.totalCount > 0 && !isNow && (
                  <span
                    className={cn(
                      "text-[9.5px] font-medium tabular-nums sm:text-[10px]",
                      m.state === "past"
                        ? "text-muted-foreground/50"
                        : m.state === "blocking"
                          ? "text-accent/80"
                          : "text-primary/80",
                    )}
                    aria-hidden="true"
                  >
                    {m.totalCount}
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ol>
    </motion.nav>
  )
}
