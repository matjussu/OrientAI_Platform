"use client"

import Link from "next/link"
import { ArrowRight, Briefcase, Clock } from "lucide-react"
import { motion } from "motion/react"

import { cn } from "@/lib/utils"

interface SalarieStubProps {
  firstName?: string | null
}

/**
 * Page placeholder pour le persona "Salarié".
 *
 * Décision produit (Matteo, 2026-05-10) : le calendrier reconversion (CPF, Transitions Pro,
 * bilan de compétences, France Travail) est trop spécifique pour le MVP démo INRIA et
 * mérite son propre design. Reporté au Sprint 12+.
 *
 * Le stub assume cet état : il honore le persona, suggère le retour au chat, et donne
 * de la visibilité sur ce qui arrive (pas un cul-de-sac).
 */
export function SalarieStub({ firstName }: SalarieStubProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] as const }}
      className="mx-auto flex w-full max-w-[680px] flex-col gap-7 px-4 py-12 sm:px-6 sm:py-16"
    >
      <span className="inline-flex items-center gap-2 self-start rounded-full bg-soft px-3 py-1 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
        <Clock aria-hidden="true" className="size-3" />
        Bientôt disponible
      </span>

      <h1 className="font-heading text-[34px] font-normal italic leading-[1.1] tracking-[-0.02em] text-ink sm:text-[44px]">
        {firstName ? `${firstName}, ton calendrier` : "Ton calendrier"} arrive après la démo INRIA.
      </h1>

      <div className="flex flex-col gap-4 rounded-3xl border border-border bg-paper p-6 sm:p-8">
        <p className="text-[15.5px] leading-relaxed text-foreground">
          Le parcours de reconversion ne suit pas le rythme Parcoursup ou MonMaster. Tu as ton
          propre calendrier, avec ses échéances spécifiques&nbsp;:
        </p>

        <ul className="flex flex-col gap-2.5">
          <StubItem>Activation et plafonnement de ton CPF</StubItem>
          <StubItem>Bilan de compétences (financement OPCO ou personnel)</StubItem>
          <StubItem>Démarches Transitions Pro (PTP, ex-CIF) et FNE-Formation</StubItem>
          <StubItem>Conseil en Évolution Professionnelle (CEP) gratuit</StubItem>
          <StubItem>Fenêtres de candidature aux formations longues hors Parcoursup</StubItem>
        </ul>

        <p className="text-[14.5px] italic leading-relaxed text-muted-foreground">
          Cette page sera livrée au Sprint 12+, après la soumission INRIA du 25 mai. En attendant,
          tu peux poser toutes tes questions à OrientAI&nbsp;: le moteur connaît déjà les
          dispositifs.
        </p>
      </div>

      <Link
        href="/"
        className={cn(
          "focus-ring-strong inline-flex w-fit items-center gap-2 rounded-xl bg-primary px-4 py-3 text-[14.5px] font-semibold text-primary-foreground",
          "transition-all hover:opacity-95 active:scale-[0.99]",
        )}
      >
        <Briefcase aria-hidden="true" className="size-[15px]" />
        Échanger avec OrientAI
        <ArrowRight aria-hidden="true" className="size-[14px]" />
      </Link>
    </motion.section>
  )
}

function StubItem({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2.5 text-[14.5px] leading-relaxed text-foreground">
      <span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent" />
      <span>{children}</span>
    </li>
  )
}
