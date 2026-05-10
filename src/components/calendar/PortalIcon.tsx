import {
  Building2,
  Compass,
  GraduationCap,
  Heart,
  Home,
  Landmark,
  type LucideIcon,
  Receipt,
  School,
} from "lucide-react"

import type { Portal } from "@/lib/calendar/timeline"
import { cn } from "@/lib/utils"

const PORTAL_ICONS: Record<Portal, LucideIcon> = {
  parcoursup: GraduationCap,
  monmaster: Building2,
  dse: Landmark,
  cvec: Receipt,
  caf: Home,
  ameli: Heart,
  etablissement: School,
  etudiant_gouv: Compass,
}

const PORTAL_LABELS: Record<Portal, string> = {
  parcoursup: "Parcoursup",
  monmaster: "MonMaster",
  dse: "Dossier Social Étudiant",
  cvec: "CVEC",
  caf: "CAF",
  ameli: "ameli.fr",
  etablissement: "Site de l'établissement",
  etudiant_gouv: "etudiant.gouv.fr",
}

interface PortalIconProps {
  portal: Portal
  className?: string
  /** Taille du conteneur en classes Tailwind. Défaut size-9. */
  size?: "sm" | "md" | "lg"
}

const SIZES = {
  sm: { box: "size-7", icon: "size-[14px]" },
  md: { box: "size-9", icon: "size-[17px]" },
  lg: { box: "size-12", icon: "size-[22px]" },
} as const

/**
 * Pastille icône + portail. Utilisée dans les items de timeline et le hero.
 * Le label texte est fourni via aria-label uniquement (le contexte visuel suffit).
 */
export function PortalIcon({ portal, className, size = "md" }: PortalIconProps) {
  const Icon = PORTAL_ICONS[portal]
  const label = PORTAL_LABELS[portal]
  const s = SIZES[size]

  return (
    <span
      role="img"
      aria-label={label}
      className={cn(
        "flex shrink-0 items-center justify-center rounded-[10px] bg-soft text-primary",
        s.box,
        className,
      )}
    >
      <Icon aria-hidden="true" className={s.icon} />
    </span>
  )
}

export function getPortalLabel(portal: Portal): string {
  return PORTAL_LABELS[portal]
}
