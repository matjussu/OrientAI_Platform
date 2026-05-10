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

interface EventLineProps {
  event: CalendarEvent
  today: Date
  /** Index dans la liste pour la cascade d'animation. */
  index?: number
}

/**
 * Ligne d'événement — typographique, pas de card-rectangle.
 *
 * Layout :
 *   ◐  Titre serif italic
 *      Action courte (1 phrase, ton bienveillant)
 *      Statut fusionné · ouvrir sur Parcoursup ↗
 *      Warning éventuel en italique discret
 *
 * Plus de border, plus de portail icône SVG, plus de badge criticité visuel.
 * La sémantique passe par le glyph (avec aria-label), le titre, et le
 * lien explicite "ouvrir sur Parcoursup". Le bruit visuel disparaît,
 * l'information reste.
 */
export function EventLine({ event, today, index = 0 }: EventLineProps) {
  const active = isActive(event, today)
  const status = active ? ("active" as const) : ("upcoming" as const)
  const statusLine = formatStatusLine(event, today)
  const portalLabel = PORTAL_LABEL_INLINE[event.portal] ?? event.portal

  return (
    <motion.li
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.45,
        delay: 0.08 + index * 0.05,
        ease: [0.16, 1, 0.3, 1] as const,
      }}
      className={cn(
        "group/event flex items-baseline gap-3 border-t border-border/50 py-5 first:border-t-0 first:pt-0 last:pb-0",
        "sm:gap-4",
      )}
      aria-current={active && event.criticality === "blocking" ? "step" : undefined}
    >
      <EventGlyph
        criticality={event.criticality}
        status={status}
        className="translate-y-[3px]"
      />

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h3 className="font-heading text-[19px] font-normal italic leading-tight text-ink sm:text-[22px]">
          {event.title}
        </h3>

        <p className="text-[14.5px] leading-relaxed text-foreground">
          {event.action}
        </p>

        <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1 pt-1 text-[13px] text-muted-foreground">
          <span>{statusLine}</span>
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
        </p>

        {event.warning && (
          <p className="mt-2 text-[13px] italic leading-relaxed text-muted-foreground">
            {event.warning}
          </p>
        )}
      </div>
    </motion.li>
  )
}
