"use client"

import { CalendarTimeline } from "./CalendarTimeline"

interface LyceenCalendarProps {
  today: Date
  firstName?: string | null
}

/**
 * Calendrier persona "Lycéen".
 *
 * Pas de header de page — l'EditorialHero du timeline EST le moment d'arrivée
 * éditorial. Un seul h1 par page, pas de redondance d'eyebrow.
 */
export function LyceenCalendar({ today, firstName }: LyceenCalendarProps) {
  return (
    <div className="mx-auto w-full max-w-[760px] px-4 py-4 sm:px-6 sm:py-6">
      <CalendarTimeline audience="lyceen" today={today} firstName={firstName} />
    </div>
  )
}
