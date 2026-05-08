"use client"

import { Check, Star } from "lucide-react"

import { cn } from "@/lib/utils"
import type { Counselor } from "@/lib/booking/seeds"

import { Avatar } from "./Avatar"

interface CounselorCardProps {
  counselor: Counselor
  selected: boolean
  onSelect: () => void
}

/**
 * Carte de sélection d'un conseiller. Affichée dans un slider horizontal
 * snap-x. Toggle : un nouveau clic désélectionne.
 *
 * Quand sélectionnée :
 * - Background = primary blue
 * - Avatar tone = translucide blanc (évite white-on-white des initiales)
 * - Tags chips = blanc translucide
 */
export function CounselorCard({ counselor, selected, onSelect }: CounselorCardProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "flex w-[260px] shrink-0 snap-start flex-col gap-3 rounded-[14px] border p-4 text-left transition-all duration-300",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        selected
          ? "border-primary bg-primary text-primary-foreground shadow-[0_0_0_1px_var(--primary),0_14px_32px_-10px_rgba(31,63,181,0.45),0_4px_12px_-2px_rgba(31,63,181,0.18)] -translate-y-0.5"
          : "border-border bg-paper text-ink hover:border-primary hover:shadow-[0_6px_18px_-6px_rgba(0,0,0,0.08)] hover:-translate-y-0.5",
      )}
    >
      <div className="flex items-start gap-3">
        <Avatar
          initials={counselor.initials}
          tone={selected ? "rgba(255,255,255,0.18)" : counselor.tone}
          size={44}
        />
        <div className="min-w-0 flex-1">
          <p className="text-[14.5px] font-semibold leading-tight">{counselor.name}</p>
          <p
            className={cn(
              "mt-0.5 text-[12.5px] leading-snug",
              selected ? "text-primary-foreground/85" : "text-muted-foreground",
            )}
          >
            {counselor.title}
          </p>
          <p
            className={cn(
              "text-[12px] leading-snug",
              selected ? "text-primary-foreground/70" : "text-muted-foreground",
            )}
          >
            {counselor.org}
          </p>
        </div>
        {selected && (
          <span
            aria-hidden="true"
            className="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-primary-foreground text-primary"
          >
            <Check className="size-[13px] stroke-[2.4]" />
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {counselor.tags.map((tag) => (
          <span
            key={tag}
            className={cn(
              "rounded-full px-2 py-[3px] text-[11px] font-medium",
              selected ? "bg-primary-foreground/15 text-primary-foreground" : "bg-soft text-ink",
            )}
          >
            {tag}
          </span>
        ))}
      </div>

      <div
        className={cn(
          "flex items-center gap-1.5 border-t pt-2.5 text-[12px]",
          selected ? "border-primary-foreground/20 text-primary-foreground/85" : "border-border text-muted-foreground",
        )}
      >
        <Star
          aria-hidden="true"
          className="size-3"
          fill="currentColor"
          stroke="currentColor"
          strokeWidth={1.6}
        />
        <strong className={cn("font-semibold", selected ? "text-primary-foreground" : "text-ink")}>
          {counselor.rating.toFixed(1)}
        </strong>
        <span>· {counselor.sessions} séances</span>
      </div>
    </button>
  )
}
