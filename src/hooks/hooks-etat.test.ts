import { act, renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { useA11yPrefs } from "./use-a11y-prefs"
import { useTextToSpeech } from "./use-text-to-speech"

// P3.0 du lot du panneau : les trois hooks ne posent plus d'état de façon synchrone dans un effet
// (react-hooks/set-state-in-effect). Ces tests fixent ce que la correction doit garder ou rendre vrai.

afterEach(() => {
  window.localStorage.clear()
  document.documentElement.className = ""
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe("useA11yPrefs", () => {
  it("relit les préférences enregistrées", () => {
    window.localStorage.setItem(
      "orientai_a11y_prefs_v1",
      JSON.stringify({ version: 1, dyslexiaMode: true, voiceOutput: false, streamingDisabled: true, falcMode: false }),
    )
    const { result } = renderHook(() => useA11yPrefs())
    expect(result.current.hydrated).toBe(true)
    expect(result.current.prefs.dyslexiaMode).toBe(true)
    expect(result.current.prefs.streamingDisabled).toBe(true)
    expect(document.documentElement.classList.contains("a11y-dyslexia")).toBe(true)
  })

  it("un réglage changé dans les paramètres est vu par la conversation (deux appels du hook)", () => {
    const reglages = renderHook(() => useA11yPrefs())
    const conversation = renderHook(() => useA11yPrefs())
    act(() => reglages.result.current.togglePref("streamingDisabled"))
    expect(conversation.result.current.prefs.streamingDisabled).toBe(true)
    expect(JSON.parse(window.localStorage.getItem("orientai_a11y_prefs_v1") ?? "{}").streamingDisabled).toBe(true)
    act(() => conversation.result.current.resetPrefs())
    expect(reglages.result.current.prefs.streamingDisabled).toBe(false)
  })

  it("valeur illisible : préférences par défaut", () => {
    window.localStorage.setItem("orientai_a11y_prefs_v1", "{pas du json")
    const { result } = renderHook(() => useA11yPrefs())
    expect(result.current.prefs.dyslexiaMode).toBe(false)
  })
})

describe("useTextToSpeech", () => {
  it("supported suit la présence de speechSynthesis", () => {
    const avant = Object.getOwnPropertyDescriptor(window, "speechSynthesis")
    const sans = renderHook(() => useTextToSpeech())
    expect(sans.result.current.supported).toBe("speechSynthesis" in window)
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: { cancel: () => {}, getVoices: () => [], speak: () => {} },
    })
    const avec = renderHook(() => useTextToSpeech())
    expect(avec.result.current.supported).toBe(true)
    avec.unmount()
    if (avant) Object.defineProperty(window, "speechSynthesis", avant)
    else delete (window as { speechSynthesis?: unknown }).speechSynthesis
  })
})
