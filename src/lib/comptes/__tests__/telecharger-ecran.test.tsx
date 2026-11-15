/**
 * « Télécharger mes données » dans Mon compte (ordre 2026-11-14-1855, lot 1 ; BACKLOG, item ouvert le 14/11). Sur main 3e24542, le bouton des
 * deux écrans générés appelait `v.portail` (portail de Stripe) : la règle du générateur comparait le texte du bouton (« Télécharger ») au
 * libellé de sa ligne. Témoin : ce fichier rejoué sur les écrans de 3e24542 rougit sur les deux côtés (trace dans le lot-done 1).
 */
import { fireEvent, render, screen, within } from "@testing-library/react"
import { createElement } from "react"
import { describe, expect, it, vi } from "vitest"

import CompteOrdi from "@/components/parcours/gen/CompteOrdi.gen"
import CompteTel from "@/components/parcours/gen/CompteTel.gen"
import { MachineCompte } from "@/components/parcours/MachineCompte"

describe.each([
  ["ordinateur", CompteOrdi],
  ["téléphone", CompteTel],
])("Télécharger mes données, %s", (_, Vue) => {
  it("lance l'export du compte, jamais le portail de Stripe", () => {
    const telecharger = vi.fn(async () => true)
    const ouvrirPortail = vi.fn(async () => null)
    render(
      createElement(MachineCompte as never, {
        reel: {
          moi: { connecte: true, offre: "gratuit", prenom: "Léa", email: "lea@exemple.test", classe: "Terminale", mineur: false },
          etat: "",
          attente: null,
          offres: null,
          rafraichir: vi.fn(),
          quitterAppareil: vi.fn(),
          viderEffacements: vi.fn(async () => true),
          oublierEffacements: vi.fn(),
          telecharger,
          api: { ouvrirPortail },
          entrer: vi.fn(),
        },
        Vue,
      } as never),
    )
    const ligne = screen.getByText("Télécharger mes données").closest(".regl-ligne") as HTMLElement
    fireEvent.click(within(ligne).getByRole("button", { name: "Télécharger" }))
    expect(telecharger).toHaveBeenCalledTimes(1)
    expect(ouvrirPortail).not.toHaveBeenCalled()
  })
})
