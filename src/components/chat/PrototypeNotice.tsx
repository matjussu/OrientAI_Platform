"use client"

import Link from "next/link"
import { motion } from "motion/react"

/**
 * Encadré "prototype" de l'état vide de la home (sous le hero, avant l'input).
 *
 * Prévient le visiteur (notamment via le QR VivaTech) que la plateforme est un
 * prototype de concours, et propose un lien vers la section contact de la page
 * AI Grand Challenge. Ton CALME (volontairement pas une alerte destructive),
 * charte Direction A, compact mobile-first pour ne pas repousser l'input hors
 * écran sur 375px (label + 2 phrases + lien, layout colonne mobile / ligne sm+).
 *
 * Animation d'entrée alignée sur le cascade EmptyState (hero → notice → input) :
 * mêmes valeurs que `.booking-enter`, delay intermédiaire 40ms entre le hero
 * (0ms) et l'input (70ms).
 */
const REVEAL = {
  initial: { opacity: 0, y: 8, filter: "blur(4px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  transition: { duration: 0.6, delay: 0.04, ease: [0.16, 1, 0.3, 1] as const },
}

export function PrototypeNotice() {
  return (
    <motion.aside
      {...REVEAL}
      aria-label="À propos du prototype"
      className="flex flex-col gap-2.5 rounded-[14px] border border-border bg-soft/40 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
    >
      <div className="flex flex-col gap-1">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-accent">
          Prototype
        </span>
        <p className="max-w-[540px] text-[13px] leading-relaxed text-muted-foreground">
          OrientAI est un prototype présenté au concours INRIA AI Grand Challenge.
          La version complète arrivera fin 2026.
        </p>
      </div>
      <Link
        href="/ai-grand-challenge-2026#contact"
        className="focus-ring-strong inline-flex w-fit shrink-0 items-center justify-center rounded-[10px] border border-border bg-paper px-3.5 py-2 text-[13px] font-medium text-primary transition-colors hover:border-primary hover:bg-soft"
      >
        Nous contacter
      </Link>
    </motion.aside>
  )
}
