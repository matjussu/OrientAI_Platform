"use client"

import { motion } from "motion/react"

import {
  activeCrossFlowWarnings,
  bucketize,
  getNextEvent,
} from "@/lib/calendar/buckets"
import {
  type CalendarAudience,
  type CalendarEvent,
  CROSS_FLOW_WARNINGS,
  type CrossFlowWarning,
  type EtudiantSubcase,
  TIMELINE_2026,
} from "@/lib/calendar/timeline"

import { CalendarBucket } from "./CalendarBucket"
import { CalendarHero } from "./CalendarHero"
import { WarningCallout } from "./WarningCallout"

interface CalendarTimelineProps {
  audience: CalendarAudience
  today: Date
  firstName?: string | null
  etudiantSubcase?: EtudiantSubcase
  /**
   * Permet d'injecter une source de données alternative dans les tests
   * ou les démos. Par défaut consomme `TIMELINE_2026`.
   */
  events?: readonly CalendarEvent[]
  warnings?: readonly CrossFlowWarning[]
}

/**
 * Compose le hero + warnings cross-flow + 3 buckets temporels.
 *
 * Couche fine — la logique de filtrage / classement est dans `buckets.ts`.
 * Garantit que LyceenCalendar et EtudiantCalendar restent triviaux.
 */
export function CalendarTimeline({
  audience,
  today,
  firstName,
  etudiantSubcase,
  events = TIMELINE_2026,
  warnings = CROSS_FLOW_WARNINGS,
}: CalendarTimelineProps) {
  const next = getNextEvent(events, audience, today, etudiantSubcase)
  const buckets = bucketize(events, audience, today, etudiantSubcase)
  const activeWarnings = activeCrossFlowWarnings(warnings, audience, today)

  const hasAnyVisibleEvent =
    buckets.thisWeek.length > 0 ||
    buckets.thisMonth.length > 0 ||
    buckets.later.length > 0

  return (
    <div className="flex flex-col gap-8 sm:gap-10">
      <CalendarHero event={next} today={today} firstName={firstName} />

      {activeWarnings.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="flex flex-col gap-3"
        >
          {activeWarnings.map((w, i) => (
            <WarningCallout key={w.id} warning={w} index={i} />
          ))}
        </motion.div>
      )}

      {hasAnyVisibleEvent ? (
        <div className="flex flex-col gap-8">
          <CalendarBucket
            title="Cette semaine"
            subtitle="À traiter en priorité"
            events={buckets.thisWeek}
            today={today}
            index={0}
            emptyHint={
              buckets.thisWeek.length === 0 &&
              (buckets.thisMonth.length > 0 || buckets.later.length > 0)
                ? "Rien d'urgent cette semaine. Profites-en."
                : undefined
            }
          />
          <CalendarBucket
            title="Ce mois-ci"
            subtitle="À préparer dès maintenant"
            events={buckets.thisMonth}
            today={today}
            index={1}
          />
          <CalendarBucket
            title="Plus tard cette année"
            subtitle="On y arrivera. Ouvre quand tu veux jeter un œil."
            events={buckets.later}
            today={today}
            collapsible
            index={2}
          />
        </div>
      ) : (
        <p className="rounded-2xl border border-dashed border-border bg-paper/60 px-5 py-10 text-center text-[14px] text-muted-foreground">
          Aucune échéance n&apos;est ouverte pour ton profil en ce moment.
        </p>
      )}

      <SourceFootnote />
    </div>
  )
}

function SourceFootnote() {
  return (
    <p className="border-t border-border/70 pt-4 text-[12px] leading-relaxed text-muted-foreground">
      Sources&nbsp;: <a href="https://www.parcoursup.gouv.fr/calendrier" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-foreground">parcoursup.gouv.fr</a>,{" "}
      <a href="https://information.monmaster.gouv.fr/calendrier/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-foreground">monmaster.gouv.fr</a>,{" "}
      <a href="https://www.messervices.etudiant.gouv.fr/envole/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-foreground">messervices.etudiant.gouv.fr</a>,{" "}
      <a href="https://cvec.etudiant.gouv.fr/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-foreground">cvec.etudiant.gouv.fr</a>,{" "}
      <a href="https://www.caf.fr/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-foreground">caf.fr</a>. Dernière vérification&nbsp;: 1<sup>er</sup> mai 2026. OrientAI ne stocke aucune donnée saisie sur ces portails.
    </p>
  )
}
