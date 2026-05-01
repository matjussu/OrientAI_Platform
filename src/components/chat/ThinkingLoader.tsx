"use client"

import { motion } from "motion/react"
import { Sparkles } from "lucide-react"

import { cn } from "@/lib/utils"

interface ThinkingLoaderProps {
  className?: string
}

const SKELETON_WIDTHS = ["100%", "92%", "76%", "55%"] as const

/**
 * Loader affiché entre le submit utilisateur et l'arrivée de la réponse.
 * Combine 3 effets :
 * - Avatar Sparkles avec pulse subtle
 * - Tagline "OrientAI consulte ses sources" + 3 dots qui rebondissent
 * - 4 lignes squelette avec shimmer Bleu Marine
 */
export function ThinkingLoader({ className }: ThinkingLoaderProps) {
  return (
    <motion.div
      role="status"
      aria-label="OrientAI réfléchit, sa réponse arrive"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className={cn("flex w-full justify-start gap-3", className)}
    >
      <div
        aria-hidden="true"
        className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"
      >
        <Sparkles className="size-4 animate-pulse" />
      </div>

      <div className="flex w-full max-w-[85%] flex-col gap-3 sm:max-w-[75%]">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>OrientAI consulte ses sources</span>
          <span aria-hidden="true" className="inline-flex items-end gap-0.5 pb-0.5">
            <span
              className="size-1 animate-thinking-dot rounded-full bg-primary"
              style={{ animationDelay: "0ms" }}
            />
            <span
              className="size-1 animate-thinking-dot rounded-full bg-primary"
              style={{ animationDelay: "180ms" }}
            />
            <span
              className="size-1 animate-thinking-dot rounded-full bg-primary"
              style={{ animationDelay: "360ms" }}
            />
          </span>
        </div>

        <div aria-hidden="true" className="flex flex-col gap-2.5">
          {SKELETON_WIDTHS.map((width, i) => (
            <div
              key={i}
              className="h-2.5 animate-shimmer rounded-full bg-gradient-to-r from-primary/[0.06] via-primary/15 to-primary/[0.06]"
              style={{ width, animationDelay: `${i * 120}ms` }}
            />
          ))}
        </div>
      </div>
    </motion.div>
  )
}
