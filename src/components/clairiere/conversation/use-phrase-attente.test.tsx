/**
 * B364 : l'attente n'est plus silencieuse.
 *
 * Levier de falsification : CLAIRIERE_SABOTAGE=silence recule les délais hors de portée (le site redevient muet) ; les tests
 * marqués doivent rougir.
 */
import { act, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { PHRASE_REPRISE, PHRASES_SILENCE, SILENCE_MS } from "@/lib/clairiere/attente-tour"

import { usePhraseAttente } from "./use-phrase-attente"

const delais = process.env.CLAIRIERE_SABOTAGE === "silence" ? { premier: 1e9, second: 2e9 } : SILENCE_MS

function monter(initial: { enCours: boolean; etapes: unknown[]; reprise: boolean }) {
  return renderHook((p: typeof initial) => usePhraseAttente(p.enCours, p.etapes, p.reprise, delais), { initialProps: initial })
}
const avancer = (ms: number) => act(() => vi.advanceTimersByTime(ms))

describe("usePhraseAttente", () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it("levier : rien avant le premier délai, puis les deux phrases dans l'ordre", () => {
    const { result } = monter({ enCours: true, etapes: [], reprise: false })
    avancer(SILENCE_MS.premier - 1)
    expect(result.current).toBeNull()
    avancer(1)
    expect(result.current).toBe(PHRASES_SILENCE.premier)
    avancer(SILENCE_MS.second - SILENCE_MS.premier - 1)
    expect(result.current).toBe(PHRASES_SILENCE.premier)
    avancer(1)
    expect(result.current).toBe(PHRASES_SILENCE.second)
  })

  it("levier : une nouvelle étape retire la phrase et remet le silence à zéro", () => {
    const { result, rerender } = monter({ enCours: true, etapes: [], reprise: false })
    avancer(SILENCE_MS.second)
    expect(result.current).toBe(PHRASES_SILENCE.second)
    rerender({ enCours: true, etapes: [{ n: 1 }], reprise: false })
    expect(result.current).toBeNull()
    avancer(SILENCE_MS.premier - 1)
    expect(result.current).toBeNull()
    avancer(1)
    expect(result.current).toBe(PHRASES_SILENCE.premier)
  })

  it("levier : les étapes qui se suivent à moins du délai ne font jamais paraître la phrase", () => {
    const { result, rerender } = monter({ enCours: true, etapes: [], reprise: false })
    for (let i = 0; i < 5; i++) {
      avancer(SILENCE_MS.premier - 1)
      expect(result.current).toBeNull()
      rerender({ enCours: true, etapes: [{ n: i }], reprise: false })
    }
    avancer(SILENCE_MS.premier)
    expect(result.current).toBe(PHRASES_SILENCE.premier)
  })

  it("fin du tour : la phrase part et aucun minuteur ne reste", () => {
    const etapes: unknown[] = []
    const { result, rerender } = monter({ enCours: true, etapes, reprise: false })
    avancer(SILENCE_MS.premier)
    rerender({ enCours: false, etapes, reprise: false })
    expect(result.current).toBeNull()
    expect(vi.getTimerCount()).toBe(0)
  })

  it("pendant la reprise : la phrase de la reprise, sans minuteur de silence ; le silence repart après", () => {
    const etapes: unknown[] = []
    const { result, rerender } = monter({ enCours: true, etapes, reprise: true })
    expect(result.current).toBe(PHRASE_REPRISE)
    expect(vi.getTimerCount()).toBe(0)
    avancer(SILENCE_MS.second)
    expect(result.current).toBe(PHRASE_REPRISE)
    rerender({ enCours: true, etapes, reprise: false })
    expect(result.current).toBeNull()
    avancer(SILENCE_MS.premier)
    expect(result.current).toBe(delais === SILENCE_MS ? PHRASES_SILENCE.premier : null)
  })
})
