"use client"

import { CalendarTimeline } from "./CalendarTimeline"

interface LyceenCalendarProps {
  today: Date
  firstName?: string | null
}

/**
 * Calendrier persona "Lycéen".
 *
 * Breadcrumb explicite en haut ("Calendrier · Lycéen") + EditorialHero comme
 * unique moment d'arrivée. Pas de doublon de h1.
 */
export function LyceenCalendar({ today, firstName }: LyceenCalendarProps) {
  return (
    <div className="mx-auto w-full max-w-[760px] px-4 pb-12 pt-2 sm:px-6 sm:pt-4">
      <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        Calendrier · Lycéen
      </p>
      <div className="mt-1">
        <CalendarTimeline audience="lyceen" today={today} firstName={firstName} />
      </div>
    </div>
  )
}
