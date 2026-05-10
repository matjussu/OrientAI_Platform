"use client"

import { useMemo, useState } from "react"
import { AnimatePresence, motion } from "motion/react"

import { filterByAudience, getNextEvent, isActive } from "@/lib/calendar/buckets"
import {
  type CalendarAudience,
  type CalendarEvent,
  type EtudiantSubcase,
  TIMELINE_2026,
} from "@/lib/calendar/timeline"

import { EditorialHero } from "./EditorialHero"
import { EventCard } from "./EventCard"
import { eventOverlapsMonth, MonthRibbon } from "./MonthRibbon"
import { SectionEyebrow } from "./SectionEyebrow"

interface CalendarTimelineProps {
  audience: CalendarAudience
  today: Date
  firstName?: string | null
  etudiantSubcase?: EtudiantSubcase
  events?: readonly CalendarEvent[]
}

const MONTHS_FR_LONG = [
  "Janvier",
  "Février",
  "Mars",
  "Avril",
  "Mai",
  "Juin",
  "Juillet",
  "Août",
  "Septembre",
  "Octobre",
  "Novembre",
  "Décembre",
]

/**
 * Compose la page : Hero (action prioritaire) → Frise mois cliquable →
 * Vue dynamique du mois sélectionné.
 *
 * Architecture (redesign feedback Matteo round 3) :
 *   - Le hero reste constant (urgent next action, peu importe le mois exploré)
 *   - La frise filtre la vue principale ; mois courant sélectionné par défaut
 *   - Plus de buckets thisWeek/thisMonth/later — vue mois unique
 *
 * Les events affichés sont triés par date d'ouverture/clôture pertinente
 * pour le mois (start si commence dans le mois, end sinon).
 */
export function CalendarTimeline({
  audience,
  today,
  firstName,
  etudiantSubcase,
  events = TIMELINE_2026,
}: CalendarTimelineProps) {
  const next = getNextEvent(events, audience, today, etudiantSubcase)

  // Mois courant par défaut
  const [selectedMonth, setSelectedMonth] = useState<number>(today.getUTCMonth() + 1)

  // Sort events par date pertinente pour le mois
  const monthEvents = useMemo(() => {
    const filtered = filterByAudience(events, audience, etudiantSubcase)
    const year = today.getUTCFullYear()
    return filtered
      .filter((ev) => eventOverlapsMonth(ev, year, selectedMonth))
      .sort((a, b) => {
        // Critère : événement actif dans le mois en premier, puis tri par date d'ouverture
        const aActive = isActive(a, today)
        const bActive = isActive(b, today)
        if (aActive !== bActive) return aActive ? -1 : 1
        return new Date(a.start).getTime() - new Date(b.start).getTime()
      })
  }, [events, audience, etudiantSubcase, today, selectedMonth])

  const monthLabel = MONTHS_FR_LONG[selectedMonth - 1]
  const year = today.getUTCFullYear()

  return (
    <div className="flex flex-col gap-10 sm:gap-12">
      <EditorialHero event={next} today={today} firstName={firstName} />

      <MonthRibbon
        events={events}
        audience={audience}
        today={today}
        etudiantSubcase={etudiantSubcase}
        selectedMonth={selectedMonth}
        onSelectMonth={setSelectedMonth}
      />

      <MonthSection
        monthLabel={monthLabel}
        year={year}
        events={monthEvents}
        today={today}
        selectedMonth={selectedMonth}
      />

      <SourceFootnote />
    </div>
  )
}

interface MonthSectionProps {
  monthLabel: string
  year: number
  events: readonly CalendarEvent[]
  today: Date
  /** Trigger pour AnimatePresence transitions entre mois. */
  selectedMonth: number
}

function MonthSection({
  monthLabel,
  year,
  events,
  today,
  selectedMonth,
}: MonthSectionProps) {
  return (
    <section aria-label={`Échéances de ${monthLabel} ${year}`} className="flex flex-col gap-5">
      <SectionEyebrow count={events.length}>
        {monthLabel} {year}
      </SectionEyebrow>

      <AnimatePresence mode="wait">
        <motion.div
          key={selectedMonth}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] as const }}
        >
          {events.length > 0 ? (
            <ol className="flex flex-col gap-4">
              {events.map((event, i) => (
                <EventCard key={event.id} event={event} today={today} index={i} />
              ))}
            </ol>
          ) : (
            <EmptyMonth monthLabel={monthLabel} today={today} selectedMonth={selectedMonth} />
          )}
        </motion.div>
      </AnimatePresence>
    </section>
  )
}

interface EmptyMonthProps {
  monthLabel: string
  today: Date
  selectedMonth: number
}

function EmptyMonth({ monthLabel, today, selectedMonth }: EmptyMonthProps) {
  const isPastMonth = selectedMonth < today.getUTCMonth() + 1
  const message = isPastMonth
    ? `Pas d'échéance en ${monthLabel.toLowerCase()}.`
    : `Rien à faire en ${monthLabel.toLowerCase()}. Profites-en.`

  return (
    <div className="rounded-2xl border border-dashed border-border/60 bg-paper/40 px-6 py-10 text-center">
      <p className="text-[14.5px] text-muted-foreground">{message}</p>
    </div>
  )
}

function SourceFootnote() {
  return (
    <p className="border-t border-border/40 pt-6 text-[12px] leading-relaxed text-muted-foreground">
      Sources officielles{" "}
      <span className="font-semibold">.gouv.fr</span> (Parcoursup, MonMaster, etudiant.gouv,
      CAF). Vérifié le 1<sup>er</sup> mai 2026.
    </p>
  )
}
