"use client"

import { useEffect, useRef, useState } from "react"

interface UseTypewriterOptions {
  /** Vitesse en ms par caractère (default 18ms ≈ 55 char/s — proche d'un humain rapide) */
  speedMs?: number
  /** Si false, retourne directement le texte complet (skip animation) */
  enabled?: boolean
}

/**
 * Affiche progressivement un texte caractère par caractère.
 *
 * - Si `enabled === false`, le texte complet est retourné immédiatement.
 * - Si le texte change pendant le typing (rare), l'effet redémarre.
 * - Respecte `prefers-reduced-motion` (désactivé automatiquement si actif).
 */
export function useTypewriter(text: string, options: UseTypewriterOptions = {}) {
  const { speedMs = 18, enabled = true } = options

  const reducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

  const shouldType = enabled && !reducedMotion && text.length > 0

  const [displayed, setDisplayed] = useState(shouldType ? "" : text)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (!shouldType) {
      setDisplayed(text)
      return
    }

    setDisplayed("")
    let index = 0

    intervalRef.current = setInterval(() => {
      index += 1
      setDisplayed(text.slice(0, index))
      if (index >= text.length) {
        if (intervalRef.current) clearInterval(intervalRef.current)
      }
    }, speedMs)

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [text, speedMs, shouldType])

  return {
    displayed,
    isTyping: shouldType && displayed.length < text.length,
  }
}
