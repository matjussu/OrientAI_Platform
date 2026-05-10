"use client"

import { Fragment } from "react"

import { cn } from "@/lib/utils"
import { type BookingDay, MO_FULL, MO_SHORT, WD_SHORT } from "@/lib/booking/seeds"

interface DateStripProps {
  days: BookingDay[]
  selectedKey: string | null
  hasSlotsForKey: (isoKey: string) => boolean
  onSelect: (isoKey: string) => void
}

/**
 * Bandeau horizontal de 14 jours (snap horizontal).
 * - Séparateur "← Mois" inséré quand on traverse une frontière de mois
 * - Samedi teinté (bg-soft/40) pour signaler le week-end
 * - Jour désactivé : opacity 40 + label "Complet" en sous-titre
 */
export function DateStrip({ days, selectedKey, hasSlotsForKey, onSelect }: DateStripProps) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  return (
    <div
      role="radiogroup"
      aria-label="Choix de la date"
      className="flex items-stretch gap-2 overflow-x-auto pb-2.5 pt-1.5 [mask-image:linear-gradient(to_right,transparent_0,#000_24px,#000_calc(100%-24px),transparent_100%)]"
    >
      {days.map((d, i) => {
        const prev = i > 0 ? days[i - 1] : null
        const monthChanged = !!prev && prev.date.getMonth() !== d.date.getMonth()
        const isToday = d.date.getTime() === today.getTime()
        const enabled = hasSlotsForKey(d.isoKey)
        const selected = selectedKey === d.isoKey
        const isWeekend = d.weekday === 5 // samedi (0=lundi, 5=samedi)

        return (
          <Fragment key={d.isoKey}>
            {monthChanged && (
              <div
                aria-hidden="true"
                className="flex shrink-0 flex-col items-center justify-center px-1 text-[10px] font-semibold uppercase tracking-[0.06em] text-muted-foreground/80"
              >
                <span className="block h-6 w-px bg-border" />
                <span className="my-1 capitalize">{MO_FULL[d.date.getMonth()]}</span>
                <span className="block h-6 w-px bg-border" />
              </div>
            )}
            <button
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={!enabled}
              onClick={() => onSelect(d.isoKey)}
              className={cn(
                "flex w-[60px] shrink-0 flex-col items-center gap-0.5 rounded-[10px] border px-1.5 py-2.5 transition-all duration-200",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                "disabled:cursor-not-allowed disabled:opacity-40",
                selected
                  ? "border-primary bg-primary text-primary-foreground shadow-[0_8px_22px_-8px_rgba(31,63,181,0.5)]"
                  : isWeekend
                    ? "border-border bg-soft/60 text-ink hover:border-primary hover:bg-paper"
                    : "border-border bg-paper text-ink hover:border-primary",
              )}
            >
              <span
                className={cn(
                  "text-[11px] capitalize",
                  selected ? "text-primary-foreground/80" : "text-muted-foreground",
                )}
              >
                {WD_SHORT[d.weekday]}
              </span>
              <span className="text-[18px] font-semibold leading-none tabular-nums">
                {d.date.getDate()}
              </span>
              <span
                className={cn(
                  "text-[10.5px]",
                  selected ? "text-primary-foreground/80" : "text-muted-foreground",
                )}
              >
                {isToday ? "aujourd'hui" : !enabled ? "complet" : MO_SHORT[d.date.getMonth()]}
              </span>
            </button>
          </Fragment>
        )
      })}
    </div>
  )
}
