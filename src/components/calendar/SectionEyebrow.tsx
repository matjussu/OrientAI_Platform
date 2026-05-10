import { cn } from "@/lib/utils"

interface SectionEyebrowProps {
  children: React.ReactNode
  count?: number
  className?: string
}

/**
 * Eyebrow de section : "CETTE SEMAINE · 1 ACTION", "EN PRÉPARATION · 3".
 *
 * Style passé en font-sans uppercase tracking — plus lisible et moins
 * "magazine" que l'italique Instrument Serif. Le count à droite donne
 * un signal visuel de volume immédiat.
 */
export function SectionEyebrow({ children, count, className }: SectionEyebrowProps) {
  return (
    <div
      className={cn(
        "flex items-baseline gap-3 text-[12px] font-semibold uppercase tracking-[0.12em] text-muted-foreground",
        className,
      )}
    >
      <span>{children}</span>
      {count !== undefined && count > 0 && (
        <>
          <span aria-hidden="true" className="text-muted-foreground/40">
            ·
          </span>
          <span className="text-foreground">
            {count} {count === 1 ? "action" : "actions"}
          </span>
        </>
      )}
    </div>
  )
}
