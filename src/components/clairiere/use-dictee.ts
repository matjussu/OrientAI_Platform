"use client"

import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"

/**
 * Dictée de la question (bouton micro de l'atelier), reprise de MessageInput de fb1ca08 : reconnaissance vocale du
 * navigateur en français, un seul résultat final, qui remplace le texte du champ. Le bouton reste affiché comme dans
 * l'atelier ; sans prise en charge, un message le dit au clic.
 */
interface ResultatLike {
  readonly [index: number]: { readonly transcript: string }
}

interface ReconnaissanceLike {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  start: () => void
  stop: () => void
  abort: () => void
  onresult: ((e: { readonly results: { readonly [index: number]: ResultatLike } }) => void) | null
  onerror: ((e: { readonly error: string }) => void) | null
  onend: (() => void) | null
}

type ConstructeurLike = new () => ReconnaissanceLike

function constructeur(): ConstructeurLike | null {
  if (typeof window === "undefined") return null
  const w = window as typeof window & { SpeechRecognition?: ConstructeurLike; webkitSpeechRecognition?: ConstructeurLike }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export function useDictee(onTexte: (texte: string) => void) {
  const [ecoute, setEcoute] = useState(false)
  const reco = useRef<ReconnaissanceLike | null>(null)

  useEffect(() => () => reco.current?.abort(), [])

  const demarrer = () => {
    const C = constructeur()
    if (!C) {
      toast.info("Dictée non prise en charge", { description: "Essayez Chrome, Edge ou Safari pour dicter votre question." })
      return
    }
    reco.current?.abort()
    const r = new C()
    r.lang = "fr-FR"
    r.interimResults = false
    r.maxAlternatives = 1
    r.onresult = (e) => {
      const texte = e.results[0]?.[0]?.transcript?.trim() ?? ""
      if (texte) onTexte(texte)
    }
    r.onerror = (e) => {
      if (e.error === "no-speech" || e.error === "aborted") return
      if (e.error === "not-allowed" || e.error === "service-not-allowed")
        toast.error("Micro bloqué", { description: "Autorisez l'accès au micro dans les réglages du navigateur." })
      else toast.error("La dictée n'a pas marché", { description: e.error })
    }
    r.onend = () => {
      setEcoute(false)
      reco.current = null
    }
    try {
      r.start()
      reco.current = r
      setEcoute(true)
    } catch {
      setEcoute(false)
    }
  }

  /** Propriétés du bouton micro : étiquette, état et clic (démarrer ou arrêter). */
  const bouton = {
    "aria-label": ecoute ? "Arrêter la dictée" : "Dicter la question",
    "aria-pressed": ecoute,
    onClick: () => (ecoute ? reco.current?.stop() : demarrer()),
  }
  return { ecoute, bouton }
}
