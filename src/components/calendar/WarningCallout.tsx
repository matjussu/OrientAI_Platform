"use client"

import { Lightbulb } from "lucide-react"
import { motion } from "motion/react"

import type { CrossFlowWarning } from "@/lib/calendar/timeline"

interface WarningCalloutProps {
  warning: CrossFlowWarning
  index?: number
}

/**
 * Bandeau "piège classique" cross-flow (ex : DSE pendant Parcoursup, CVEC avant inscription).
 *
 * Ton délibérément bienveillant, **pas alarmant** — un coup de pouce d'un copain
 * informé, pas un buzzer. Distinct du `CriticalityBadge` qui flag des deadlines.
 */
export function WarningCallout({ warning, index = 0 }: WarningCalloutProps) {
  return (
    <motion.aside
      role="note"
      aria-label={warning.title}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.5,
        delay: 0.1 + index * 0.05,
        ease: [0.16, 1, 0.3, 1] as const,
      }}
      className="flex items-start gap-3 rounded-2xl border border-primary/15 bg-primary/5 p-4 sm:p-5"
    >
      <span
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"
      >
        <Lightbulb className="size-[17px]" />
      </span>
      <div className="flex flex-col gap-1">
        <p className="text-[14.5px] font-semibold text-ink">{warning.title}</p>
        <p className="text-[13.5px] leading-relaxed text-muted-foreground">{warning.body}</p>
      </div>
    </motion.aside>
  )
}
