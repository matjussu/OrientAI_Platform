"use client"

import { motion } from "motion/react"

import { formatStatusLine, isActive } from "@/lib/calendar/buckets"
import type { CalendarEvent, Portal } from "@/lib/calendar/timeline"
import { cn } from "@/lib/utils"

import { EventGlyph } from "./EventGlyph"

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

interface EventCardProps {
  event: CalendarEvent
  today: Date
  /** Index dans la liste pour la cascade d'animation. */
  index?: number
}

/**
 * Card d'échéance — délimitation visuelle claire pour scanner.
 *
 * Layout :
 *   ┌──────────────────────────────────────┐
 *   │ ◐  Titre semibold                    │
 *   │    Action courte                     │
 *   │    Warning éventuel italique muted   │
 *   │    Statut · ouvrir sur Parcoursup ↗ │
 *   └──────────────────────────────────────┘
 *
 * Distinct de l'ancien CalendarItem v1 :
 *   - Pas de border-l-corail (trop "alerte bancaire")
 *   - Pas de label uppercase portail
 *   - Pas de double CTA (bouton outline + texte)
 *   - Hover micro-lift subtle au lieu de shadow-bombing
 */
export function EventCard({ event, today, index = 0 }: EventCardProps) {
  const active = isActive(event, today)
  const status = active ? ("active" as const) : ("upcoming" as const)
  const statusLine = formatStatusLine(event, today)
  const portalLabel = PORTAL_LABEL_INLINE[event.portal] ?? event.portal

  return (
    <motion.li
      id={`event-${event.id}`}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.45,
        delay: 0.06 + index * 0.05,
        ease: [0.16, 1, 0.3, 1] as const,
      }}
      className={cn(
        "group/event scroll-mt-32 rounded-2xl border border-border/60 bg-paper p-5 transition-all sm:p-6",
        "hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_4px_18px_-8px_rgba(31,63,181,0.18)]",
      )}
      aria-current={active && event.criticality === "blocking" ? "step" : undefined}
    >
      <div className="flex items-baseline gap-3 sm:gap-4">
        <EventGlyph
          criticality={event.criticality}
          status={status}
          className="translate-y-[3px]"
        />

        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <h3 className="text-[16px] font-semibold leading-snug text-ink sm:text-[17.5px]">
            {event.title}
          </h3>

          <p className="text-[14.5px] leading-relaxed text-foreground">{event.action}</p>

          {event.warning && (
            <p className="mt-1 text-[13px] italic leading-relaxed text-muted-foreground">
              {event.warning}
            </p>
          )}

          <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1 border-t border-border/40 pt-3 text-[13px] text-muted-foreground">
            <span className="font-medium text-foreground">{statusLine}</span>
            <span aria-hidden="true" className="text-border">
              ·
            </span>
            <a
              href={event.detailUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Ouvrir sur ${portalLabel} (nouvel onglet)`}
              className="focus-ring-strong inline-flex items-center gap-1 rounded text-primary underline-offset-[3px] transition-colors hover:underline"
            >
              ouvrir sur {portalLabel}
              <span aria-hidden="true" className="text-[11px]">
                ↗
              </span>
            </a>
          </div>
        </div>
      </div>
    </motion.li>
  )
}
