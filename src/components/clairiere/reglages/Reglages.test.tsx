// @vitest-environment jsdom
/**
 * « Effacer l'historique » et son Annuler (Matteo 12752). Sur un compte connecté, le bloc n'est pas là : Annuler n'y rétablirait que l'appareil, le serveur ayant déjà effacé. Droits inconnus ou en panne : la page d'avant,
 * et Annuler y rend bien l'historique sur l'appareil, sans jamais rouvrir le serveur (410, `synchro.ts`). Le composant est réel, ses contextes sont doublés aux seules valeurs lues, et les deux mises en page rendues ensemble.
 */
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const etat = vi.hoisted(() => ({ moi: null as { connecte: boolean } | null, clearAll: vi.fn(), vider: vi.fn() }))

vi.mock("@/lib/clairiere/effacement", async (original) => ({ ...(await original<typeof import("@/lib/clairiere/effacement")>()), viderCetAppareil: () => etat.vider() }))

vi.mock("@/contexts/droits-context", () => ({ useDroits: () => ({ moi: etat.moi, rafraichir: () => {}, ouvrirInvitation: () => {} }) }))
vi.mock("@/contexts/conversations-context", () => ({ useConversations: () => ({ conversations: [{ id: "a" }], clearAll: etat.clearAll }) }))
vi.mock("@/contexts/profile-context", () => ({ useProfile: () => ({ profile: null, setProfile: () => {}, clearProfile: () => {} }) }))
vi.mock("@/contexts/possibilites-context", () => ({ usePossibilites: () => ({ pret: false }) }))
vi.mock("@/hooks/use-a11y-prefs", () => ({ useA11yPrefs: () => ({ prefs: { dyslexie: false, taille: "normal" }, basculerDyslexie: () => {}, choisirTaille: () => {} }) }))
vi.mock("../Coquille", () => ({ Coquille: ({ ordi, tel }: { ordi: unknown; tel: unknown }) => <>{ordi as never}{tel as never}</>, useCoquille: () => ({ ouvrirMenu: () => {} }) }))

import { Reglages } from "./Reglages"

const CLE = "orientai_history_v2"

beforeEach(() => {
  etat.moi = null
  etat.clearAll = vi.fn(() => window.localStorage.removeItem(CLE))
  window.localStorage.clear()
  window.localStorage.setItem(CLE, '{"version":2,"conversations":[{"id":"a"}]}')
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} unobserve() {} })
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe("Effacer l'historique", () => {
  it("compte connecté : ni le bloc, ni Annuler, seulement le lien vers Mon compte", () => {
    etat.moi = { connecte: true }
    render(<Reglages />)
    expect(screen.queryAllByText(/Effacer l'historique/)).toEqual([])
    expect(screen.queryAllByText("Effacer cet appareil")).toEqual([])
    expect(screen.queryByText("Annuler")).toBeNull()
    expect(screen.getAllByText("Mon compte").length).toBeGreaterThan(0)
  })

  it("sans compte : pas de bloc d'historique non plus, seulement Effacer cet appareil", () => {
    etat.moi = { connecte: false }
    render(<Reglages />)
    expect(screen.queryAllByText(/Effacer l'historique/)).toEqual([])
    expect(screen.getAllByText("Effacer cet appareil").length).toBeGreaterThan(0)
  })

  it("sans compte, Effacer passe par un vrai chargement : la mémoire de la page ne survit pas", () => {
    etat.moi = { connecte: false }
    etat.vider = vi.fn()
    render(<Reglages />)
    fireEvent.click(screen.getAllByRole("button", { name: "Effacer" })[0])
    expect(etat.vider).toHaveBeenCalledTimes(1)
  })

  it("au retour du chargement, la page dit que l'appareil est vide, et plus rien à effacer", () => {
    etat.moi = { connecte: false }
    window.history.pushState({}, "", "/reglages?vide=1")
    render(<Reglages />)
    expect(screen.getAllByText("Cet appareil est vide").length).toBeGreaterThan(0)
    expect(screen.queryAllByText("Effacer cet appareil")).toEqual([])
    window.history.pushState({}, "", "/reglages")
  })

  it("droits inconnus : le bloc d'avant, Annuler y rend l'historique sur l'appareil", () => {
    render(<Reglages />)
    const avant = window.localStorage.getItem(CLE)
    fireEvent.click(screen.getAllByText(/Effacer l'historique/)[0])
    expect(etat.clearAll).toHaveBeenCalledTimes(1)
    expect(window.localStorage.getItem(CLE)).toBeNull()
    fireEvent.click(screen.getAllByText("Annuler")[0])
    expect(window.localStorage.getItem(CLE)).toBe(avant)
  })
})
