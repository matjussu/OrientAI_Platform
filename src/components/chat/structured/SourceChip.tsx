"use client"

import { ArrowUpRight } from "lucide-react"

import { cn } from "@/lib/utils"

interface SourceChipProps {
  /** Code source brut, ex "S8". */
  code: string
  /**
   * Url cible si connue (resolue depuis le mapping sources de la reponse,
   * ou depuis l'url d'une piste pour le mock). Si null, chip non cliquable.
   */
  url?: string | null
  className?: string
}

/**
 * Chip source compacte et cliquable pour le mode recit.
 *
 * Reprend le langage du SourceTag existant (bg-soft cream + dot corail) mais en
 * version "marqueur de citation" : juste le code [S8]. Quand une url est connue,
 * la chip devient un vrai lien (focus-ring-strong, ouverture nouvel onglet
 * securisee, icone + texte SR conformes RGAA 13.8). Sinon, span statique discret.
 *
 * Pourquoi un dot corail et pas une couleur pleine : le corail est l'accent
 * signature de Direction A reserve aux marqueurs (dot indicator, "AI" wordmark).
 * Une citation est exactement ce type de marqueur - reperable sans crier.
 */
export function SourceChip({ code, url, className }: SourceChipProps) {
  const baseClass = cn(
    "inline-flex items-center gap-1 rounded-full bg-soft px-2 py-0.5",
    "font-mono text-[10.5px] font-medium tracking-tight text-ink/80 tabular-nums",
    "ring-1 ring-foreground/5",
    className,
  )

  if (url) {
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          baseClass,
          "focus-ring-strong group/chip transition-colors duration-150 ease-out",
          "hover:bg-primary/8 hover:text-primary hover:ring-primary/20",
        )}
        aria-label={`Source ${code}, ouvre la reference dans un nouvel onglet`}
      >
        <span aria-hidden="true" className="size-1 rounded-full bg-accent" />
        {code}
        <ArrowUpRight
          aria-hidden="true"
          className="size-2.5 opacity-50 transition-opacity duration-150 ease-out group-hover/chip:opacity-100"
        />
      </a>
    )
  }

  // Pas d'URL reelle -> marqueur de citation STATIQUE, visuellement distinct de
  // la chip cliquable : pas de pilule (bg/ring), pas de dot corail (reserve aux
  // elements actifs/signature), texte muted. Objectif : ne PAS avoir l'air
  // cliquable (retour Matteo iter1 - une source non liee ne doit pas suggerer un
  // lien mort). text-muted-foreground = 5:1 AA (RGAA), reste lisible.
  return (
    <span
      className={cn(
        "inline-flex items-center font-mono text-[10.5px] font-medium tabular-nums text-muted-foreground",
        className,
      )}
      aria-label={`Source ${code}, reference non liee`}
    >
      {code}
    </span>
  )
}

interface SourceChipRowProps {
  codes: string[]
  /** Resolveur code -> url, fourni par le composant racine (mock ou reel). */
  resolveUrl?: (code: string) => string | null
  className?: string
  /** Label prefixe optionnel, ex "Source" / "Sources". */
  withLabel?: boolean
}

/**
 * Rangee de chips sources. N'affiche rien si la liste est vide (pas de
 * conteneur fantome). Le label "Source(s)" est en petites capitales discretes,
 * coherent avec le bloc "Sources" du SourceTag existant.
 */
export function SourceChipRow({
  codes,
  resolveUrl,
  className,
  withLabel = false,
}: SourceChipRowProps) {
  if (codes.length === 0) return null

  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      {withLabel && (
        <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          {codes.length > 1 ? "Sources" : "Source"}
        </span>
      )}
      {codes.map((code) => (
        <SourceChip key={code} code={code} url={resolveUrl?.(code) ?? null} />
      ))}
    </div>
  )
}
