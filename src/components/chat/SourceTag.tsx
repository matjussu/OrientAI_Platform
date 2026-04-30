"use client"

import { ExternalLink } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { Source } from "@/lib/api/schemas"

interface SourceTagProps {
  source: Source
  index: number
}

export function SourceTag({ source, index }: SourceTagProps) {
  const scorePct = Math.round(source.score * 100)
  const reliability = scorePct >= 75 ? "Très fiable" : scorePct >= 50 ? "Fiable" : "Indicative"

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            className="group/source inline-flex items-center gap-1.5 rounded-full border border-secondary/60 bg-secondary/30 px-3 py-1 text-xs font-medium text-secondary-foreground outline-none transition-all hover:-translate-y-0.5 hover:border-secondary hover:bg-secondary/60 focus-visible:ring-2 focus-visible:ring-accent/40"
          />
        }
      >
        <span className="text-[10px] font-mono opacity-70">[{index + 1}]</span>
        <span className="max-w-[14rem] truncate">{source.fiche_nom}</span>
        <ExternalLink
          aria-hidden="true"
          className="size-3 opacity-50 transition-opacity group-hover/source:opacity-100"
        />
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
