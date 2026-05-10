"use client"

import { ExternalLink } from "lucide-react"
import { motion } from "motion/react"

import { formatAbsoluteFr, formatRelativeFr, getDaysUntilEnd, getDaysUntilStart, isActive } from "@/lib/calendar/buckets"
import type { CalendarEvent } from "@/lib/calendar/timeline"
import { cn } from "@/lib/utils"

import { CriticalityBadge } from "./CriticalityBadge"
import { getPortalLabel, PortalIcon } from "./PortalIcon"

interface CalendarItemProps {
  event: CalendarEvent
  today: Date
  /** Index dans la liste pour la cascade d'animation. */
  index?: number
}

/**
 * Carte ligne d'une échéance dans un bucket.
 *
 * Layout :
 *  [icône portail] [titre + portail label]                   [J-N relative]
 *                  [action courte]                            [date absolue]
 *                  [warning éventuel · italique muted]        [badge criticité]
 *                  [→ CTA externe portail]
 */
export function CalendarItem({ event, today, index = 0 }: CalendarItemProps) {
  const active = isActive(event, today)
  const referenceDays = active ? getDaysUntilEnd(event, today) : getDaysUntilStart(event, today)
  const referenceIso = active ? event.end : event.start

  const relative = formatRelativeFr(referenceDays, referenceIso)
  const absolute = formatAbsoluteFr(referenceIso)

  const statusLabel = active ? "En cours · clôture" : referenceDays === 0 ? "Aujourd'hui" : "Ouvre"

  return (
    <motion.li
      initial={{ opacity: 0, y: 6, filter: "blur(3px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{
        duration: 0.5,
        delay: 0.08 + index * 0.05,
        ease: [0.16, 1, 0.3, 1] as const,
      }}
      className={cn(
        "group/item relative flex flex-col gap-3 rounded-2xl border border-border bg-paper p-4 sm:p-5",
        "transition-colors hover:border-primary/40",
      )}
      aria-current={active && event.criticality === "blocking" ? "step" : undefined}
    >
      <div className="flex items-start gap-3 sm:gap-4">
        <PortalIcon portal={event.portal} size="md" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h3 className="font-heading text-[17.5px] font-normal italic leading-tight text-ink sm:text-[19px]">
              {event.title}
            </h3>
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              {getPortalLabel(event.portal)}
            </span>
          </div>
          <p className="text-[14px] leading-relaxed text-foreground">{event.action}</p>
          {event.warning && (
            <p className="mt-1 text-[12.5px] italic text-muted-foreground">⚠ {event.warning}</p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border/70 pt-3">
        <div className="flex flex-col">
          <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
            {statusLabel}
          </span>
          <span className="text-[15px] font-semibold text-ink">{relative}</span>
          <span className="text-[12.5px] text-muted-foreground">{absolute}</span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <CriticalityBadge criticality={event.criticality} />
          <a
            href={event.detailUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Aller sur ${getPortalLabel(event.portal)} pour ${event.title.toLowerCase()}, ouvre dans un nouvel onglet`}
            className={cn(
              "focus-ring-strong inline-flex items-center gap-1.5 rounded-lg border border-primary/20 bg-primary/5 px-3 py-1.5 text-[13px] font-semibold text-primary",
              "transition-colors hover:bg-primary hover:text-primary-foreground",
            )}
          >
            Aller sur {getPortalLabel(event.portal)}
            <ExternalLink aria-hidden="true" className="size-[13px] stroke-[2]" />
          </a>
        </div>
      </div>
    </motion.li>
  )
}
