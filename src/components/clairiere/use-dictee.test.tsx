/**
 * Dictée de la question (use-dictee.ts) sur le champ de la conversation : le texte reconnu remplit le champ, le même
 * bouton arrête l'écoute. Doublure de la reconnaissance vocale (jsdom n'en a pas).
 */
import { act, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const info = vi.fn()
// Avis de Clairière (avis.tsx) à la place de sonner depuis le 16/10 (Matteo 12838).
vi.mock("./avis", () => ({ annoncer: (...a: unknown[]) => info(...a) }))

import { ChampConversation } from "./conversation/VueConversation"

const demarrees: Reco[] = []
const derniere = () => demarrees.at(-1) ?? null
class Reco {
  lang = ""
  interimResults = true
  maxAlternatives = 0
  onresult: ((e: unknown) => void) | null = null
  onerror: ((e: unknown) => void) | null = null
  onend: (() => void) | null = null
  start = vi.fn(() => {
    demarrees.push(this)
  })
  stop = vi.fn(() => this.onend?.())
  abort = vi.fn()
}

const monter = () => render(<ChampConversation variante="ordi" enCours={false} onEnvoyer={vi.fn()} onArreter={vi.fn()} />)

describe("dictée", () => {
  beforeEach(() => {
    demarrees.length = 0
    info.mockClear()
  })
  afterEach(() => vi.unstubAllGlobals())

  it("le texte reconnu remplit le champ ; le même bouton arrête l'écoute", () => {
    vi.stubGlobal("webkitSpeechRecognition", Reco)
    monter()
    fireEvent.click(screen.getByRole("button", { name: "Dicter la question" }))
    expect(derniere()?.lang).toBe("fr-FR")
    const arreter = screen.getByRole("button", { name: "Arrêter la dictée" })
    expect(arreter.getAttribute("aria-pressed")).toBe("true")
    act(() => derniere()!.onresult!({ results: [[{ transcript: " quelles licences à Lyon ? " }]] }))
    expect((screen.getByRole("textbox", { name: "Votre question" }) as HTMLTextAreaElement).value).toBe("quelles licences à Lyon ?")
    act(() => arreter.click())
    expect(derniere()!.stop).toHaveBeenCalledTimes(1)
    expect(screen.getByRole("button", { name: "Dicter la question" }).getAttribute("aria-pressed")).toBe("false")
  })

  it("une dictée en panne le dit en une phrase calme, sans le code brut du navigateur (« network »)", () => {
    vi.stubGlobal("webkitSpeechRecognition", Reco)
    monter()
    fireEvent.click(screen.getByRole("button", { name: "Dicter la question" }))
    act(() => derniere()!.onerror!({ error: "network" }))
    expect(info).toHaveBeenCalledTimes(1)
    const avis = info.mock.calls[0][0] as { texte: string }
    expect(avis.texte).toBe("La dictée n'a pas marché. Vous pouvez écrire votre question.")
    expect(avis.texte).not.toContain("network")
  })

  it("témoin : sans reconnaissance dans le navigateur, le clic le dit au lieu de ne rien faire", () => {
    expect("webkitSpeechRecognition" in window || "SpeechRecognition" in window).toBe(false)
    monter()
    fireEvent.click(screen.getByRole("button", { name: "Dicter la question" }))
    expect(info).toHaveBeenCalledTimes(1)
    expect(info.mock.calls[0][0]).toEqual({ ton: "info", texte: "La dictée n'est pas disponible dans ce navigateur. Essayez Chrome, Edge ou Safari." })
    expect(derniere()).toBeNull()
  })
})
