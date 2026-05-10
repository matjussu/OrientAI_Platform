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
import { EditorialHero } from "./EditorialHero"
import { MonthRibbon } from "./MonthRibbon"

interface CalendarTimelineProps {
  audience: CalendarAudience
  today: Date
  firstName?: string | null
  etudiantSubcase?: EtudiantSubcase
  events?: readonly CalendarEvent[]
  warnings?: readonly CrossFlowWarning[]
}

/**
 * Compose la page : Hero éditorial → Frise des mois → 3 sections temporelles.
 *
 * Toute la logique (filtrage, classement, criticité) est dans
 * `src/lib/calendar/buckets.ts` — ce composant est purement visuel.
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

  const anyVisible =
    buckets.thisWeek.length > 0 ||
    buckets.thisMonth.length > 0 ||
    buckets.later.length > 0

  const thisWeekIntro = phraseThisWeek(buckets.thisWeek.length)
  const thisMonthIntro = phraseThisMonth(buckets.thisMonth.length)
  const laterIntro = phraseLater(buckets.later.length)

  return (
    <div className="flex flex-col gap-12 sm:gap-16">
      <EditorialHero event={next} today={today} firstName={firstName} />

      <MonthRibbon
        events={events}
        audience={audience}
        today={today}
        etudiantSubcase={etudiantSubcase}
      />

      {activeWarnings.length > 0 && <CrossFlowSection warnings={activeWarnings} />}

      {anyVisible ? (
        <div className="flex flex-col gap-12 sm:gap-14">
          <CalendarBucket
            eyebrow="Cette semaine"
            introduction={thisWeekIntro}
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
            eyebrow="En préparation"
            introduction={thisMonthIntro}
            events={buckets.thisMonth}
            today={today}
            index={1}
          />
          <CalendarBucket
            eyebrow="Plus tard cette année"
            introduction={laterIntro}
            events={buckets.later}
            today={today}
            collapsible
            index={2}
          />
        </div>
      ) : (
        <p className="text-[14px] italic text-muted-foreground">
          Rien à faire pour ton profil en ce moment.
        </p>
      )}

      <SourceFootnote />
    </div>
  )
}

interface CrossFlowSectionProps {
  warnings: readonly CrossFlowWarning[]
}

function CrossFlowSection({ warnings }: CrossFlowSectionProps) {
  return (
    <motion.aside
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5, delay: 0.15 }}
      role="note"
      aria-label="Points de vigilance"
      className="flex flex-col gap-4 border-l-2 border-accent/40 pl-5"
    >
      {warnings.map((w) => (
        <div key={w.id} className="flex flex-col gap-1">
          <p className="font-heading text-[16px] italic leading-snug text-ink sm:text-[18px]">
            {w.title}
          </p>
          <p className="text-[14px] leading-relaxed text-muted-foreground">{w.body}</p>
        </div>
      ))}
    </motion.aside>
  )
}

function SourceFootnote() {
  return (
    <p className="border-t border-border/40 pt-6 text-[12px] italic leading-relaxed text-muted-foreground">
      Sources officielles{" "}
      <span className="font-semibold not-italic">.gouv.fr</span> (Parcoursup, MonMaster,
      etudiant.gouv, CAF). Vérifié le 1<sup>er</sup> mai 2026.
    </p>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Phrases d'intro contextuelles (mots, pas chiffres — moins comptable, plus humain)

function phraseThisWeek(count: number): string {
  if (count === 0) return ""
  if (count === 1) return "Une seule action cette semaine."
  return `${countWord(count)} actions, à traiter en priorité.`
}

function phraseThisMonth(count: number): string {
  if (count === 0) return "Le mois est calme."
  if (count === 1) return "Une étape se prépare."
  return `${countWord(count)} étapes se préparent.`
}

function phraseLater(count: number): string {
  if (count === 0) return ""
  if (count === 1) return "Une étape, plus tard dans l'année."
  return `${countWord(count)} étapes, plus tard dans l'année.`
}

function countWord(n: number): string {
  const WORDS = [
    "Zéro",
    "Une",
    "Deux",
    "Trois",
    "Quatre",
    "Cinq",
    "Six",
    "Sept",
    "Huit",
    "Neuf",
    "Dix",
  ]
  return WORDS[n] ?? String(n)
}
