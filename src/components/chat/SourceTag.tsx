"use client"

import { ExternalLink } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import {
  findRecognizedLabel,
  getSourceDisplayName,
  type Source,
} from "@/lib/api/schemas"

interface SourceTagProps {
  source: Source
  index: number
}

/**
 * Pill source — bg-soft cream avec dot corail + nom de fiche enrichi.
 * Format brut OrientIA : `nom — ville` en ligne, badge label institutionnel
 * (SecNumEdu / CTI / RNCP / EUR-ACE / ANSSI) si présent. Tooltip détaille
 * établissement, niveau, type de diplôme, débouchés et lien provenance.
 */
export function SourceTag({ source, index }: SourceTagProps) {
  const displayName = getSourceDisplayName(source)
  const recognizedLabel = findRecognizedLabel(source.labels)

  // Métadonnées secondaires (niveau + type) pour le tooltip
  const niveauDisplay = source.niveau ?? null
  const typeDisplay = source.type_diplome ?? null
  const statutDisplay = source.statut ?? null

  // Provenance : extraire un lien cliquable si présent et bien formé.
  // `source.provenance` est `unknown` (le pipeline OrientIA met soit une URL
  // string, soit un objet `{date, source}`, soit autre chose selon corpus).
  let provenanceUrl: string | null = null
  if (typeof source.provenance === "string") {
    try {
      const url = new URL(source.provenance)
      if (url.protocol === "https:" || url.protocol === "http:") {
        provenanceUrl = source.provenance
      }
    } catch {
      // provenance n'est pas une URL valide — on l'ignore (peut être un nom
      // d'organisme, un chemin interne, etc.)
    }
  }

  // aria-label exhaustif pour lecteurs d'écran
  const ariaParts = [
    `Source ${index + 1}`,
    source.nom,
    source.ville,
    niveauDisplay,
    typeDisplay,
    recognizedLabel ? `labellisée ${recognizedLabel}` : null,
  ].filter(Boolean)
  const ariaLabel = ariaParts.join(", ")

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            aria-label={ariaLabel}
            className={cn(
              "group/source inline-flex items-center gap-2 rounded-full bg-soft px-2.5 py-1 text-[12px] text-ink outline-none transition-all",
              "hover:-translate-y-0.5 hover:bg-soft/80 focus-visible:ring-2 focus-visible:ring-ring/40",
            )}
          />
        }
      >
        <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-accent" />
        <span className="max-w-[16rem] truncate">{displayName}</span>
        {recognizedLabel && (
          <Badge
            variant="outline"
            className="h-4 border-primary/30 bg-primary/5 px-1.5 text-[9px] font-semibold uppercase tracking-wide text-primary"
          >
            {recognizedLabel}
          </Badge>
        )}
        <span aria-hidden="true" className="text-[10px] text-muted-foreground">
          [{index + 1}]
        </span>
      </TooltipTrigger>
      <TooltipContent>
        <p className="font-medium">{source.nom}</p>
        {source.etablissement && source.etablissement !== source.nom && (
          <p className="text-[11px] opacity-80">{source.etablissement}</p>
        )}
        <p className="text-[10px] opacity-70">
          {[source.ville, source.region].filter(Boolean).join(", ") || "—"}
        </p>
        {(niveauDisplay || typeDisplay || statutDisplay) && (
          <p className="mt-1 text-[10px] opacity-80">
            {[niveauDisplay, typeDisplay, statutDisplay].filter(Boolean).join(" · ")}
          </p>
        )}
        {source.debouches && source.debouches.length > 0 && (
          <p className="mt-1 text-[10px] opacity-70">
            Débouchés : {source.debouches.slice(0, 3).join(", ")}
            {source.debouches.length > 3 ? "…" : ""}
          </p>
        )}
        {source.labels && source.labels.length > 0 && (
          <p className="mt-1 text-[10px] opacity-70">
            Labels : {source.labels.join(", ")}
          </p>
        )}
        {provenanceUrl && (
          <a
            href={provenanceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1.5 inline-flex items-center gap-1 text-[10px] text-accent hover:underline"
          >
            Voir la source officielle
            <ExternalLink aria-hidden="true" className="size-2.5" />
          </a>
        )}
      </TooltipContent>
    </Tooltip>
  )
}
