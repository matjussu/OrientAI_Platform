"use client"

import { useMemo, useState } from "react"
import { AnimatePresence, motion } from "motion/react"

import { useCompletions } from "@/contexts/completions-context"
import { filterByAudience, getNextEvent, isActive } from "@/lib/calendar/buckets"
import { computeHiddenIds } from "@/lib/calendar/completions"
import {
  type CalendarAudience,
  type CalendarEvent,
  type EtudiantSubcase,
  TIMELINE_2026,
} from "@/lib/calendar/timeline"

import { CompletedEventCard } from "./CompletedEventCard"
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
 * Compose la page : Hero → Frise mois (filtre actif) → Vue mois → Faites.
 *
 * Règles de filtrage centralisées via `computeHiddenIds` :
 *   - événements explicitement marqués comme faits → cachés du flux principal
 *   - événements superseded par un fait (ex: DSE-tardif quand DSE est fait)
 *     → cachés silencieusement, n'apparaissent pas non plus dans "Faites"
 *
 * Le hero, la frise et la vue mois consomment `eventsActive`.
 * La section "Démarches faites" en bas reprend tous les events explicitement
 * cochés (pas les superseded) — sentiment d'avancement cumulé.
 */
export function CalendarTimeline({
  audience,
  today,
  firstName,
  etudiantSubcase,
  events = TIMELINE_2026,
}: CalendarTimelineProps) {
  const { isCompleted, completions, hydrated } = useCompletions()

  // Pendant l'hydratation, on rend tout en actif (cohérence SSR / CSR).
  const hiddenIds = useMemo(() => {
    if (!hydrated) return new Set<string>()
    return computeHiddenIds(events, isCompleted)
  }, [events, isCompleted, hydrated])

  const eventsActive = useMemo(
    () => events.filter((ev) => !hiddenIds.has(ev.id)),
    [events, hiddenIds],
  )

  const eventsCompleted = useMemo(() => {
    if (!hydrated) return []
    const filtered = filterByAudience(events, audience, etudiantSubcase)
    return filtered
      .filter((ev) => isCompleted(ev.id))
      .map((ev) => ({
        event: ev,
        completedAt: completions[ev.id]?.completedAt ?? "",
      }))
      .sort((a, b) => b.completedAt.localeCompare(a.completedAt)) // récent en haut
  }, [events, audience, etudiantSubcase, isCompleted, completions, hydrated])

  // Hero ignore les complétés (et superseded)
  const next = getNextEvent(eventsActive, audience, today, etudiantSubcase)

  // Mois courant par défaut
  const [selectedMonth, setSelectedMonth] = useState<number>(today.getUTCMonth() + 1)

  const monthEvents = useMemo(() => {
    const filtered = filterByAudience(eventsActive, audience, etudiantSubcase)
    const year = today.getUTCFullYear()
    return filtered
      .filter((ev) => eventOverlapsMonth(ev, year, selectedMonth))
      .sort((a, b) => {
        const aActive = isActive(a, today)
        const bActive = isActive(b, today)
        if (aActive !== bActive) return aActive ? -1 : 1
        return new Date(a.start).getTime() - new Date(b.start).getTime()
      })
  }, [eventsActive, audience, etudiantSubcase, today, selectedMonth])

  const monthLabel = MONTHS_FR_LONG[selectedMonth - 1]
  const year = today.getUTCFullYear()

  return (
    <div className="flex flex-col gap-10 sm:gap-12">
      <EditorialHero event={next} today={today} firstName={firstName} />

      <MonthRibbon
        events={eventsActive}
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

      {eventsCompleted.length > 0 && <CompletedSection items={eventsCompleted} />}

      <SourceFootnote />
    </div>
  )
}

interface MonthSectionProps {
  monthLabel: string
  year: number
  events: readonly CalendarEvent[]
  today: Date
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

      <ol className="flex flex-col gap-4">
        <AnimatePresence mode="popLayout" initial={false}>
          {events.length > 0 ? (
            events.map((event, i) => (
              <EventCard key={event.id} event={event} today={today} index={i} />
            ))
          ) : (
            <EmptyMonth
              key={`empty-${selectedMonth}`}
              monthLabel={monthLabel}
              today={today}
              selectedMonth={selectedMonth}
            />
          )}
        </AnimatePresence>
      </ol>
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
    <motion.li
      key={`empty-${selectedMonth}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="rounded-2xl border border-dashed border-border/60 bg-paper/40 px-6 py-10 text-center"
    >
      <p className="text-[14.5px] text-muted-foreground">{message}</p>
    </motion.li>
  )
}

interface CompletedSectionProps {
  items: readonly { event: CalendarEvent; completedAt: string }[]
}

function CompletedSection({ items }: CompletedSectionProps) {
  return (
    <section
      aria-label="Démarches déjà faites"
      className="flex flex-col gap-5 border-t border-border/40 pt-8"
    >
      <SectionEyebrow count={items.length}>Démarches faites</SectionEyebrow>
      <ol className="flex flex-col gap-3">
        <AnimatePresence mode="popLayout" initial={false}>
          {items.map(({ event, completedAt }) => (
            <CompletedEventCard
              key={event.id}
              event={event}
              completedAt={completedAt}
            />
          ))}
        </AnimatePresence>
      </ol>
    </section>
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
