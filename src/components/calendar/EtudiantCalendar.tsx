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
 * 3 sous-cas distincts — sélecteur radio en haut. Le sous-cas par défaut est
 * "renouvellement" (le plus fréquent : un étudiant déjà inscrit qui renouvelle
 * DSE, CVEC, APL).
 */
export function EtudiantCalendar({ today, firstName }: EtudiantCalendarProps) {
  const [subcase, setSubcase] = useState<EtudiantSubcase>("renouvellement")

  return (
    <div className="mx-auto w-full max-w-[860px] px-4 py-8 sm:px-6 sm:py-12">
      <motion.header
        initial={{ opacity: 0, y: 6, filter: "blur(3px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] as const }}
        className="mb-7 flex flex-col gap-2.5 sm:mb-9"
      >
        <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
          Calendrier · Étudiant
        </span>
        <h1 className="font-heading text-[36px] font-normal italic leading-[1.05] tracking-[-0.02em] text-ink sm:text-[44px]">
          {firstName ? (
            <>
              Bonjour <span className="text-accent">{firstName}</span>.
            </>
          ) : (
            "Bonjour."
          )}
          <br />
          <span className="text-muted-foreground">Ton année, étape par étape.</span>
        </h1>
        <p className="max-w-[580px] text-[15px] leading-relaxed text-muted-foreground">
          Choisis ta situation pour adapter le calendrier. MonMaster, réorientation Parcoursup ou
          renouvellement DSE/CVEC&nbsp;: chaque parcours a son rythme.
        </p>
      </motion.header>

      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1, ease: [0.16, 1, 0.3, 1] as const }}
        className="mb-8 sm:mb-10"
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
