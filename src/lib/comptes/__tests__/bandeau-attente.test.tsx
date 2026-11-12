/**
 * Le bandeau « En attente de votre parent », rendu par les écrans générés (ordre 2026-11-11-2130, casse 1). Il disait « parent@exemple.fr »
 * et « 7 jours » à tous ; il dit maintenant l'adresse masquée par le serveur et la vraie fin du lien, à l'ordinateur comme au téléphone.
 */
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { createElement } from "react"
import { describe, expect, it, vi } from "vitest"

import CompteOrdi from "@/components/parcours/gen/CompteOrdi.gen"
import CompteTel from "@/components/parcours/gen/CompteTel.gen"
import { MachineCompte } from "@/components/parcours/MachineCompte"

const reel = (attente: unknown, api: Record<string, unknown> = {}) => ({
  moi: { connecte: true, offre: "gratuit", mineur: true, prenom: "Léa", email: "lea@exemple.test", classe: "Seconde" },
  etat: "attente",
  attente,
  offres: null,
  rafraichir: vi.fn(),
  quitterAppareil: vi.fn(),
  viderEffacements: vi.fn(async () => true),
  oublierEffacements: vi.fn(),
  api,
  entrer: vi.fn(),
})

describe.each([
  ["ordinateur", CompteOrdi],
  ["téléphone", CompteTel],
])("bandeau d'attente, %s", (_, Vue) => {
  it("l'adresse masquée et la date de fin du lien", () => {
    const { container } = render(createElement(MachineCompte as never, { reel: reel({ parent: "p•••@gmail.com", expire_le: "2026-11-18T20:30:00.000Z" }), Vue } as never))
    expect(screen.getByText("Le lien est parti à p•••@gmail.com. Il reste valable jusqu'au 18 novembre 2026. En attendant, votre accès gratuit continue.")).toBeTruthy()
    expect(container.textContent).not.toContain("parent@exemple.fr")
    expect(container.textContent).not.toContain("7 jours")
    expect(container.textContent).not.toContain("[adresse]")
  })

  it("sans adresse ni date lues : une phrase vraie, sans exemple", () => {
    const { container } = render(createElement(MachineCompte as never, { reel: reel(null), Vue } as never))
    expect(screen.getByText("Le lien est parti à votre parent. En attendant, votre accès gratuit continue.")).toBeTruthy()
    expect(container.textContent).not.toContain("[adresse]")
    expect(container.textContent).not.toContain("[date]")
  })
})

describe.each([
  ["ordinateur", CompteOrdi],
  ["téléphone", CompteTel],
])("les trois gestes du bandeau, %s (casse 1 bis)", (_, Vue) => {
  const ATT = { parent: "p•••@gmail.com", expire_le: "2026-11-18T20:30:00.000Z", offre: "pack" }

  it("Annuler la demande : le serveur annule, le bandeau part", async () => {
    const api = { annulerLienParent: vi.fn(async () => ({ ok: true })) }
    const { container } = render(createElement(MachineCompte as never, { reel: reel(ATT, api), Vue } as never))
    fireEvent.click(screen.getByRole("button", { name: "Annuler la demande" }))
    await waitFor(() => expect(container.textContent).not.toContain("En attente de votre parent"))
    expect(container.textContent).toContain("Demande annulée.")
    expect(api.annulerLienParent).toHaveBeenCalledTimes(1)
  })

  it("Annuler en panne : le bandeau reste, l'élève est prévenu", async () => {
    const api = { annulerLienParent: vi.fn(async () => ({ ok: false, code: "RESEAU" })) }
    const { container } = render(createElement(MachineCompte as never, { reel: reel(ATT, api), Vue } as never))
    fireEvent.click(screen.getByRole("button", { name: "Annuler la demande" }))
    await waitFor(() => expect(container.textContent).toContain("Cela n'a pas marché. Réessayez."))
    expect(container.textContent).toContain("En attente de votre parent")
  })

  it("Renvoyer : la nouvelle fin du lien s'affiche ; trop d'envois : la phrase déjà en prod", async () => {
    const api = { renvoyerLienParent: vi.fn(async () => ({ ok: true, corps: { ok: true, parent: "p•••@gmail.com", expire_le: "2026-11-19T08:00:00.000Z" } })) }
    const { container } = render(createElement(MachineCompte as never, { reel: reel(ATT, api), Vue } as never))
    fireEvent.click(screen.getByRole("button", { name: "Renvoyer" }))
    await waitFor(() => expect(container.textContent).toContain("Il reste valable jusqu'au 19 novembre 2026."))
    expect(container.textContent).toContain("Lien renvoyé.")
    api.renvoyerLienParent.mockResolvedValueOnce({ ok: false, code: "TROP_DE_LIENS" } as never)
    fireEvent.click(screen.getByRole("button", { name: "Renvoyer" }))
    await waitFor(() => expect(container.textContent).toContain("Vous avez envoyé plusieurs liens. Réessayez demain."))
  })

  it("Changer d'adresse : rouvre la saisie avec la même offre, sans rien annuler", () => {
    const api = { annulerLienParent: vi.fn() }
    const r = reel(ATT, api)
    render(createElement(MachineCompte as never, { reel: r, Vue } as never))
    fireEvent.click(screen.getByRole("button", { name: "Changer d'adresse" }))
    expect(r.entrer).toHaveBeenCalledWith("/offres/parent?depuis=compte")
    expect(JSON.parse(sessionStorage.getItem("clairiere_choix_offre")!)).toEqual({ offre: "pack", accord: false })
    expect(api.annulerLienParent).not.toHaveBeenCalled()
  })
})
