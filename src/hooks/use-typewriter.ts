"use client"

import { useEffect, useState } from "react"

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

  // Avancement rattaché au texte qu'il tape : un nouveau texte repart de zéro dès le rendu, sans
  // remettre l'état à zéro dans l'effet (react-hooks/set-state-in-effect, P3.0 du lot du panneau).
  const [avance, setAvance] = useState({ texte: text, index: 0 })
  const index = avance.texte === text ? avance.index : 0
  const displayed = shouldType ? text.slice(0, index) : text

  useEffect(() => {
    if (!shouldType) return
    const intervalle = setInterval(() => {
      setAvance((prev) => {
        const suivant = (prev.texte === text ? prev.index : 0) + 1
        if (suivant >= text.length) clearInterval(intervalle)
        return { texte: text, index: Math.min(suivant, text.length) }
      })
    }, speedMs)
    return () => clearInterval(intervalle)
  }, [text, speedMs, shouldType])

  return {
    displayed,
    isTyping: shouldType && displayed.length < text.length,
  }
}
