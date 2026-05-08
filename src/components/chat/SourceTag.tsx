"use client"

import { ExternalLink } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import {
  findRecognizedLabel,
  getSourceDisplayName,
  getSourceField,
  getSourceLabels,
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
 *
 * Lecture défensive : la fiche brute est polymorphe (annee parfois number,
 * niveau parfois null, debouches parfois objets, etc.). Tous les accès
 * passent par les helpers `getSourceField` / `getSourceLabels`.
 */
export function SourceTag({ source, index }: SourceTagProps) {
  const displayName = getSourceDisplayName(source)
  const labels = getSourceLabels(source)
  const recognizedLabel = findRecognizedLabel(labels)

  const nom = getSourceField(source, "nom")
  const etablissement = getSourceField(source, "etablissement")
  const ville = getSourceField(source, "ville")
  const region = getSourceField(source, "region")
  const niveau = getSourceField(source, "niveau")
  const typeDip = getSourceField(source, "type_diplome")
  const statut = getSourceField(source, "statut")

  // Débouchés : peuvent être strings simples (onisep) ou objets {metier, ...}
  // (parcoursup). On normalise en strings pour l'affichage tooltip.
  const debouchesRaw = (source as Record<string, unknown>).debouches
  const debouchesDisplay: string[] = Array.isArray(debouchesRaw)
    ? debouchesRaw
        .map((d): string | null => {
          if (typeof d === "string") return d
          if (d && typeof d === "object") {
            const obj = d as Record<string, unknown>
            const v = obj.metier ?? obj.label ?? obj.nom ?? obj.intitule
            return typeof v === "string" ? v : null
          }
          return null
        })
        .filter((s): s is string => s !== null)
    : []

  // Provenance : extraire un lien cliquable si présent et bien formé.
  let provenanceUrl: string | null = null
  const provenanceRaw = (source as Record<string, unknown>).provenance
  if (typeof provenanceRaw === "string") {
    try {
      const url = new URL(provenanceRaw)
      if (url.protocol === "https:" || url.protocol === "http:") {
        provenanceUrl = provenanceRaw
      }
    } catch {
      // pas une URL — on ignore
    }
  }

  // aria-label exhaustif pour lecteurs d'écran
  const ariaParts = [
    `Source ${index + 1}`,
    nom,
    ville,
    niveau,
    typeDip,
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
        <p className="font-medium">{nom ?? displayName}</p>
        {etablissement && etablissement !== nom && (
          <p className="text-[11px] opacity-80">{etablissement}</p>
        )}
        <p className="text-[10px] opacity-70">
          {[ville, region].filter(Boolean).join(", ") || "—"}
        </p>
        {(niveau || typeDip || statut) && (
          <p className="mt-1 text-[10px] opacity-80">
            {[niveau, typeDip, statut].filter(Boolean).join(" · ")}
          </p>
        )}
        {debouchesDisplay.length > 0 && (
          <p className="mt-1 text-[10px] opacity-70">
            Débouchés : {debouchesDisplay.slice(0, 3).join(", ")}
            {debouchesDisplay.length > 3 ? "…" : ""}
          </p>
        )}
        {labels.length > 0 && (
          <p className="mt-1 text-[10px] opacity-70">
            Labels : {labels.join(", ")}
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
