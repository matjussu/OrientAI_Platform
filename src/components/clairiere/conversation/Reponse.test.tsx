/**
 * Bouton « Écouter la réponse » : la synthèse du navigateur lit la réponse sans marques markdown, et le même bouton
 * l'arrête. Doublure de speechSynthesis (jsdom n'en a pas) : on vérifie ce que le site lui confie, pas la voix.
 */
import { act, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { modeleReponse } from "@/lib/clairiere/reponse"

import { ReponseClaire } from "./Reponse"

const TEXTE = "**Dans une université publique**, une année coûte 178 €.\n\n## À prévoir\n\n| a | b |\n|---|---|"

class Enonce {
  text: string
  lang = ""
  rate = 1
  pitch = 1
  volume = 1
  voice: unknown = null
  onstart: (() => void) | null = null
  onend: (() => void) | null = null
  onerror: (() => void) | null = null
  constructor(t: string) {
    this.text = t
  }
}

let lus: Enonce[] = []
const synthese = {
  speak: vi.fn((u: Enonce) => {
    lus.push(u)
    u.onstart?.()
  }),
  cancel: vi.fn(() => lus.at(-1)?.onend?.()),
  pause: vi.fn(),
  resume: vi.fn(),
  getVoices: () => [],
}

function monter() {
  return render(<ReponseClaire modele={modeleReponse(TEXTE, {})} texte={TEXTE} variante="ordi" ouvrirVerifie={false} />)
}

describe("Écouter la réponse", () => {
  beforeEach(() => {
    lus = []
    vi.stubGlobal("speechSynthesis", synthese)
    vi.stubGlobal("SpeechSynthesisUtterance", Enonce)
  })
  afterEach(() => vi.unstubAllGlobals())

  it("lit la réponse sans marques markdown, puis le même bouton arrête la lecture", () => {
    monter()
    fireEvent.click(screen.getByRole("button", { name: "Écouter la réponse" }))
    expect(lus.map((u) => u.lang)).toEqual(["fr-FR"])
    expect(lus[0].text).toMatch(/^Dans une université publique, une année coûte 178 €\. À prévoir/)
    expect(lus[0].text).not.toMatch(/[*#|]|---/)
    const arreter = screen.getByRole("button", { name: "Arrêter la lecture" })
    expect(arreter.getAttribute("aria-pressed")).toBe("true")
    act(() => arreter.click())
    expect(screen.getByRole("button", { name: "Écouter la réponse" }).getAttribute("aria-pressed")).toBe("false")
  })

  it("témoin : sans synthèse dans le navigateur, pas de bouton qui ne ferait rien", () => {
    vi.unstubAllGlobals()
    expect("speechSynthesis" in window).toBe(false)
    monter()
    expect(screen.queryByRole("button", { name: "Écouter la réponse" })).toBeNull()
    expect(screen.getByRole("button", { name: "Copier la réponse" })).toBeTruthy()
  })
})
