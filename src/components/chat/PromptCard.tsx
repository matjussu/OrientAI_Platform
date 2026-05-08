"use client"

import { motion } from "motion/react"

import type { PromptDef } from "@/lib/prompts"
import { cn } from "@/lib/utils"

interface PromptCardProps {
  prompt: PromptDef
  onSelect: (text: string) => void
  index?: number
}

/**
 * Carte de suggestion sur l'empty state du chat.
 * Hover : translate-y-[-1px] + border-ink (cohérent design Direction A).
 */
export function PromptCard({ prompt, onSelect, index = 0 }: PromptCardProps) {
  const { Icon } = prompt
  return (
    <motion.button
      type="button"
      onClick={() => onSelect(prompt.text)}
      initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{
        duration: 0.6,
        delay: 0.14 + index * 0.07,
        ease: [0.16, 1, 0.3, 1] as const,
      }}
      className={cn(
        "group/prompt flex min-h-[124px] w-full flex-col gap-3.5 rounded-[14px] border border-border bg-paper p-[18px] text-left text-ink transition-all duration-200",
        "hover:-translate-y-px hover:border-ink hover:shadow-sm",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
      )}
    >
      <div className="flex items-center justify-between">
        <span
          aria-hidden="true"
          className="flex size-8 items-center justify-center rounded-lg bg-soft text-primary"
        >
          <Icon className="size-[17px]" />
        </span>
        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          {prompt.hint}
        </span>
      </div>
      <span className="text-[14.5px] font-medium leading-snug">{prompt.text}</span>
    </motion.button>
  )
}
