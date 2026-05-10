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
 * Sub-selector en pills typo minimalistes au-dessus du hero — pas de card
 * encadrée. Le sub-case par défaut est "renouvellement" (le plus fréquent :
 * étudiant déjà inscrit qui renouvelle DSE/CVEC/APL chaque année).
 */
export function EtudiantCalendar({ today, firstName }: EtudiantCalendarProps) {
  const [subcase, setSubcase] = useState<EtudiantSubcase>("renouvellement")

  return (
    <div className="mx-auto flex w-full max-w-[760px] flex-col gap-6 px-4 py-4 sm:gap-8 sm:px-6 sm:py-6">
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
