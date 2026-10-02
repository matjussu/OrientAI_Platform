"use client"

import { useEffect, useSyncExternalStore } from "react"
import { z } from "zod"

const STORAGE_KEY = "orientai_a11y_prefs_v1"

export const A11yPrefsSchema = z.object({
  version: z.literal(1),
  dyslexiaMode: z.boolean(),
  voiceOutput: z.boolean(),
  streamingDisabled: z.boolean(),
  falcMode: z.boolean(),
})

export type A11yPrefs = z.infer<typeof A11yPrefsSchema>

export const DEFAULT_PREFS: A11yPrefs = {
  version: 1,
  dyslexiaMode: false,
  voiceOutput: false,
  streamingDisabled: false,
  falcMode: false,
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
      const parsed = A11yPrefsSchema.safeParse(JSON.parse(brut))
      if (parsed.success) prefs = parsed.data
    } catch {
      prefs = DEFAULT_PREFS
    }
  }
  cache = { brut, prefs }
  return prefs
}

function persistPrefs(prefs: A11yPrefs): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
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
  root.classList.toggle("a11y-stream-disabled", prefs.streamingDisabled)
  root.classList.toggle("a11y-falc", prefs.falcMode)
}

export function useA11yPrefs() {
  const prefs = useSyncExternalStore(subscribe, loadPrefs, () => DEFAULT_PREFS)
  const hydrated = useSyncExternalStore(sansAbonnement, () => true, () => false)

  useEffect(() => {
    if (hydrated) applyDocumentClasses(prefs)
  }, [prefs, hydrated])

  const togglePref = <K extends keyof Omit<A11yPrefs, "version">>(key: K) => {
    const actuelles = loadPrefs()
    persistPrefs({ ...actuelles, [key]: !actuelles[key] })
  }

  const resetPrefs = () => persistPrefs(DEFAULT_PREFS)

  return { prefs, hydrated, togglePref, resetPrefs }
}
