"use client"

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { Source } from "@/lib/api/schemas"

interface SourceTagProps {
  source: Source
  index: number
}

/**
 * Pill source — bg-soft cream avec dot corail + nom de fiche.
 * Tooltip détaille fiabilité + ID interne.
 */
export function SourceTag({ source, index }: SourceTagProps) {
  const scorePct = Math.round(source.score * 100)
  const reliability = scorePct >= 75 ? "Très fiable" : scorePct >= 50 ? "Fiable" : "Indicative"

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            className="group/source inline-flex items-center gap-2 rounded-full bg-soft px-2.5 py-1 text-[12px] text-ink outline-none transition-all hover:-translate-y-0.5 hover:bg-soft/80 focus-visible:ring-2 focus-visible:ring-ring/40"
          />
        }
      >
        <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-accent" />
        <span className="max-w-[14rem] truncate">{source.fiche_nom}</span>
        <span aria-hidden="true" className="text-[10px] text-muted-foreground">
          [{index + 1}]
        </span>
      </TooltipTrigger>
      <TooltipContent>
        <p className="font-medium">{source.fiche_nom}</p>
        <p className="text-[10px] opacity-80">
          {reliability} · score de pertinence {scorePct}%
        </p>
        <p className="text-[10px] font-mono opacity-60">{source.fiche_id}</p>
      </TooltipContent>
    </Tooltip>
  )
}
