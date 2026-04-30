"use client"

import { motion } from "motion/react"
import { ArrowUpRight, Compass, ShieldCheck, Sparkles } from "lucide-react"

import { Badge } from "@/components/ui/badge"

const REVEAL = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as const },
}

interface EmptyStateProps {
  onSelectSuggestion: (text: string) => void
}

const SUGGESTIONS = [
  "J'hésite entre PASS et L.AS, comment choisir ?",
  "Reconversion à 22 ans, par où commencer ?",
  "Mon BUT informatique, ça mène à quels métiers ?",
  "Bourses CROUS échelon 5, comment ça marche ?",
] as const

const PILLARS = [
  {
    icon: Compass,
    title: "Sourcé",
    description: "Chaque réponse cite ses fiches Parcoursup, ONISEP, RNCP.",
  },
  {
    icon: ShieldCheck,
    title: "Anti-hallucination",
    description: "Un score de fidélité signale les éléments à recouper.",
  },
  {
    icon: Sparkles,
    title: "RGAA niveau 2",
    description: "FALC, dyslexie, synthèse vocale (à venir Sprint suivant).",
  },
] as const

export function EmptyState({ onSelectSuggestion }: EmptyStateProps) {
  return (
    <section
      aria-label="Bienvenue sur OrientAI"
      className="bg-grain mx-auto flex w-full max-w-3xl flex-col gap-10 px-4 py-12 sm:py-16"
    >
      <motion.div
        {...REVEAL}
        transition={{ ...REVEAL.transition, delay: 0 }}
        className="flex flex-col gap-6"
      >
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-primary/80">
          Pose ta première question
        </p>
        <h1 className="font-heading text-3xl font-bold leading-[1.15] tracking-tight text-primary sm:text-4xl">
          Pose ta question d&apos;orientation.
          <span className="block font-medium text-foreground/80">
            On répond avec des sources, pas des promesses.
          </span>
        </h1>
        <blockquote className="border-l-4 border-secondary pl-5 text-base italic text-muted-foreground sm:text-lg">
          « L&apos;humain au centre, la technologie comme boussole. »
        </blockquote>
      </motion.div>

      <motion.div
        {...REVEAL}
        transition={{ ...REVEAL.transition, delay: 0.15 }}
        className="flex flex-col gap-3"
      >
        <p className="text-sm font-medium text-foreground">
          Quelques exemples pour commencer
        </p>
        <ul className="flex flex-wrap gap-2">
          {SUGGESTIONS.map((suggestion, index) => (
            <motion.li
              key={suggestion}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.4,
                delay: 0.25 + index * 0.05,
                ease: [0.16, 1, 0.3, 1] as const,
              }}
            >
              <button
                type="button"
                onClick={() => onSelectSuggestion(suggestion)}
                className="group/chip"
              >
                <Badge
                  variant="outline"
                  className="cursor-pointer gap-1.5 rounded-full border-primary/20 bg-background/60 px-4 py-2 text-sm font-normal text-foreground transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:bg-secondary/40 hover:text-primary group-focus-visible/chip:ring-2 group-focus-visible/chip:ring-accent/40"
                >
                  {suggestion}
                  <ArrowUpRight
                    aria-hidden="true"
                    className="size-3.5 opacity-50 transition-all group-hover/chip:translate-x-0.5 group-hover/chip:-translate-y-0.5 group-hover/chip:opacity-100"
                  />
                </Badge>
              </button>
            </motion.li>
          ))}
        </ul>
      </motion.div>

      <motion.div
        {...REVEAL}
        transition={{ ...REVEAL.transition, delay: 0.5 }}
        className="grid gap-4 rounded-lg border border-primary/10 bg-secondary/20 p-5 sm:grid-cols-3"
      >
        {PILLARS.map(({ icon: Icon, title, description }) => (
          <div key={title} className="flex flex-col gap-2">
            <div className="flex items-center gap-2 text-primary">
              <Icon aria-hidden="true" className="size-4" />
              <span className="text-sm font-medium">{title}</span>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">{description}</p>
          </div>
        ))}
      </motion.div>

      <motion.p
        {...REVEAL}
        transition={{ ...REVEAL.transition, delay: 0.65 }}
        className="text-xs leading-relaxed text-muted-foreground/80"
      >
        Aucun compte. Aucun tracking. Ton historique reste sur cet appareil
        (localStorage). Tu peux tout effacer à tout moment dans les paramètres.
      </motion.p>
    </section>
  )
}
