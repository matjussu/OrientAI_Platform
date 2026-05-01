"use client"

import { useEffect, useState } from "react"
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

function loadPrefs(): A11yPrefs {
  if (typeof window === "undefined") return DEFAULT_PREFS
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_PREFS
    const parsed = A11yPrefsSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : DEFAULT_PREFS
  } catch {
    return DEFAULT_PREFS
  }
}

function persistPrefs(prefs: A11yPrefs): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
  } catch (error) {
    console.warn("[a11y-prefs] localStorage save failed", error)
  }
}

function applyDocumentClasses(prefs: A11yPrefs) {
  if (typeof document === "undefined") return
  const root = document.documentElement
  root.classList.toggle("a11y-dyslexia", prefs.dyslexiaMode)
  root.classList.toggle("a11y-stream-disabled", prefs.streamingDisabled)
  root.classList.toggle("a11y-falc", prefs.falcMode)
}

export function useA11yPrefs() {
  const [prefs, setPrefs] = useState<A11yPrefs>(DEFAULT_PREFS)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    const loaded = loadPrefs()
    setPrefs(loaded)
    applyDocumentClasses(loaded)
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    persistPrefs(prefs)
    applyDocumentClasses(prefs)
  }, [prefs, hydrated])

  const togglePref = <K extends keyof Omit<A11yPrefs, "version">>(key: K) => {
    setPrefs((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const resetPrefs = () => setPrefs(DEFAULT_PREFS)

  return { prefs, hydrated, togglePref, resetPrefs }
}
