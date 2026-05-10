"use client"

import Link from "next/link"
import { motion, type Variants } from "motion/react"

import { cn } from "@/lib/utils"

interface SalarieStubProps {
  firstName?: string | null
}

const CONTAINER: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.16, delayChildren: 0.1 },
  },
}

const ITEM: Variants = {
  hidden: { opacity: 0, y: 10, filter: "blur(4px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] },
  },
}

/**
 * Page persona "Salarié" — stub assumé MVP démo INRIA.
 *
 * Aligné au langage visuel éditorial : typo Instrument Serif italic,
 * pas de card-rectangle, espacement généreux. Le stub honore le persona
 * en suggérant explicitement ce qui arrive (pas un cul-de-sac silencieux).
 */
export function SalarieStub({ firstName }: SalarieStubProps) {
  return (
    <motion.section
      initial="hidden"
      animate="visible"
      variants={CONTAINER}
      className="mx-auto flex w-full max-w-[640px] flex-col gap-7 px-4 py-12 sm:px-6 sm:py-20"
    >
      <motion.p
        variants={ITEM}
        className="font-heading text-[14.5px] italic tracking-[0.04em] text-muted-foreground"
      >
        Bientôt disponible.
      </motion.p>

      <motion.h1
        variants={ITEM}
        className="font-heading text-[36px] font-normal italic leading-[1.05] tracking-[-0.015em] text-ink sm:text-[44px] lg:text-[52px]"
      >
        {firstName ? `${firstName}, ton calendrier` : "Ton calendrier"}
        <br />
        <span className="text-muted-foreground">arrive après la démo INRIA.</span>
      </motion.h1>

      <motion.p
        variants={ITEM}
        className="max-w-[560px] text-[15.5px] leading-relaxed text-foreground"
      >
        La reconversion ne suit pas le rythme Parcoursup ou MonMaster — elle a son
        propre tempo : CPF, bilan de compétences, Transitions Pro, France Travail,
        formations longues hors plateformes nationales.
      </motion.p>

      <motion.p
        variants={ITEM}
        className="max-w-[560px] text-[14.5px] italic leading-relaxed text-muted-foreground"
      >
        Cette page sera livrée au Sprint 12+, après la soumission INRIA du 25 mai.
        En attendant, OrientAI connaît déjà tous ces dispositifs — pose-lui tes
        questions.
      </motion.p>

      <motion.div variants={ITEM} className="pt-2">
        <Link
          href="/"
          className={cn(
            "focus-ring-strong inline-flex items-center gap-2 text-[15px] font-semibold text-primary underline-offset-[5px] hover:underline",
          )}
        >
          <span aria-hidden="true">→</span>
          Échanger avec OrientAI
        </Link>
      </motion.div>
    </motion.section>
  )
}
