"use client"

import { ArrowUpRight } from "lucide-react"
import { motion } from "motion/react"

import { formatStatusLine } from "@/lib/calendar/buckets"
import type { CalendarEvent } from "@/lib/calendar/timeline"
import { cn } from "@/lib/utils"

import { getCriticalityLabel } from "./CriticalityBadge"
import { getPortalLabel, PortalIcon } from "./PortalIcon"

interface CalendarHeroProps {
  event: CalendarEvent | null
  today: Date
  firstName?: string | null
}

/**
 * Hero "Prochaine étape".
 *
 * Layout simplifié (post-feedback Matteo 2026-05-10) :
 *   [chip unique : Prochaine étape · Bloquante]
 *   [icône portail XL]
 *   "Titre principal en Instrument Serif italic"  ← signature visuelle gardée
 *   Action courte
 *   ─────
 *   Clôture dans 3 jours · 1ᵉʳ avril    [Aller sur Parcoursup ↗]
 *   ⚠ Warning callout éventuel
 *
 * Réductions de redondance :
 *  - 2 chips ("Prochaine échéance" + criticité) → 1 seul chip concaténé.
 *  - Plus de label uppercase "PARCOURSUP" sous l'icône (l'icône + le CTA suffisent).
 *  - 3 lignes date superposées → 1 phrase via `formatStatusLine`.
 */
export function CalendarHero({ event, today, firstName }: CalendarHeroProps) {
  if (!event) {
    return (
      <motion.section
        initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] as const }}
        aria-label="Prochaine étape"
        className="flex flex-col gap-3 rounded-3xl border border-border bg-paper p-6 sm:p-8"
      >
        <h1 className="font-heading text-[28px] font-normal italic leading-tight text-ink sm:text-[34px]">
          {firstName ? `Tu peux respirer, ${firstName}.` : "Tu peux respirer."}
        </h1>
        <p className="max-w-[540px] text-[15px] leading-relaxed text-muted-foreground">
          Aucune démarche urgente. C&apos;est le bon moment pour explorer ou poser une question à
          OrientAI.
        </p>
      </motion.section>
    )
  }

  const statusLine = formatStatusLine(event, today)
  const portalLabel = getPortalLabel(event.portal)

  return (
    <motion.section
      initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] as const }}
      aria-label="Prochaine étape"
      className={cn(
        "relative flex flex-col gap-5 overflow-hidden rounded-3xl border border-border bg-paper p-6 sm:p-8",
        "border-l-[5px] border-l-accent",
      )}
    >
      <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-accent/10 px-3 py-1 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-accent">
        Prochaine étape · {getCriticalityLabel(event.criticality)}
      </span>

      <div className="flex flex-col gap-3">
        <PortalIcon portal={event.portal} size="lg" />
        <h1 className="font-heading text-[30px] font-normal italic leading-[1.15] tracking-[-0.01em] text-ink sm:text-[40px]">
          {event.title}
        </h1>
        <p className="max-w-[640px] text-[15.5px] leading-relaxed text-foreground">
          {event.action}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border/70 pt-5">
        <span className="text-[15px] font-semibold text-ink" aria-live="polite">
          {statusLine}
        </span>
        <a
          href={event.detailUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Aller sur ${portalLabel}, ouvre dans un nouvel onglet`}
          className={cn(
            "focus-ring-strong inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-3 text-[14.5px] font-semibold text-primary-foreground",
            "transition-all hover:opacity-95 active:scale-[0.99]",
          )}
        >
          Aller sur {portalLabel}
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
