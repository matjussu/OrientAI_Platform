"use client"

import { Building2, GraduationCap, RefreshCcw } from "lucide-react"

import type { EtudiantSubcase } from "@/lib/calendar/timeline"
import { cn } from "@/lib/utils"

interface SubcaseDef {
  id: EtudiantSubcase
  label: string
  hint: string
  Icon: typeof Building2
}

const SUBCASES: readonly SubcaseDef[] = [
  {
    id: "renouvellement",
    label: "Je continue mon cursus",
    hint: "Renouvellement annuel (DSE, CVEC, APL)",
    Icon: RefreshCcw,
  },
  {
    id: "m1",
    label: "Je vise un master",
    hint: "Candidatures MonMaster (L3 → M1)",
    Icon: Building2,
  },
  {
    id: "reorientation",
    label: "Je veux me réorienter",
    hint: "Retour Parcoursup ou changement de filière",
    Icon: GraduationCap,
  },
] as const

interface EtudiantSubSelectorProps {
  value: EtudiantSubcase
  onChange: (next: EtudiantSubcase) => void
}

/**
 * Sélecteur radio des 3 sous-cas étudiant.
 * State local de la page (pas persisté en profile — c'est un sous-cas temporaire).
 *
 * Pattern cohérent avec OnboardingClient : role="radiogroup" + role="radio" sur
 * les boutons + `aria-checked`. Les screen readers annoncent "1 sur 3" gratis.
 */
export function EtudiantSubSelector({ value, onChange }: EtudiantSubSelectorProps) {
  return (
    <fieldset className="flex flex-col gap-2.5">
      <legend className="text-[13.5px] font-semibold text-ink">
        Quelle est ta situation cette année&nbsp;?
      </legend>
      <div role="radiogroup" className="grid gap-2 sm:grid-cols-3">
        {SUBCASES.map((sc) => {
          const selected = value === sc.id
          const Icon = sc.Icon
          return (
            <button
              key={sc.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(sc.id)}
              className={cn(
                "focus-ring-strong group/sub flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-left transition-all",
                selected
                  ? "border-primary bg-primary/5 shadow-[0_0_0_1px_var(--primary)]"
                  : "border-border bg-paper hover:border-primary/40",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-[10px] transition-colors",
                  selected ? "bg-primary text-primary-foreground" : "bg-soft text-primary",
                )}
              >
                <Icon className="size-[17px]" />
              </span>
              <span className="flex flex-1 flex-col gap-0.5">
                <span className="text-[14.5px] font-semibold text-ink">{sc.label}</span>
                <span className="text-[12.5px] leading-snug text-muted-foreground">
                  {sc.hint}
                </span>
              </span>
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
