import { AlertCircle, AlertOctagon, Info, type LucideIcon } from "lucide-react"

import type { Criticality } from "@/lib/calendar/timeline"
import { cn } from "@/lib/utils"

interface BadgeConfig {
  label: string
  Icon: LucideIcon
  /** Classes Tailwind appliquées au badge. */
  className: string
}

export function getCriticalityLabel(criticality: Criticality): string {
  return CONFIG[criticality].label
}

/**
 * RGAA — chaque criticité combine **préfixe textuel + icône** ; la couleur est
 * uniquement un signal secondaire (jamais l'unique différenciateur).
 */
const CONFIG: Record<Criticality, BadgeConfig> = {
  blocking: {
    label: "Bloquante",
    Icon: AlertOctagon,
    className: "border-accent/40 bg-accent/10 text-accent",
  },
  important: {
    label: "Importante",
    Icon: AlertCircle,
    className: "border-primary/30 bg-primary/8 text-primary",
  },
  recommended: {
    label: "Recommandée",
    Icon: Info,
    className: "border-border bg-secondary/60 text-muted-foreground",
  },
}

interface CriticalityBadgeProps {
  criticality: Criticality
  className?: string
}

export function CriticalityBadge({ criticality, className }: CriticalityBadgeProps) {
  const { label, Icon, className: cfgClasses } = CONFIG[criticality]
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold uppercase tracking-[0.04em]",
        cfgClasses,
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-[12px] stroke-[2.4]" />
      {label}
    </span>
  )
}
