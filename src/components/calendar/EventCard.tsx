"use client"

import { useState } from "react"
import { Check, X } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"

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
 *   3. Click Oui → flash visuel (✓ centré 350ms) + markCompleted
 *      → AnimatePresence du parent joue exit (0.55s, fade + scale + blur)
 *      → la card réapparaît dans "Démarches faites" avec son enter délayé.
 *
 * Pas de `layoutId` cross-section : Framer ne synchronise pas correctement
 * 2 AnimatePresence séparés, source du flicker rencontré. Anims indépendantes
 * mieux timées donnent un résultat plus prévisible.
 */
export function EventCard({ event, today, index = 0 }: EventCardProps) {
  const active = isActive(event, today)
  const status = active ? ("active" as const) : ("upcoming" as const)
  const statusLine = formatStatusLine(event, today)
  const portalLabel = PORTAL_LABEL_INLINE[event.portal] ?? event.portal

  const { markCompleted } = useCompletions()
  const [confirming, setConfirming] = useState(false)
  const [flashing, setFlashing] = useState(false)

  const handleMarkClick = () => setConfirming(true)
  const handleCancel = () => setConfirming(false)
  const handleConfirm = () => {
    setFlashing(true)
    // Flash 350ms puis markCompleted → la card unmount via AnimatePresence
    // (exit 0.55s). Total perçu : ~700ms de "celebration" avant la transition.
    setTimeout(() => {
      markCompleted(event.id)
    }, 350)
  }

  return (
    <motion.li
      id={`event-${event.id}`}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{
        opacity: 0,
        scale: 0.94,
        y: 8,
        filter: "blur(2px)",
        transition: { duration: 0.55, ease: [0.4, 0, 0.2, 1] },
      }}
      transition={{
        duration: 0.45,
        delay: 0.06 + index * 0.05,
        ease: [0.16, 1, 0.3, 1] as const,
      }}
      className={cn(
        "group/event scroll-mt-32 relative overflow-hidden rounded-2xl border border-border/60 bg-paper p-5 transition-colors sm:p-6",
        "hover:border-primary/40 hover:shadow-[0_4px_18px_-8px_rgba(31,63,181,0.18)]",
        flashing && "border-accent/60",
      )}
      aria-current={active && event.criticality === "blocking" ? "step" : undefined}
    >
      {/* Flash overlay — visible 350ms après confirm, donne un feedback "ça a marché" */}
      <AnimatePresence>
        {flashing && (
          <motion.div
            key="flash"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-accent/8 backdrop-blur-[2px]"
          >
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{
                duration: 0.35,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="flex size-16 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-lg"
            >
              <Check aria-hidden="true" className="size-8 stroke-[2.5]" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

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
                disabled={flashing}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className={cn(
                  "focus-ring-strong inline-flex items-center gap-1.5 rounded-lg border border-border/60 bg-background/60 px-3 py-1.5 text-[12.5px] font-medium text-muted-foreground",
                  "transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary",
                  flashing && "cursor-not-allowed opacity-50",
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
                <span className="text-[12.5px] text-muted-foreground">
                  C&apos;est bien fait ?
                </span>
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={flashing}
                  className={cn(
                    "focus-ring-strong inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-[12.5px] font-medium text-muted-foreground",
                    "transition-colors hover:border-muted-foreground/40 hover:text-foreground",
                    flashing && "cursor-not-allowed opacity-50",
                  )}
                  aria-label="Annuler"
                >
                  <X aria-hidden="true" className="size-[13px] stroke-[2.4]" />
                  Non
                </button>
                <button
                  type="button"
                  onClick={handleConfirm}
                  disabled={flashing}
                  className={cn(
                    "focus-ring-strong inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-[12.5px] font-semibold text-accent-foreground",
                    "transition-all hover:opacity-95 active:scale-[0.97]",
                    flashing && "cursor-not-allowed opacity-50",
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
