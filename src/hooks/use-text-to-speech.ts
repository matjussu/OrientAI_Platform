"use client"

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react"

const sansAbonnement = () => () => {}

/**
 * Web Speech Synthesis API wrapper — symétrique du SpeechRecognition câblé
 * dans MessageInput pour la dictée vocale.
 *
 * Compatibilité : Chrome / Edge / Safari natif. Firefox limité (voix système).
 *
 * RGAA niveau 2 actionnable : permet à un utilisateur dyslexique, malvoyant
 * ou en charge cognitive de faire lire la réponse OrientAI à voix haute.
 *
 * Cleanup automatique : `speechSynthesis.cancel()` au unmount du composant
 * qui consomme le hook (évite que la voix continue après navigation).
 */
export function useTextToSpeech() {
  const supported = useSyncExternalStore(
    sansAbonnement,
    () => "speechSynthesis" in window,
    () => false,
  )
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null)

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  const pickFrenchVoice = useCallback((): SpeechSynthesisVoice | null => {
    if (typeof window === "undefined") return null
    const voices = window.speechSynthesis.getVoices()
    if (voices.length === 0) return null

    // Préfère une voix locale (offline, stable) puis française tout court
    return (
      voices.find((v) => v.lang.startsWith("fr") && v.localService) ??
      voices.find((v) => v.lang.startsWith("fr")) ??
      null
    )
  }, [])

  const speak = useCallback(
    (text: string) => {
      if (!supported || typeof window === "undefined") return false
      if (!text.trim()) return false

      // Cancel any ongoing speech to avoid overlap
      window.speechSynthesis.cancel()

      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = "fr-FR"
      utterance.rate = 1
      utterance.pitch = 1
      utterance.volume = 1

      const voice = pickFrenchVoice()
      if (voice) utterance.voice = voice

      utterance.onstart = () => {
        setIsSpeaking(true)
        setIsPaused(false)
      }
      utterance.onend = () => {
        setIsSpeaking(false)
        setIsPaused(false)
        utteranceRef.current = null
      }
      utterance.onerror = () => {
        setIsSpeaking(false)
        setIsPaused(false)
        utteranceRef.current = null
      }
      utterance.onpause = () => setIsPaused(true)
      utterance.onresume = () => setIsPaused(false)

      utteranceRef.current = utterance
      window.speechSynthesis.speak(utterance)
      return true
    },
    [supported, pickFrenchVoice],
  )

  const pause = useCallback(() => {
    if (!supported || !isSpeaking || isPaused) return
    window.speechSynthesis.pause()
    setIsPaused(true)
  }, [supported, isSpeaking, isPaused])

  const resume = useCallback(() => {
    if (!supported || !isPaused) return
    window.speechSynthesis.resume()
    setIsPaused(false)
  }, [supported, isPaused])

  const stop = useCallback(() => {
    if (!supported || typeof window === "undefined") return
    window.speechSynthesis.cancel()
    setIsSpeaking(false)
    setIsPaused(false)
    utteranceRef.current = null
  }, [supported])

  return {
    speak,
    pause,
    resume,
    stop,
    isSpeaking,
    isPaused,
    supported,
  }
}
