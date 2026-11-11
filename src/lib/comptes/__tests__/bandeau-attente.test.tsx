/**
 * Le bandeau « En attente de votre parent », rendu par les écrans générés (ordre 2026-11-11-2130, casse 1). Il disait « parent@exemple.fr »
 * et « 7 jours » à tous ; il dit maintenant l'adresse masquée par le serveur et la vraie fin du lien, à l'ordinateur comme au téléphone.
 */
import { render, screen } from "@testing-library/react"
import { createElement } from "react"
import { describe, expect, it, vi } from "vitest"

import CompteOrdi from "@/components/parcours/gen/CompteOrdi.gen"
import CompteTel from "@/components/parcours/gen/CompteTel.gen"
import { MachineCompte } from "@/components/parcours/MachineCompte"

const reel = (attente: unknown) => ({
  moi: { connecte: true, offre: "gratuit", mineur: true, prenom: "Léa", email: "lea@exemple.test", classe: "Seconde" },
  etat: "attente",
  attente,
  offres: null,
  rafraichir: vi.fn(),
  quitterAppareil: vi.fn(),
  viderEffacements: vi.fn(async () => true),
  oublierEffacements: vi.fn(),
  api: {},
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
