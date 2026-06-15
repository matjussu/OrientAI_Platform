"use client"

import { cn } from "@/lib/utils"

interface BlockHeadingProps {
  /** Heading brut du bloc, ex "2. Le face a face" ou "Le palmares". */
  heading: string
  className?: string
}

/**
 * Titre de section du mode recit.
 *
 * Les headings du pipeline sont souvent numerotes ("1. D'ou tu pars"). Plutot
 * que d'afficher "1." en texte plat, on isole le numero dans une petite
 * pastille mono (marqueur d'etape) et on rend le titre en gras encre. Si le
 * heading n'est pas numerote, on rend juste le titre.
 *
 * Rendu en <h3> : la page porte le h1/h2, les reponses commencent a h3 (RGAA
 * 9.1, coherent avec le heading-shift de Message.tsx).
 */
export function BlockHeading({ heading, className }: BlockHeadingProps) {
  const match = heading.match(/^\s*(\d+)\s*[.)]\s*(.+)$/)
  const num = match?.[1]
  const text = match?.[2] ?? heading

  return (
    <h3
      className={cn(
        "flex items-baseline gap-2 text-[13px] font-semibold tracking-tight text-ink",
        className,
      )}
    >
      {num && (
        <span
          aria-hidden="true"
          className="font-mono text-[11px] font-semibold tabular-nums text-accent"
        >
          {num.padStart(2, "0")}
        </span>
      )}
      <span className="uppercase tracking-[0.06em] text-muted-foreground">
        {text}
      </span>
    </h3>
  )
}
