"use client"

import { motion } from "motion/react"

import { CalendarTimeline } from "./CalendarTimeline"

interface LyceenCalendarProps {
  today: Date
  firstName?: string | null
}

/**
 * Calendrier persona "Lycéen".
 *
 * Cible : terminale + réorientation L1. Couvre Parcoursup, DSE, CVEC, inscription
 * administrative, APL. Pas de sub-selector — un seul parcours type.
 */
export function LyceenCalendar({ today, firstName }: LyceenCalendarProps) {
  return (
    <div className="mx-auto w-full max-w-[860px] px-4 py-8 sm:px-6 sm:py-12">
      <motion.header
        initial={{ opacity: 0, y: 6, filter: "blur(3px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] as const }}
        className="mb-8 flex flex-col gap-2.5 sm:mb-10"
      >
        <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
          Calendrier · Lycéen
        </span>
        <h1 className="font-heading text-[36px] font-normal italic leading-[1.05] tracking-[-0.02em] text-ink sm:text-[48px]">
          {firstName ? (
            <>
              Ton parcours, <span className="text-accent">{firstName}</span>.
            </>
          ) : (
            "Ton parcours"
          )}
          <br />
          <span className="text-muted-foreground">vu sur 9 mois.</span>
        </h1>
        <p className="max-w-[580px] text-[15px] leading-relaxed text-muted-foreground">
          Parcoursup, DSE, CVEC, inscription, APL. Ces étapes ne se passent pas en parallèle —
          elles s&apos;enchaînent. OrientAI les coordonne pour toi, sans remplacer aucun portail
          officiel.
        </p>
      </motion.header>

      <CalendarTimeline audience="lyceen" today={today} firstName={firstName} />
    </div>
  )
}
