"use client"

import { Pause, Play, Square, Volume2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useTextToSpeech } from "@/hooks/use-text-to-speech"
import { cn } from "@/lib/utils"

interface TTSButtonProps {
  /** Texte à lire à voix haute (typiquement le contenu d'un message assistant) */
  text: string
  className?: string
}

/**
 * Bouton de lecture vocale (RGAA niveau 2 actionnable — Synthèse vocale).
 *
 * 3 états visuels :
 * - Idle  → Volume2 (Lire à voix haute)
 * - Speaking + not paused → Pause (Mettre en pause) + bouton Stop visible
 * - Speaking + paused     → Play (Reprendre la lecture) + bouton Stop visible
 *
 * Caché complètement si le navigateur ne supporte pas Web Speech Synthesis API.
 */
export function TTSButton({ text, className }: TTSButtonProps) {
  const { speak, pause, resume, stop, isSpeaking, isPaused, supported } = useTextToSpeech()

  if (!supported) return null

  const handleMainClick = () => {
    if (!isSpeaking) {
      speak(text)
      return
    }
    if (isPaused) {
      resume()
      return
    }
    pause()
  }

  const mainLabel = !isSpeaking
    ? "Lire la réponse à voix haute"
    : isPaused
      ? "Reprendre la lecture"
      : "Mettre la lecture en pause"

  const Icon = !isSpeaking ? Volume2 : isPaused ? Play : Pause

  return (
    <div className={cn("flex items-center gap-1", className)}>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              onClick={handleMainClick}
              aria-label={mainLabel}
              aria-pressed={isSpeaking && !isPaused}
              className={cn(
                "rounded-full text-muted-foreground transition-colors hover:bg-primary/8 hover:text-primary",
                isSpeaking && !isPaused && "bg-accent/15 text-accent",
              )}
            />
          }
        >
          <Icon
            aria-hidden="true"
            className={cn(
              "size-3.5",
              isSpeaking && !isPaused && "animate-pulse",
            )}
          />
        </TooltipTrigger>
        <TooltipContent>{mainLabel}</TooltipContent>
      </Tooltip>

      {isSpeaking && (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                onClick={stop}
                aria-label="Arrêter la lecture"
                className="rounded-full text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
              />
            }
          >
            <Square aria-hidden="true" className="size-3" />
          </TooltipTrigger>
          <TooltipContent>Arrêter la lecture</TooltipContent>
        </Tooltip>
      )}
    </div>
  )
}
