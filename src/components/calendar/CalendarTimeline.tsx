"use client"

import { bucketize, getNextEvent } from "@/lib/calendar/buckets"
import {
  type CalendarAudience,
  type CalendarEvent,
  type EtudiantSubcase,
  TIMELINE_2026,
} from "@/lib/calendar/timeline"

import { CalendarBucket } from "./CalendarBucket"
import { EditorialHero } from "./EditorialHero"
import { MonthRibbon } from "./MonthRibbon"

interface CalendarTimelineProps {
  audience: CalendarAudience
  today: Date
  firstName?: string | null
  etudiantSubcase?: EtudiantSubcase
  events?: readonly CalendarEvent[]
}

/**
 * Compose la page : Hero → Frise des mois cliquable → 3 sections.
 *
 * Plus de CrossFlowSection (warnings doublonnaient les events listés).
 * Les warnings utiles (CVEC bloque l'inscription, etc.) restent dans
 * le champ `event.warning` affiché sous chaque ligne concernée.
 */
export function CalendarTimeline({
  audience,
  today,
  firstName,
  etudiantSubcase,
  events = TIMELINE_2026,
}: CalendarTimelineProps) {
  const next = getNextEvent(events, audience, today, etudiantSubcase)
  const buckets = bucketize(events, audience, today, etudiantSubcase)

  const anyVisible =
    buckets.thisWeek.length > 0 ||
    buckets.thisMonth.length > 0 ||
    buckets.later.length > 0

  return (
    <div className="flex flex-col gap-10 sm:gap-12">
      <EditorialHero event={next} today={today} firstName={firstName} />

      <MonthRibbon
        events={events}
        audience={audience}
        today={today}
        etudiantSubcase={etudiantSubcase}
      />

      {anyVisible ? (
        <div className="flex flex-col gap-10 sm:gap-12">
          <CalendarBucket
            eyebrow="Cette semaine"
            events={buckets.thisWeek}
            today={today}
            index={0}
            emptyHint={
              buckets.thisWeek.length === 0 &&
              (buckets.thisMonth.length > 0 || buckets.later.length > 0)
                ? "Rien d'urgent. Profites-en."
                : undefined
            }
          />
          <CalendarBucket
            eyebrow="Ce mois-ci"
            events={buckets.thisMonth}
            today={today}
            index={1}
          />
          <CalendarBucket
            eyebrow="Plus tard"
            events={buckets.later}
            today={today}
            collapsible
            index={2}
          />
        </div>
      ) : (
        <p className="text-[14px] text-muted-foreground">
          Rien à faire pour ton profil en ce moment.
        </p>
      )}

      <SourceFootnote />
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
