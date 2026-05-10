"use client"

import { useState } from "react"
import { Check, X } from "lucide-react"
import { motion } from "motion/react"

import { useCompletions } from "@/contexts/completions-context"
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
 * Card d'échéance — avec bouton "Marquer comme fait" + confirmation inline.
 *
 * Flow de complétion :
 *   1. Idle : bouton discret "Marquer comme fait" en bas
 *   2. Confirm : 2 boutons côte à côte "Oui, c'est fait" + "Annuler"
 *   3. Click Oui → markCompleted(event.id) → la card disparaît du flux
 *      principal (AnimatePresence du parent) et réapparaît dans
 *      "Démarches faites".
 *
 * Pas de modal — confirmation inline pour ne pas interrompre.
 *
 * `layoutId={event-${id}}` permet à Framer Motion de morphir l'identité
 * visuelle de la card entre les sections "à faire" et "faites" (smooth
 * cross-section transition).
 */
export function EventCard({ event, today, index = 0 }: EventCardProps) {
  const active = isActive(event, today)
  const status = active ? ("active" as const) : ("upcoming" as const)
  const statusLine = formatStatusLine(event, today)
  const portalLabel = PORTAL_LABEL_INLINE[event.portal] ?? event.portal

  const { markCompleted } = useCompletions()
  const [confirming, setConfirming] = useState(false)

  const handleMarkClick = () => setConfirming(true)
  const handleCancel = () => setConfirming(false)
  const handleConfirm = () => {
    markCompleted(event.id)
    // Le state local retombe à idle ; quand la card revient (revert),
    // elle ne sera pas en mode confirming par défaut.
    setConfirming(false)
  }

  return (
    <motion.li
      layout
      layoutId={`event-${event.id}`}
      id={`event-${event.id}`}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{
        opacity: 0,
        scale: 0.92,
        filter: "blur(2px)",
        transition: { duration: 0.35, ease: [0.4, 0, 0.2, 1] },
      }}
      transition={{
        duration: 0.45,
        delay: 0.06 + index * 0.05,
        layout: { duration: 0.45, ease: [0.16, 1, 0.3, 1] },
        ease: [0.16, 1, 0.3, 1] as const,
      }}
      className={cn(
        "group/event scroll-mt-32 rounded-2xl border border-border/60 bg-paper p-5 transition-colors sm:p-6",
        "hover:border-primary/40 hover:shadow-[0_4px_18px_-8px_rgba(31,63,181,0.18)]",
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

          {/* Action complete — idle ou confirming */}
          <div className="mt-3 flex items-center justify-end gap-2">
            {!confirming ? (
              <motion.button
                key="idle"
                type="button"
                onClick={handleMarkClick}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className={cn(
                  "focus-ring-strong inline-flex items-center gap-1.5 rounded-lg border border-border/60 bg-background/60 px-3 py-1.5 text-[12.5px] font-medium text-muted-foreground",
                  "transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary",
                )}
                aria-label={`Marquer comme fait : ${event.title}`}
              >
                <Check aria-hidden="true" className="size-[13px] stroke-[2.4]" />
                Marquer comme fait
              </motion.button>
            ) : (
              <motion.div
                key="confirm"
                initial={{ opacity: 0, x: 4 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 4 }}
                transition={{ duration: 0.2 }}
                className="flex items-center gap-2"
                role="group"
                aria-label="Confirmer la complétion"
              >
                <span className="text-[12.5px] text-muted-foreground">C&apos;est bien fait ?</span>
                <button
                  type="button"
                  onClick={handleCancel}
                  className={cn(
                    "focus-ring-strong inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-[12.5px] font-medium text-muted-foreground",
                    "transition-colors hover:border-muted-foreground/40 hover:text-foreground",
                  )}
                  aria-label="Annuler"
                >
                  <X aria-hidden="true" className="size-[13px] stroke-[2.4]" />
                  Non
                </button>
                <button
                  type="button"
                  onClick={handleConfirm}
                  className={cn(
                    "focus-ring-strong inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-[12.5px] font-semibold text-accent-foreground",
                    "transition-all hover:opacity-95 active:scale-[0.97]",
                  )}
                  aria-label="Oui, c'est fait"
                >
                  <Check aria-hidden="true" className="size-[13px] stroke-[2.4]" />
                  Oui, fait
                </button>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </motion.li>
  )
}
