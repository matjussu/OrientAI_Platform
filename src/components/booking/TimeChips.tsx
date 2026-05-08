"use client"

import { Sun, Sunset } from "lucide-react"

import { cn } from "@/lib/utils"

interface TimeChipsProps {
  slots: string[]
  selected: string | null
  onSelect: (time: string) => void
}

/**
 * Affichage des créneaux groupés matin / après-midi (séparation à 12h).
 * Chaque groupe a son sub-header avec icône + compteur.
 */
export function TimeChips({ slots, selected, onSelect }: TimeChipsProps) {
  const morning = slots.filter((s) => parseInt(s, 10) < 12)
  const afternoon = slots.filter((s) => parseInt(s, 10) >= 12)

  return (
    <div role="radiogroup" aria-label="Choix du créneau" className="flex flex-col gap-3.5">
      {morning.length > 0 && (
        <TimeGroup
          Icon={Sun}
          label="Matin"
          count={morning.length}
          slots={morning}
          selected={selected}
          onSelect={onSelect}
        />
      )}
      {afternoon.length > 0 && (
        <TimeGroup
          Icon={Sunset}
          label="Après-midi"
          count={afternoon.length}
          slots={afternoon}
          selected={selected}
          onSelect={onSelect}
        />
      )}
    </div>
  )
}

interface TimeGroupProps {
  Icon: typeof Sun
  label: string
  count: number
  slots: string[]
  selected: string | null
  onSelect: (time: string) => void
}

function TimeGroup({ Icon, label, count, slots, selected, onSelect }: TimeGroupProps) {
  return (
    <div className="flex flex-col gap-2">
      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
        <Icon aria-hidden="true" className="size-[13px] text-primary/70" />
        {label}
        <span className="text-muted-foreground/70">· {count}</span>
      </p>
      <div className="flex flex-wrap gap-2">
        {slots.map((time) => {
          const isSelected = selected === time
          return (
            <button
              key={time}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelect(time)}
              className={cn(
                "rounded-full border px-3.5 py-2 text-[13.5px] font-medium tabular-nums transition-all duration-200",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                isSelected
                  ? "border-primary bg-primary text-primary-foreground shadow-[0_6px_16px_-6px_rgba(31,63,181,0.5)]"
                  : "border-border bg-paper text-ink hover:border-primary hover:bg-paper hover:shadow-[0_2px_8px_-2px_rgba(0,0,0,0.06)]",
              )}
            >
              {time}
            </button>
          )
        })}
      </div>
    </div>
  )
}
