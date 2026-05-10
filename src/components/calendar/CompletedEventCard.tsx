"use client"

import { CheckCircle2, RotateCcw } from "lucide-react"
import { motion } from "motion/react"

import { useCompletions } from "@/contexts/completions-context"
import { formatCompletedAt } from "@/lib/calendar/completions"
import type { CalendarEvent, Portal } from "@/lib/calendar/timeline"
import { cn } from "@/lib/utils"

const PORTAL_LABEL_INLINE: Record<Portal, string> = {
  parcoursup: "Parcoursup",
  monmaster: "MonMaster",
  dse: "messervices.etudiant.gouv",
  cvec: "cvec.etudiant.gouv",
  caf: "caf.fr",
  ameli: "ameli.fr",
  etablissement: "ton établissement",
  etudiant_gouv: "etudiant.gouv",
}

interface CompletedEventCardProps {
  event: CalendarEvent
  /** Date ISO de complétion (issue de useCompletions). */
  completedAt: string
  /** Index dans la liste pour la cascade d'animation. */
  index?: number
}

/**
 * Card variant pour une démarche déjà faite.
 *
 * Style apaisé (opacity 75%, glyph ✓, titre en weight normal) — l'œil voit
 * que c'est un état archivé sans le confondre avec les démarches actives.
 *
 * `layoutId={event-${id}}` partagé avec EventCard → Framer Motion morphe
 * l'identité visuelle quand la card passe d'une section à l'autre.
 */
export function CompletedEventCard({ event, completedAt, index = 0 }: CompletedEventCardProps) {
  const { markUncompleted } = useCompletions()
  const portalLabel = PORTAL_LABEL_INLINE[event.portal] ?? event.portal
  const completedDate = formatCompletedAt(completedAt)

  return (
    <motion.li
      layout
      layoutId={`event-${event.id}`}
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{
        opacity: 0,
        scale: 0.96,
        transition: { duration: 0.3, ease: [0.4, 0, 0.2, 1] },
      }}
      transition={{
        duration: 0.4,
        delay: 0.04 + index * 0.04,
        layout: { duration: 0.45, ease: [0.16, 1, 0.3, 1] },
        ease: [0.16, 1, 0.3, 1] as const,
      }}
      className={cn(
        "group/done flex items-baseline gap-3 rounded-2xl border border-border/40 bg-soft/30 p-4 transition-colors sm:gap-4 sm:p-5",
        "hover:border-border/70 hover:bg-soft/50",
      )}
    >
      <span
        role="img"
        aria-label="Démarche faite"
        className="inline-flex size-6 shrink-0 items-center justify-center text-accent/80"
      >
        <CheckCircle2 aria-hidden="true" className="size-[18px] stroke-[2]" />
      </span>

      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h3 className="text-[15px] font-medium leading-snug text-foreground/85 line-through decoration-muted-foreground/40 decoration-1 underline-offset-2 sm:text-[16px]">
          {event.title}
        </h3>

        <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-[12.5px] text-muted-foreground">
          {completedDate && (
            <>
              <span>Faite le {completedDate}</span>
              <span aria-hidden="true" className="text-border">
                ·
              </span>
            </>
          )}
          <span>{portalLabel}</span>
        </p>
      </div>

      <button
        type="button"
        onClick={() => markUncompleted(event.id)}
        aria-label={`Marquer ${event.title} comme à refaire`}
        className={cn(
          "focus-ring-strong shrink-0 self-center rounded-md p-1.5 text-muted-foreground/60 opacity-0 transition-all",
          "group-hover/done:opacity-100 hover:bg-background hover:text-foreground focus-visible:opacity-100",
        )}
      >
        <RotateCcw aria-hidden="true" className="size-[14px] stroke-[2.2]" />
      </button>
    </motion.li>
  )
}
