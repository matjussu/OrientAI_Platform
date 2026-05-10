"use client"

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react"

import {
  type CompletionsMap,
  loadCompletions,
  saveCompletions,
} from "@/lib/calendar/completions"

interface CompletionsContextValue {
  completions: CompletionsMap
  hydrated: boolean
  isCompleted: (eventId: string) => boolean
  markCompleted: (eventId: string) => void
  markUncompleted: (eventId: string) => void
  clearAll: () => void
}

const CompletionsContext = createContext<CompletionsContextValue | null>(null)

/**
 * Provider des démarches marquées comme faites.
 *
 * Pattern d'hydratation cohérent avec `ProfileProvider` :
 *   - state initial vide (le SSR rend "non hydraté")
 *   - `useEffect` au mount charge depuis localStorage
 *   - `hydrated` flag exposé pour les consumers qui ont besoin d'attendre
 *
 * Mutations : `markCompleted` ajoute l'entry, `markUncompleted` la retire.
 * Persiste à chaque change via `useEffect [completions]`.
 */
export function CompletionsProvider({ children }: { children: ReactNode }) {
  const [completions, setCompletions] = useState<CompletionsMap>({})
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCompletions(loadCompletions())
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (hydrated) saveCompletions(completions)
  }, [completions, hydrated])

  // Sync entre onglets (utilisateur ouvre 2 fois la page)
  useEffect(() => {
    if (typeof window === "undefined") return
    const handler = (event: StorageEvent) => {
      if (event.key !== "orientai_calendar_completions_v1") return
      setCompletions(loadCompletions())
    }
    window.addEventListener("storage", handler)
    return () => window.removeEventListener("storage", handler)
  }, [])

  const isCompleted = useCallback(
    (eventId: string) => Boolean(completions[eventId]),
    [completions],
  )

  const markCompleted = useCallback((eventId: string) => {
    setCompletions((prev) =>
      prev[eventId]
        ? prev
        : { ...prev, [eventId]: { completedAt: new Date().toISOString() } },
    )
  }, [])

  const markUncompleted = useCallback((eventId: string) => {
    setCompletions((prev) => {
      if (!prev[eventId]) return prev
      const next = { ...prev }
      delete next[eventId]
      return next
    })
  }, [])

  const clearAll = useCallback(() => {
    setCompletions({})
  }, [])

  const value = useMemo<CompletionsContextValue>(
    () => ({ completions, hydrated, isCompleted, markCompleted, markUncompleted, clearAll }),
    [completions, hydrated, isCompleted, markCompleted, markUncompleted, clearAll],
  )

  return <CompletionsContext value={value}>{children}</CompletionsContext>
}

export function useCompletions() {
  const ctx = useContext(CompletionsContext)
  if (!ctx) {
    throw new Error("useCompletions must be used inside <CompletionsProvider>")
  }
  return ctx
}
