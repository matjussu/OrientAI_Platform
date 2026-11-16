"use client"

import { useEffect } from "react"

import { TOUR_VIDE, useTours, type Arrivee, type Panne } from "@/contexts/tours-context"

import { usePhraseAttente } from "./use-phrase-attente"

export type { Arrivee, Panne }

/**
 * La page d'une conversation regarde son tour ; elle ne le porte plus. Le tour vit dans `ToursProvider`
 * (src/contexts/tours-context.tsx, contrat de reprise 7.2) : quitter la page ne le coupe pas, et sa réponse se range dans
 * sa conversation pendant que l'élève est ailleurs. Seul Arrêter le coupe.
 */

/** Question posée depuis l'accueil, à lancer par la page de la conversation (passage de main, sans stockage). */
const enAttente = new Map<string, string>()
export const mettreEnAttente = (conversationId: string, question: string) => enAttente.set(conversationId, question)
export const prendreEnAttente = (conversationId: string) => {
  const q = enAttente.get(conversationId)
  enAttente.delete(conversationId)
  return q
}

/** Levier figé au build (next.config.ts), jamais en prod : la page qui se démonte coupe son tour, comme avant le lot S1. */
const tourDansLaPage = () => process.env.NEXT_PUBLIC_CLAIRIERE_SABOTAGE_REPRISE === "tour_dans_la_page"

export function useTour(conversationId: string) {
  const t = useTours()
  const etat = t.etats[conversationId] ?? TOUR_VIDE
  const { montrer, cacher, arreter } = t
  useEffect(() => {
    montrer(conversationId)
    return () => {
      cacher(conversationId)
      if (tourDansLaPage()) arreter(conversationId)
    }
  }, [conversationId, montrer, cacher, arreter])
  const phrase = usePhraseAttente(etat.enCours, etat.etapes, etat.reprise)
  return {
    ...etat,
    phrase,
    lancer: (question: string, dejaAjoutee = false) => t.lancer(conversationId, question, dejaAjoutee),
    arreter: () => t.arreter(conversationId),
    /** Réessayer, Relancer (4.2 à 4.4) : la question en panne, déjà dans la conversation, sans nouvelle bulle. */
    reessayer: (question: string) => void t.lancer(conversationId, question, true),
    fermerMur: () => t.fermerMur(conversationId),
  }
}
