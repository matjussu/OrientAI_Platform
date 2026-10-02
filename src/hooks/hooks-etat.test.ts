import { act, renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { useA11yPrefs } from "./use-a11y-prefs"
import { useTextToSpeech } from "./use-text-to-speech"
import { useTypewriter } from "./use-typewriter"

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

describe("useTypewriter", () => {
  it("désactivé : texte complet tout de suite", () => {
    const { result } = renderHook(() => useTypewriter("Bonjour", { enabled: false }))
    expect(result.current.displayed).toBe("Bonjour")
    expect(result.current.isTyping).toBe(false)
  })

  it("tape caractère par caractère, puis repart de zéro quand le texte change", () => {
    // vitest.setup.ts répond oui à « prefers-reduced-motion: reduce » : sans ce remplacement, le hook ne tape
    // jamais et le test ne mesure rien.
    vi.spyOn(window, "matchMedia").mockImplementation(
      (query: string) => ({ matches: false, media: query }) as MediaQueryList,
    )
    vi.useFakeTimers()
    const { result, rerender } = renderHook(({ t }) => useTypewriter(t, { speedMs: 10 }), {
      initialProps: { t: "abc" },
    })
    expect(result.current.displayed).toBe("")
    act(() => vi.advanceTimersByTime(20))
    expect(result.current.displayed).toBe("ab")
    act(() => vi.advanceTimersByTime(50))
    expect(result.current.displayed).toBe("abc")
    expect(result.current.isTyping).toBe(false)
    rerender({ t: "xyz" })
    expect(result.current.displayed).toBe("")
    act(() => vi.advanceTimersByTime(10))
    expect(result.current.displayed).toBe("x")
  })
})
