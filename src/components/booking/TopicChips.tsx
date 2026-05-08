"use client"

import { cn } from "@/lib/utils"
import { TOPICS } from "@/lib/booking/seeds"

interface TopicChipsProps {
  selected: string | null
  onSelect: (topic: string | null) => void
}

export function TopicChips({ selected, onSelect }: TopicChipsProps) {
  return (
    <div role="radiogroup" aria-label="Sujet de l'entretien" className="flex flex-wrap gap-1.5">
      {TOPICS.map((topic) => {
        const isSelected = selected === topic
        return (
          <button
            key={topic}
            type="button"
            role="radio"
            aria-checked={isSelected}
            onClick={() => onSelect(isSelected ? null : topic)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-[12.5px] transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              isSelected
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-transparent text-ink hover:border-primary",
            )}
          >
            {topic}
          </button>
        )
      })}
    </div>
  )
}
