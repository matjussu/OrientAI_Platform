"use client"

import { motion } from "motion/react"

import { cn } from "@/lib/utils"

interface ThinkingLoaderProps {
  className?: string
  /** Étape en cours annoncée par le backend v2 (« je cherche la commune Lille ») ; texte fixe sinon. */
  etape?: string | null
}

/**
 * Loader entre soumission utilisateur et réponse — Direction A.
 * Avatar carré "O" + texte "Recherche dans les sources officielles…" + 3 dots animés.
 */
export function ThinkingLoader({ className, etape }: ThinkingLoaderProps) {
  return (
    <motion.div
      role="status"
      aria-label="OrientAI consulte ses sources, sa réponse arrive"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className={cn("flex w-full items-center gap-3.5", className)}
    >
      <div
        aria-hidden="true"
        className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-[13px] font-bold text-primary-foreground"
      >
        O
      </div>

      <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
        <span aria-hidden="true" className="inline-flex items-end gap-0.5">
          <span
            className="size-1.5 animate-thinking-dot rounded-full bg-muted-foreground"
            style={{ animationDelay: "0ms" }}
          />
          <span
            className="size-1.5 animate-thinking-dot rounded-full bg-muted-foreground"
            style={{ animationDelay: "180ms" }}
          />
          <span
            className="size-1.5 animate-thinking-dot rounded-full bg-muted-foreground"
            style={{ animationDelay: "360ms" }}
          />
        </span>
        <span aria-live="polite">{etape ? `${etape.charAt(0).toUpperCase()}${etape.slice(1)}…` : "Recherche dans les sources officielles…"}</span>
      </div>
    </motion.div>
  )
}
