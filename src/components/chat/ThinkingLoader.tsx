"use client"

import { AnimatePresence, motion, useReducedMotion } from "motion/react"

import { cn } from "@/lib/utils"

interface ThinkingLoaderProps {
  className?: string
  /** Étape en cours annoncée par le backend v2 (« je cherche la commune Lille ») ; texte fixe sinon. */
  etape?: string | null
}

const TEXTE_FIXE = "Recherche dans les sources officielles…"

/**
 * Loader entre soumission et réponse : animation A du lot B « forme » (OrientIA docs/forme/CONTRAT-forme-lotB.md,
 * section 5.1). Avatar « O » et UNE ligne : la phrase de l'étape en cours, parcourue par un reflet (`.reflet-ligne`,
 * globals.css). À chaque étape, la phrase glisse vers la suivante. Mouvement réduit : ni reflet ni glissement, un
 * simple fondu.
 */
export function ThinkingLoader({ className, etape }: ThinkingLoaderProps) {
  const reduit = useReducedMotion()
  const texte = etape ? `${etape.charAt(0).toUpperCase()}${etape.slice(1)}…` : TEXTE_FIXE
  return (
    <motion.div
      role="status"
      aria-label="OrientAI consulte ses sources, sa réponse arrive"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className={cn("flex w-full min-w-0 items-center gap-3.5", className)}
    >
      <div
        aria-hidden="true"
        className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-[13px] font-bold text-primary-foreground"
      >
        O
      </div>

      <div className="relative min-w-0 flex-1 overflow-hidden text-[13px]" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={texte}
            data-testid="etape-en-cours"
            initial={reduit ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={reduit ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={reduit ? { opacity: 0 } : { opacity: 0, y: -10 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="reflet-ligne block truncate"
          >
            {texte}
          </motion.span>
        </AnimatePresence>
      </div>
    </motion.div>
  )
}
