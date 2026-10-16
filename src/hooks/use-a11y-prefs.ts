"use client"

import { useEffect, useSyncExternalStore } from "react"
import { z } from "zod"

const STORAGE_KEY = "orientai_a11y_prefs_v1"

/**
 * Réglages de lecture (refonte Clairière, page Réglages, écran 9.1) : police adaptée à la dyslexie et taille du
 * texte. Retirés au lot 3 (README de l'atelier, Matteo 12647) : lecture facilitée, synthèse vocale (« Écouter »
 * sous chaque réponse), réponse d'un seul bloc (elle suit désormais prefers-reduced-motion). Même clé de stockage
 * qu'avant (CLES_STOCKAGE) : une ancienne valeur se relit, seuls dyslexiaMode et tailleTexte en sont gardés.
 */
export const TAILLES_TEXTE = ["normal", "grand", "tres-grand"] as const
export type TailleTexte = (typeof TAILLES_TEXTE)[number]

// zod 4 : .catch ne couvre pas une clé absente (ancienne forme sans tailleTexte), .default si (sonde du 15/10).
const StockeesSchema = z.object({
  dyslexiaMode: z.boolean().catch(false).default(false),
  tailleTexte: z.enum(TAILLES_TEXTE).catch("normal").default("normal"),
})

export interface A11yPrefs {
  version: 2
  dyslexiaMode: boolean
  tailleTexte: TailleTexte
  /**
   * Réglages retirés, toujours false : la conversation actuelle (home-chat.tsx, refaite au lot 1) les lit encore.
   * Une ancienne valeur true enregistrée n'a plus d'effet.
   */
  readonly streamingDisabled: false
  readonly voiceOutput: false
}

export const DEFAULT_PREFS: A11yPrefs = {
  version: 2,
  dyslexiaMode: false,
  tailleTexte: "normal",
  streamingDisabled: false,
  voiceOutput: false,
}

// Les préférences vivent dans le stockage du navigateur, lu comme une source externe
// (useSyncExternalStore) : tous les appels du hook voient la même valeur. Avant le P3.0 du lot du
// panneau, chaque appel tenait son propre état, et un réglage changé dans les paramètres n'atteignait
// la conversation qu'au rechargement (test hooks-etat.test.ts, rouge sur l'ancienne version).
const abonnes = new Set<() => void>()
let enMemoire: A11yPrefs | null = null // stockage bloqué : la valeur vit le temps de la visite
let cache: { brut: string | null; prefs: A11yPrefs } | null = null

function lireBrut(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function loadPrefs(): A11yPrefs {
  if (enMemoire) return enMemoire
  const brut = lireBrut()
  if (cache && cache.brut === brut) return cache.prefs
  let prefs = DEFAULT_PREFS
  if (brut) {
    try {
      const parsed = StockeesSchema.safeParse(JSON.parse(brut))
      if (parsed.success) prefs = { ...DEFAULT_PREFS, ...parsed.data }
    } catch {
      prefs = DEFAULT_PREFS
    }
  }
  cache = { brut, prefs }
  return prefs
}

function persistPrefs(prefs: A11yPrefs): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 2, dyslexiaMode: prefs.dyslexiaMode, tailleTexte: prefs.tailleTexte }))
    enMemoire = null
  } catch (error) {
    enMemoire = prefs
    console.warn("[a11y-prefs] localStorage save failed", error)
  }
  abonnes.forEach((f) => f())
}

function subscribe(f: () => void) {
  abonnes.add(f)
  const surStockage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) f()
  }
  window.addEventListener("storage", surStockage)
  return () => {
    abonnes.delete(f)
    window.removeEventListener("storage", surStockage)
  }
}

const sansAbonnement = () => () => {}

function applyDocumentClasses(prefs: A11yPrefs) {
  if (typeof document === "undefined") return
  const root = document.documentElement
  root.classList.toggle("a11y-dyslexia", prefs.dyslexiaMode)
  // Lue par la conversation (écran 9.3, classes tg-o et tg-t de l'atelier) : seuls la question et la réponse grossissent.
  if (prefs.tailleTexte === "normal") delete root.dataset.tailleTexte
  else root.dataset.tailleTexte = prefs.tailleTexte
}

export function useA11yPrefs() {
  const prefs = useSyncExternalStore(subscribe, loadPrefs, () => DEFAULT_PREFS)
  const hydrated = useSyncExternalStore(sansAbonnement, () => true, () => false)

  useEffect(() => {
    if (hydrated) applyDocumentClasses(prefs)
  }, [prefs, hydrated])

  const basculerDyslexie = () => {
    const actuelles = loadPrefs()
    persistPrefs({ ...actuelles, dyslexiaMode: !actuelles.dyslexiaMode })
  }

  const choisirTaille = (tailleTexte: TailleTexte) => persistPrefs({ ...loadPrefs(), tailleTexte })

  const resetPrefs = () => persistPrefs(DEFAULT_PREFS)

  return { prefs, hydrated, basculerDyslexie, choisirTaille, resetPrefs }
}
