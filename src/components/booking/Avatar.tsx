import { cn } from "@/lib/utils"

interface AvatarProps {
  initials: string
  /** Couleur de fond hex (palette Direction A) */
  tone: string
  size?: number
  className?: string
}

/**
 * Avatar circulaire pour les conseillers (initiales sur fond coloré).
 */
export function Avatar({ initials, tone, size = 40, className }: AvatarProps) {
  return (
    <span
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        backgroundColor: tone,
        fontSize: size * 0.36,
      }}
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full font-bold tracking-[0.02em] text-white",
        className,
      )}
    >
      {initials}
    </span>
  )
}
