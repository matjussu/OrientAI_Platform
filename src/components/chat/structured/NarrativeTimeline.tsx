"use client"

import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

interface TimelineStepProps {
  /** Numero d'etape (extrait du heading si dispo, sinon index+1). */
  index: number
  /** Titre de l'etape, deja sans son numero. */
  title: string
  /** Derniere etape -> on n'affiche pas le rail apres le dot. */
  isLast: boolean
  children: ReactNode
}

/**
 * Une etape de la timeline trajectoire.
 *
 * Direction : la trajectoire est une progression dans le temps ("d'ou tu pars"
 * -> "passerelles" -> "le chemin" -> "premier pas"). On materialise cette
 * progression par un rail vertical avec un dot par etape, plutot que par des
 * blocs juxtaposes qui perdraient la lecture sequentielle.
 *
 * Le rail est un gradient subtil primary -> accent (les deux couleurs
 * signature de Direction A) : on "avance" du bleu institutionnel vers le corail
 * du premier pas. Marqueur, pas decoration gratuite.
 */
function TimelineStep({ index, title, isLast, children }: TimelineStepProps) {
  return (
    <li className="relative flex gap-4 pb-6 last:pb-0">
      {/* Colonne rail + dot */}
      <div className="relative flex flex-col items-center">
        <span
          aria-hidden="true"
          className="z-10 flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-[12px] font-semibold tabular-nums text-primary-foreground ring-4 ring-background"
        >
          {index}
        </span>
        {!isLast && (
          <span
            aria-hidden="true"
            className="absolute top-7 bottom-0 w-px bg-gradient-to-b from-primary/40 to-accent/30"
          />
        )}
      </div>

      {/* Contenu de l'etape */}
      <div className="min-w-0 flex-1 pt-0.5">
        <h3 className="mb-1.5 text-[13px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
          {title}
        </h3>
        <div className="flex flex-col gap-3">{children}</div>
      </div>
    </li>
  )
}

interface NarrativeTimelineProps {
  className?: string
  children: ReactNode
}

/**
 * Conteneur de la timeline trajectoire. Sert d'enveloppe <ol> semantique
 * (sequence ordonnee d'etapes) autour des TimelineStep.
 */
export function NarrativeTimeline({ className, children }: NarrativeTimelineProps) {
  return <ol className={cn("flex flex-col", className)}>{children}</ol>
}

NarrativeTimeline.Step = TimelineStep

export { TimelineStep }
