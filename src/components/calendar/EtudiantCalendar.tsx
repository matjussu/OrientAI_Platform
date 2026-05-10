"use client"

import { useState } from "react"
import { motion } from "motion/react"

import type { EtudiantSubcase } from "@/lib/calendar/timeline"

import { CalendarTimeline } from "./CalendarTimeline"
import { EtudiantSubSelector } from "./EtudiantSubSelector"

interface EtudiantCalendarProps {
  today: Date
  firstName?: string | null
}

/**
 * Calendrier persona "Étudiant".
 *
 * Breadcrumb "Calendrier · Étudiant" → sub-selector pills typo → hero éditorial.
 * Sub-case par défaut : "renouvellement" (le plus fréquent).
 */
export function EtudiantCalendar({ today, firstName }: EtudiantCalendarProps) {
  const [subcase, setSubcase] = useState<EtudiantSubcase>("renouvellement")

  return (
    <div className="mx-auto flex w-full max-w-[760px] flex-col gap-5 px-4 pb-12 pt-2 sm:gap-6 sm:px-6 sm:pt-4">
      <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        Calendrier · Étudiant
      </p>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] as const }}
      >
        <EtudiantSubSelector value={subcase} onChange={setSubcase} />
      </motion.div>

      <CalendarTimeline
        audience="etudiant"
        today={today}
        firstName={firstName}
        etudiantSubcase={subcase}
      />
    </div>
  )
}
