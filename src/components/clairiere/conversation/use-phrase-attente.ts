"use client"

import { useEffect, useState } from "react"

import { PHRASE_REPRISE, PHRASES_SILENCE, SILENCE_MS, type NiveauSilence } from "@/lib/clairiere/attente-tour"

/**
 * Phrase sous les étapes quand rien de neuf n'arrive (B364, attente-tour.ts). Le silence se compte depuis la dernière étape
 * montrée, ou le début du tour : chaque nouvelle liste d'étapes (use-tour.ts la recrée à chaque étape et à chaque fin
 * d'étape) le remet à zéro et retire la phrase. Le niveau est rangé avec la liste qui l'a vu naître plutôt que remis à null
 * dans l'effet : une liste neuve efface la phrase dans le rendu même, sans image intermédiaire.
 */
export function usePhraseAttente(enCours: boolean, etapes: unknown, reprise: boolean, delais: { premier: number; second: number } = SILENCE_MS): string | null {
  const [vu, setVu] = useState<{ pour: unknown; niveau: NiveauSilence }>({ pour: null, niveau: null })
  useEffect(() => {
    if (!enCours || reprise) return
    const premier = setTimeout(() => setVu({ pour: etapes, niveau: "premier" }), delais.premier)
    const second = setTimeout(() => setVu({ pour: etapes, niveau: "second" }), delais.second)
    return () => {
      clearTimeout(premier)
      clearTimeout(second)
    }
  }, [enCours, etapes, reprise, delais])
  if (!enCours) return null
  if (reprise) return PHRASE_REPRISE
  return vu.pour === etapes && vu.niveau ? PHRASES_SILENCE[vu.niveau] : null
}
