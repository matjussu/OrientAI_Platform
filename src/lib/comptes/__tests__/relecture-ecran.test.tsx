/**
 * La case « Aider à améliorer Claire » dans Mon compte, rendue par les écrans générés (ordre 2026-11-12-1325, lot 0). L'écran ne calcule rien :
 * il montre la case et sa valeur telles que `GET /api/v1/moi` les rend (`relecture`, `relecture_montree`), et le serveur garde le dernier mot.
 */
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { createElement } from "react"
import { describe, expect, it, vi } from "vitest"

import CompteOrdi from "@/components/parcours/gen/CompteOrdi.gen"
import CompteTel from "@/components/parcours/gen/CompteTel.gen"
import { MachineCompte } from "@/components/parcours/MachineCompte"

const reel = (moi: Record<string, unknown>, api: Record<string, unknown> = {}) => ({
  moi: { connecte: true, offre: "gratuit", prenom: "Léa", email: "lea@exemple.test", classe: "Terminale", ...moi },
  etat: "",
  attente: null,
  offres: null,
  rafraichir: vi.fn(),
  quitterAppareil: vi.fn(),
  viderEffacements: vi.fn(async () => true),
  oublierEffacements: vi.fn(),
  api,
  entrer: vi.fn(),
})
/** Décision de Matteo 15229 : aucun texte sous la case, un lien discret vers la section de la politique qui décrit la relecture. */
const lien = () => screen.getByRole("link", { name: "En savoir plus" })

describe.each([
  ["ordinateur", CompteOrdi],
  ["téléphone", CompteTel],
])("case de relecture, %s", (_, Vue) => {
  const monter = (moi: Record<string, unknown>, api: Record<string, unknown> = {}) =>
    render(createElement(MachineCompte as never, { reel: reel(moi, api), Vue } as never))
  const interrupteur = () => screen.getByRole("switch", { name: "Aider à améliorer Claire" })

  it("majeur : cochée d'avance, le libellé seul et « En savoir plus » vers la politique, plus jamais « anonymisées »", () => {
    const { container } = monter({ mineur: false, relecture: true, relecture_montree: true })
    expect(interrupteur().getAttribute("aria-checked")).toBe("true")
    expect(lien().getAttribute("href")).toBe("/confidentialite#section-4")
    expect(container.textContent).not.toContain("anonymis")
    expect(container.textContent).not.toContain("Une relecture de")
  })

  it("15-17 ans, case fermée par le serveur : la phrase « jamais relues », pas d'interrupteur", () => {
    const { container } = monter({ mineur: true, relecture: false, relecture_montree: false })
    expect(screen.queryByRole("switch", { name: "Aider à améliorer Claire" })).toBeNull()
    expect(container.textContent).toContain("Vos questions ne sont jamais relues")
  })

  it("15-17 ans, case ouverte : vide ; cochée, elle part au serveur", async () => {
    const api = { modifierProfil: vi.fn(async () => ({ ok: true })) }
    const { container } = monter({ mineur: true, relecture: false, relecture_montree: true }, api)
    expect(interrupteur().getAttribute("aria-checked")).toBe("false")
    expect(lien().getAttribute("href")).toBe("/confidentialite#section-4")
    expect(container.textContent).not.toContain("Vos questions ne sont jamais relues")
    fireEvent.click(interrupteur())
    expect(api.modifierProfil).toHaveBeenCalledWith({ relecture: true })
    await waitFor(() => expect(interrupteur().getAttribute("aria-checked")).toBe("true"))
  })

  it("refusée par le serveur : la case revient où elle était, et l'élève le lit", async () => {
    const api = { modifierProfil: vi.fn(async () => ({ ok: false, code: "RESEAU" })) }
    const { container } = monter({ mineur: false, relecture: true, relecture_montree: true }, api)
    fireEvent.click(interrupteur())
    expect(api.modifierProfil).toHaveBeenCalledWith({ relecture: false })
    await waitFor(() => expect(container.textContent).toContain("Cela n'a pas marché. Réessayez."))
    expect(interrupteur().getAttribute("aria-checked")).toBe("true")
  })
})
