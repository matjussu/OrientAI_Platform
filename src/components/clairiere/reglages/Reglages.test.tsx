// @vitest-environment jsdom
/**
 * Réglages a repris l'aspect de `main` (Matteo 14370) : les mêmes blocs à tout état de compte, et la logique change derrière, sans texte faux.
 * Le composant est réel, ses contextes sont doublés aux seules valeurs lues.
 */
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const etat = vi.hoisted(() => ({ moi: null as { connecte: boolean; prenom?: string } | null, clearAll: vi.fn(), vider: vi.fn(), modifier: vi.fn(), setProfile: vi.fn() }))

vi.mock("@/lib/parcours/api", () => ({ modifierProfil: (c: unknown) => etat.modifier(c) }))

vi.mock("@/lib/clairiere/effacement", async (original) => ({ ...(await original<typeof import("@/lib/clairiere/effacement")>()), viderCetAppareil: () => etat.vider() }))

vi.mock("@/contexts/droits-context", () => ({ useDroits: () => ({ moi: etat.moi, rafraichir: () => {}, ouvrirInvitation: () => {} }) }))
vi.mock("@/contexts/conversations-context", () => ({ useConversations: () => ({ conversations: [{ id: "a" }], clearAll: etat.clearAll }) }))
vi.mock("@/contexts/profile-context", () => ({ useProfile: () => ({ profile: null, setProfile: etat.setProfile, clearProfile: () => {} }) }))
vi.mock("@/contexts/possibilites-context", () => ({ usePossibilites: () => ({ pret: false }) }))
vi.mock("@/hooks/use-a11y-prefs", () => ({ useA11yPrefs: () => ({ prefs: { dyslexie: false, taille: "normal" }, basculerDyslexie: () => {}, choisirTaille: () => {} }) }))
vi.mock("../Coquille", () => ({ Coquille: ({ ordi, tel }: { ordi: unknown; tel: unknown }) => <>{ordi as never}{tel as never}</>, useCoquille: () => ({ ouvrirMenu: () => {} }) }))

import { Reglages } from "./Reglages"

const CLE = "orientai_history_v2"

beforeEach(() => {
  etat.moi = null
  etat.setProfile = vi.fn()
  etat.clearAll = vi.fn(() => window.localStorage.removeItem(CLE))
  window.localStorage.clear()
  window.localStorage.setItem(CLE, '{"version":2,"conversations":[{"id":"a"}]}')
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} unobserve() {} })
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe("la page de main, à tout état de compte", () => {
  for (const [nom, moi] of [["connecté", { connecte: true, prenom: "Léa" }], ["sans compte", { connecte: false }], ["droits inconnus", null]] as const) {
    it(`${nom} : les quatre blocs, aucun bloc propre au compte`, () => {
      etat.moi = moi
      render(<Reglages />)
      for (const titre of ["VOUS", "LECTURE", "VOS DONNÉES", "À PROPOS"]) expect(screen.getAllByText(titre).length).toBeGreaterThan(0)
      expect(screen.queryAllByText("VOTRE COMPTE")).toEqual([])
      expect(screen.getAllByText(/Effacer l'historique/).length).toBeGreaterThan(0)
      expect(screen.getAllByText("Tout effacer sur cet appareil").length).toBeGreaterThan(0)
    })
  }
})

describe("pas de texte faux", () => {
  it("connecté : la phrase dit que les questions sont sur le compte", () => {
    etat.moi = { connecte: true, prenom: "Léa" }
    render(<Reglages />)
    expect(screen.getAllByText(/Vos questions sont gardées sur votre compte/).length).toBeGreaterThan(0)
    expect(screen.queryAllByText(/Vos questions, vos formations/)).toEqual([])
  })
  it("sans compte : la phrase de main, mot pour mot", () => {
    etat.moi = { connecte: false }
    render(<Reglages />)
    expect(screen.getAllByText("Vos questions, vos formations sauvegardées et vos réglages sont stockés sur votre appareil.").length).toBeGreaterThan(0)
  })
  it("connecté : la confirmation dit que les questions restent sur le compte", () => {
    etat.moi = { connecte: true, prenom: "Léa" }
    render(<Reglages />)
    fireEvent.click(screen.getAllByText("Tout effacer sur cet appareil")[0])
    expect(screen.getAllByText(/Vos questions et votre prénom restent sur votre compte/).length).toBeGreaterThan(0)
  })
})

describe("Effacer l'historique", () => {
  it("connecté : effacé, et pas d'Annuler, le serveur a déjà effacé", () => {
    etat.moi = { connecte: true, prenom: "Léa" }
    render(<Reglages />)
    fireEvent.click(screen.getAllByText(/Effacer l'historique/)[0])
    expect(etat.clearAll).toHaveBeenCalledTimes(1)
    expect(screen.getAllByText("Historique effacé.").length).toBeGreaterThan(0)
    expect(screen.queryByText("Annuler")).toBeNull()
  })

  for (const [nom, moi] of [["sans compte", { connecte: false }], ["droits inconnus", null]] as const) {
    it(`${nom} : Annuler rend l'historique sur l'appareil`, () => {
      etat.moi = moi
      render(<Reglages />)
      const avant = window.localStorage.getItem(CLE)
      fireEvent.click(screen.getAllByText(/Effacer l'historique/)[0])
      expect(etat.clearAll).toHaveBeenCalledTimes(1)
      expect(window.localStorage.getItem(CLE)).toBeNull()
      fireEvent.click(screen.getAllByText("Annuler")[0])
      expect(window.localStorage.getItem(CLE)).toBe(avant)
    })
  }
})

describe("Tout effacer", () => {
  it("passe par un vrai chargement : la mémoire de la page ne survit pas", () => {
    etat.moi = { connecte: false }
    etat.vider = vi.fn()
    render(<Reglages />)
    fireEvent.click(screen.getAllByText("Tout effacer sur cet appareil")[0])
    fireEvent.click(screen.getAllByText("Tout effacer").find((b) => b.tagName === "BUTTON")!)
    expect(etat.vider).toHaveBeenCalledTimes(1)
  })
})

describe("le prénom d'un compte", () => {
  it("se lit sur le compte et s'enregistre sur le compte, pas sur l'appareil", async () => {
    etat.moi = { connecte: true, prenom: "Léa" }
    etat.modifier = vi.fn(async () => ({ ok: true }))
    render(<Reglages />)
    const champ = screen.getAllByLabelText("Prénom")[0] as HTMLInputElement
    expect(champ.value).toBe("Léa")
    fireEvent.change(champ, { target: { value: "  Lou " } })
    fireEvent.blur(champ)
    expect(etat.modifier).toHaveBeenCalledWith({ prenom: "Lou" })
    expect(etat.setProfile).not.toHaveBeenCalled()
  })
  it("refusé : le champ revient à ce que le compte contient", async () => {
    etat.moi = { connecte: true, prenom: "Léa" }
    etat.modifier = vi.fn(async () => ({ ok: false, code: "RESEAU" }))
    render(<Reglages />)
    const champ = screen.getAllByLabelText("Prénom")[0] as HTMLInputElement
    fireEvent.change(champ, { target: { value: "Lou" } })
    fireEvent.blur(champ)
    await waitFor(() => expect(champ.value).toBe("Léa"))
  })
  it("sans compte : il reste sur l'appareil, sans appel au serveur", () => {
    etat.moi = { connecte: false }
    etat.modifier = vi.fn(async () => ({ ok: true }))
    render(<Reglages />)
    const champ = screen.getAllByLabelText("Prénom")[0]
    fireEvent.change(champ, { target: { value: "Lou" } })
    fireEvent.blur(champ)
    expect(etat.setProfile).toHaveBeenCalled()
    expect(etat.modifier).not.toHaveBeenCalled()
  })
})
