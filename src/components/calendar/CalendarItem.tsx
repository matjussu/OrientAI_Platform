"use client"

import { ExternalLink } from "lucide-react"
import { motion } from "motion/react"

import { formatStatusLine, isActive } from "@/lib/calendar/buckets"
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
 * Ligne d'échéance dans un bucket.
 *
 * Layout simplifié (post-feedback Matteo 2026-05-10) :
 *   [icône portail]  Titre court · [Bloquante]
 *                    Action courte
 *                    ⚠ Warning éventuel
 *   ────────────────────────────────────────────
 *   Clôture dans 21 jours · 31 mai     [Aller sur Parcoursup ↗]
 *
 * Décisions de simplification :
 *  - Pas de label "PARCOURSUP" en haut à droite : l'icône portail à gauche +
 *    le CTA "Aller sur Parcoursup" en bas suffisent (zéro nouvelle info).
 *  - Pas de typo Instrument Serif italic sur le titre : Inter `font-semibold`,
 *    plus lisible quand on lit 5+ items à la suite. La signature serif est
 *    réservée aux gros H1 (page + hero).
 *  - Status fusionné en 1 phrase via `formatStatusLine` (au lieu de 3 lignes
 *    superposées "EN COURS · CLOTURE / Dans 21 jours / 31 mai 2026").
 */
export function CalendarItem({ event, today, index = 0 }: CalendarItemProps) {
  const active = isActive(event, today)
  const statusLine = formatStatusLine(event, today)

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
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
            <h3 className="text-[15.5px] font-semibold leading-snug text-ink sm:text-[16.5px]">
              {event.title}
            </h3>
            <CriticalityBadge criticality={event.criticality} />
          </div>
          <p className="text-[14px] leading-relaxed text-foreground">{event.action}</p>
          {event.warning && (
            <p className="text-[12.5px] italic text-muted-foreground">⚠ {event.warning}</p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border/70 pt-3">
        <span className="text-[13.5px] font-medium text-foreground">{statusLine}</span>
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
    </motion.li>
  )
}
