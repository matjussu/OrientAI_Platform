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
  /** Mois sélectionné (1-12). */
  selectedMonth: number
  /** Callback déclenché au click sur un mois (1-12). */
  onSelectMonth: (month: number) => void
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

interface MonthMarker {
  month: number // 1-12
  shortLabel: string
  longLabel: string
  isPast: boolean
  isCurrent: boolean
  hasBlocking: boolean
  totalCount: number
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
    return {
      month,
      shortLabel: MONTHS_FR_SHORT[i],
      longLabel: MONTHS_FR_LONG[i],
      isPast: month < currentMonth,
      isCurrent: month === currentMonth,
      hasBlocking: overlapping.some((ev) => ev.criticality === "blocking"),
      totalCount: overlapping.length,
    }
  })
}

/**
 * Frise des 12 mois — sélecteur actif (filtre la liste en dessous).
 *
 * Click sur un mois → setSelectedMonth(month). La vue principale s'adapte
 * pour ne montrer QUE les events qui touchent ce mois. Plus de scroll-to,
 * c'est de la vraie nav.
 *
 * États visuels :
 *   - Selected      : ring corail épais + bg accent/10 (signal fort)
 *   - Current month : pastille pleine corail (today indicator)
 *   - Past          : muted léger
 *   - Has blocking  : compteur en corail
 *   - Future plain  : compteur en bleu
 *   - Empty         : disabled (cursor not-allowed)
 *
 * RGAA : role=tablist + aria-selected sur les boutons (pattern tabs).
 */
export function MonthRibbon({
  events,
  audience,
  today,
  etudiantSubcase,
  selectedMonth,
  onSelectMonth,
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
      aria-label={`Aperçu de l'année ${year}, sélecteur de mois`}
      className={cn(
        "sticky top-0 z-20 -mx-4 border-y border-border/40 bg-background/90 backdrop-blur-md sm:-mx-6",
        className,
      )}
    >
      <ol
        role="tablist"
        aria-label="Mois de l'année"
        className="flex items-stretch justify-start gap-1 overflow-x-auto px-3 py-3 sm:justify-between sm:gap-2 sm:px-6 sm:py-4"
      >
        {markers.map((m) => {
          const isSelected = m.month === selectedMonth
          const disabled = m.totalCount === 0 && !m.isCurrent

          return (
            <li key={m.month} className="flex shrink-0 grow basis-0">
              <button
                type="button"
                role="tab"
                aria-selected={isSelected}
                disabled={disabled}
                onClick={() => onSelectMonth(m.month)}
                aria-label={`${m.longLabel} ${year}, ${m.totalCount} ${
                  m.totalCount === 1 ? "action" : "actions"
                }${m.hasBlocking ? ", dont une bloquante" : ""}`}
                className={cn(
                  "focus-ring-strong group/month relative flex w-full min-w-[44px] flex-col items-center justify-center gap-1.5 rounded-xl py-2 transition-all sm:min-w-[56px] sm:py-2.5",
                  // Background
                  isSelected
                    ? "bg-accent/10 ring-2 ring-inset ring-accent"
                    : m.isCurrent
                      ? "bg-accent/5"
                      : disabled
                        ? "bg-transparent"
                        : "bg-transparent hover:bg-muted-foreground/8",
                  // Hover/active microinteraction
                  !disabled && !isSelected && "active:scale-[0.97]",
                  disabled && "cursor-not-allowed opacity-60",
                )}
              >
                {/* Dot — taille et couleur signalent l'état */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "h-2.5 w-2.5 rounded-full",
                    m.isCurrent
                      ? "bg-accent"
                      : m.hasBlocking
                        ? "bg-accent/70"
                        : m.totalCount > 0
                          ? "bg-primary/70"
                          : m.isPast
                            ? "bg-muted-foreground/30"
                            : "bg-transparent ring-1 ring-inset ring-muted-foreground/20",
                  )}
                />

                {/* Label mois */}
                <span
                  className={cn(
                    "text-[10.5px] font-semibold uppercase tracking-[0.08em] sm:text-[11.5px]",
                    isSelected
                      ? "text-accent"
                      : m.isCurrent
                        ? "text-accent"
                        : m.isPast
                          ? "text-muted-foreground/55"
                          : "text-foreground",
                  )}
                  aria-hidden="true"
                >
                  {m.shortLabel}
                </span>

                {/* Compteur d'actions */}
                {m.totalCount > 0 && (
                  <span
                    className={cn(
                      "text-[9.5px] font-medium tabular-nums sm:text-[10px]",
                      isSelected
                        ? "text-accent"
                        : m.hasBlocking
                          ? "text-accent/75"
                          : m.isPast
                            ? "text-muted-foreground/50"
                            : "text-primary/75",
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

// Re-export the helper utility for consumers that need to filter by month.
export { eventOverlapsMonth }
