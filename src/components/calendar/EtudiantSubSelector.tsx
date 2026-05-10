"use client"

import type { EtudiantSubcase } from "@/lib/calendar/timeline"
import { cn } from "@/lib/utils"

interface SubcaseDef {
  id: EtudiantSubcase
  label: string
}

const SUBCASES: readonly SubcaseDef[] = [
  { id: "renouvellement", label: "Je continue mon cursus" },
  { id: "m1", label: "Je vise un master" },
  { id: "reorientation", label: "Je me réoriente" },
] as const

interface EtudiantSubSelectorProps {
  value: EtudiantSubcase
  onChange: (next: EtudiantSubcase) => void
}

/**
 * Sélecteur de sous-cas étudiant en pills typographiques minimalistes.
 *
 * Pas de card encadrée, pas d'icône — juste 3 boutons texte, le sélectionné
 * souligné (underline-offset). Pattern signature qui s'efface dans le contenu
 * éditorial environnant.
 *
 * Sémantique conservée : role=radiogroup, aria-checked, tab navigation.
 */
export function EtudiantSubSelector({ value, onChange }: EtudiantSubSelectorProps) {
  return (
    <div role="radiogroup" aria-label="Ta situation cette année">
      <ul className="-mx-1 flex flex-wrap items-center gap-x-2 gap-y-1 sm:gap-x-3">
        {SUBCASES.map((sc, i) => {
          const selected = value === sc.id
          return (
            <li key={sc.id} className="flex items-baseline">
              {i > 0 && (
                <span aria-hidden="true" className="px-1 text-muted-foreground/50">
                  ·
                </span>
              )}
              <button
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onChange(sc.id)}
                className={cn(
                  "focus-ring-strong rounded-sm px-1 py-0.5 text-[15px] transition-colors",
                  selected
                    ? "font-semibold text-ink underline decoration-accent decoration-2 underline-offset-[6px]"
                    : "text-muted-foreground hover:text-ink",
                )}
              >
                {sc.label}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
