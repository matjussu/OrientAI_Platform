import { cn } from "@/lib/utils"

interface SectionEyebrowProps {
  children: React.ReactNode
  className?: string
}

/**
 * Eyebrow de section ("— En préparation —", "— Plus tard cette année —").
 *
 * Rôle : marquer un changement de chapitre dans la lecture, ton magazine.
 * Italic Instrument Serif + tirets emdash + couleur muted = signal subtil
 * (au lieu de l'ancien h2 avec count + subtitle bavard).
 *
 * Volontairement pas un heading sémantique (pas de h2/h3) — la hiérarchie
 * heading reste sur le titre de bucket (h2) ; ce composant est un *décorateur*
 * éditorial, équivalent à un blockquote ou un divider stylé.
 */
export function SectionEyebrow({ children, className }: SectionEyebrowProps) {
  return (
    <p
      className={cn(
        "font-heading text-[14px] italic tracking-[0.02em] text-muted-foreground",
        className,
      )}
    >
      <span aria-hidden="true">— </span>
      {children}
      <span aria-hidden="true"> —</span>
    </p>
  )
}
