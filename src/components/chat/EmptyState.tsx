"use client"

import { motion } from "motion/react"

import { useProfile } from "@/contexts/profile-context"
import { PROMPTS } from "@/lib/prompts"

import { PromptCard } from "./PromptCard"

/**
 * Animation d'entrée unifiée — cohérente avec `.booking-enter` (CSS keyframe).
 * Mêmes valeurs : duration 0.6s · ease easeOutExpo · y 8 · blur(4px) → blur(0).
 * Cascade gérée par les delays dans chaque consommateur.
 */
const REVEAL = {
  initial: { opacity: 0, y: 8, filter: "blur(4px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as const },
}

/**
 * Bloc titre + sous-titre éditorial Direction A.
 * "Bonjour {firstName}." en Instrument Serif italic + question d'accroche.
 */
export function EmptyStateHero() {
  const { profile } = useProfile()
  const firstName = profile?.firstName ?? null

  return (
    <motion.header {...REVEAL} className="flex flex-col gap-3">
      <h1 className="font-heading text-[28px] font-bold leading-[1.05] tracking-[-0.025em] text-ink sm:text-[34px] md:text-[42px] lg:text-[52px]">
        {firstName ? (
          <>
            Bonjour <span className="italic text-accent">{firstName}</span>.
          </>
        ) : (
          "Bonjour."
        )}
        <br />
        <span className="italic text-muted-foreground">
          Quelle est votre question d&apos;orientation&nbsp;?
        </span>
      </h1>
      <p className="max-w-[560px] text-[15.5px] leading-relaxed text-muted-foreground">
        Études, métiers, Parcoursup, alternance, reconversion. OrientAI répond avec les données de
        l&apos;Onisep, Parcoursup et France Travail.
      </p>
    </motion.header>
  )
}

interface EmptyStatePromptsProps {
  onSelectSuggestion: (text: string) => void
}

/**
 * Grid 2×2 de PromptCards adaptées à l'audience courante (4 prompts).
 * UL plain (pas de motion) : seules les cards animent en cascade interne
 * (évite le compound translate parent + enfant qui rendait l'animation
 * incohérente sur la première frame).
 */
export function EmptyStatePrompts({ onSelectSuggestion }: EmptyStatePromptsProps) {
  const { profile } = useProfile()
  const audience = profile?.audience ?? "lyceen"
  const prompts = PROMPTS[audience]

  return (
    <ul aria-label="Suggestions de questions" className="grid gap-3 sm:grid-cols-2">
      {prompts.map((prompt, index) => (
        <li key={prompt.text}>
          <PromptCard prompt={prompt} onSelect={onSelectSuggestion} index={index} />
        </li>
      ))}
    </ul>
  )
}
