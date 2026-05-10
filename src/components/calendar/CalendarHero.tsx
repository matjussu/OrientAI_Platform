"use client"

import { ArrowUpRight, Sparkle } from "lucide-react"
import { motion } from "motion/react"

import {
  formatAbsoluteFr,
  formatRelativeFr,
  getDaysUntilEnd,
  getDaysUntilStart,
  isActive,
} from "@/lib/calendar/buckets"
import type { CalendarEvent } from "@/lib/calendar/timeline"
import { cn } from "@/lib/utils"

import { CriticalityBadge } from "./CriticalityBadge"
import { getPortalLabel, PortalIcon } from "./PortalIcon"

interface CalendarHeroProps {
  event: CalendarEvent | null
  today: Date
  firstName?: string | null
}

/**
 * Hero "Prochaine échéance".
 *
 * - Si pas d'événement actif/à venir, affiche un fallback bienveillant.
 * - Sinon, met l'événement en grand avec date relative + CTA portail externe.
 * - `aria-live="polite"` sur le compteur car la date relative peut changer (pas
 *   d'animation timer côté client, juste statique au render).
 */
export function CalendarHero({ event, today, firstName }: CalendarHeroProps) {
  if (!event) {
    return (
      <motion.section
        initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] as const }}
        aria-label="Prochaine échéance"
        className="flex flex-col gap-3 rounded-3xl border border-border bg-paper p-6 sm:p-8"
      >
        <span className="inline-flex items-center gap-2 self-start rounded-full bg-soft px-3 py-1 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          <Sparkle aria-hidden="true" className="size-3" />
          Pas d&apos;échéance imminente
        </span>
        <h1 className="font-heading text-[28px] font-normal italic leading-tight text-ink sm:text-[34px]">
          {firstName ? `Tu peux respirer, ${firstName}.` : "Tu peux respirer."}
        </h1>
        <p className="max-w-[540px] text-[15px] leading-relaxed text-muted-foreground">
          Aucune démarche urgente cette semaine. C&apos;est le bon moment pour explorer tes
          formations ou poser une question à OrientAI.
        </p>
      </motion.section>
    )
  }

  const active = isActive(event, today)
  const referenceDays = active ? getDaysUntilEnd(event, today) : getDaysUntilStart(event, today)
  const referenceIso = active ? event.end : event.start

  const relative = formatRelativeFr(referenceDays, referenceIso)
  const absolute = formatAbsoluteFr(referenceIso)

  const statusLabel = active
    ? "En cours · clôture"
    : referenceDays === 0
      ? "Aujourd'hui"
      : "Ouverture"

  return (
    <motion.section
      initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] as const }}
      aria-label="Prochaine échéance"
      className={cn(
        "relative flex flex-col gap-5 overflow-hidden rounded-3xl border border-border bg-paper p-6 sm:p-8",
        "border-l-[5px] border-l-accent",
      )}
    >
      <div className="flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-2 rounded-full bg-accent/10 px-3 py-1 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-accent">
          Prochaine échéance
        </span>
        <CriticalityBadge criticality={event.criticality} />
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <PortalIcon portal={event.portal} size="lg" />
          <span className="text-[13.5px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
            {getPortalLabel(event.portal)}
          </span>
        </div>
        <h1 className="font-heading text-[30px] font-normal italic leading-[1.15] tracking-[-0.01em] text-ink sm:text-[40px]">
          {event.title}
        </h1>
        <p className="max-w-[640px] text-[15.5px] leading-relaxed text-foreground">
          {event.action}
        </p>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-4 border-t border-border/70 pt-5">
        <div className="flex flex-col" aria-live="polite">
          <span className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            {statusLabel}
          </span>
          <span className="font-heading text-[28px] font-normal italic leading-none text-ink sm:text-[32px]">
            {relative}
          </span>
          <span className="mt-0.5 text-[13.5px] text-muted-foreground">{absolute}</span>
        </div>
        <a
          href={event.detailUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Aller sur ${getPortalLabel(event.portal)}, ouvre dans un nouvel onglet`}
          className={cn(
            "focus-ring-strong inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-3 text-[14.5px] font-semibold text-primary-foreground",
            "transition-all hover:opacity-95 active:scale-[0.99]",
          )}
        >
          Aller sur {getPortalLabel(event.portal)}
          <ArrowUpRight aria-hidden="true" className="size-4 stroke-[2]" />
        </a>
      </div>

      {event.warning && (
        <p className="-mt-1 rounded-xl border border-accent/20 bg-accent/5 px-4 py-3 text-[13.5px] leading-relaxed text-foreground">
          <span className="font-semibold text-accent">À savoir : </span>
          {event.warning}
        </p>
      )}
    </motion.section>
  )
}
