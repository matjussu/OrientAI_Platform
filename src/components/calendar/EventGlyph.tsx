import type { Criticality } from "@/lib/calendar/timeline"
import { cn } from "@/lib/utils"

export type GlyphStatus = "active" | "upcoming"

interface EventGlyphProps {
  criticality: Criticality
  status: GlyphStatus
  className?: string
}

/**
 * Glyph minimaliste qui remplace l'ancien duo (badge criticité + icône portail).
 *
 * Sémantique compactée en un seul caractère :
 *   - bloquant actif    → ● plein corail
 *   - bloquant upcoming → ○ outline corail
 *   - important actif   → ◐ demi bleu marine
 *   - important upcoming → ◌ pointillé bleu
 *   - recommandé        → · point gris
 *
 * RGAA : aria-label explicite ("Bloquant, en cours") — le glyph seul ne porte
 * pas l'information (préfixe textuel obligatoire pour screen readers, RGAA 9.3).
 *
 * Choix typographique : on hérite `font-heading` (Instrument Serif) pour des
 * glyphs Unicode cohérents et chaleureux — la font système varie sinon.
 */
const SHAPES: Record<Criticality, Record<GlyphStatus, string>> = {
  blocking: { active: "●", upcoming: "○" },
  important: { active: "◐", upcoming: "◌" },
  recommended: { active: "·", upcoming: "·" },
}

const COLORS: Record<Criticality, string> = {
  blocking: "text-accent",
  important: "text-primary",
  recommended: "text-muted-foreground",
}

const A11Y_LABELS: Record<Criticality, Record<GlyphStatus, string>> = {
  blocking: {
    active: "Bloquant, en cours",
    upcoming: "Bloquant, à venir",
  },
  important: {
    active: "Important, en cours",
    upcoming: "Important, à venir",
  },
  recommended: {
    active: "Recommandé",
    upcoming: "Recommandé",
  },
}

export function EventGlyph({ criticality, status, className }: EventGlyphProps) {
  return (
    <span
      role="img"
      aria-label={A11Y_LABELS[criticality][status]}
      className={cn(
        "font-heading inline-flex size-6 shrink-0 items-center justify-center text-[20px] leading-none",
        COLORS[criticality],
        className,
      )}
    >
      <span aria-hidden="true">{SHAPES[criticality][status]}</span>
    </span>
  )
}
