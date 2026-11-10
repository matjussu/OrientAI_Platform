import { render } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { AvatarPaysage, graine, paysageDuPrenom } from "./AvatarPaysage"

const VERTS = ["#127A49", "#2E8C5B", "#0E6A3E"]

describe("AvatarPaysage", () => {
  it("donne le même paysage au même prénom, sans casse, accents ni espaces autour", () => {
    expect(paysageDuPrenom("Léa")).toEqual(paysageDuPrenom("lea"))
    expect(paysageDuPrenom("  LÉA ")).toEqual(paysageDuPrenom("Léa"))
    expect(graine("Chloé")).toBe(graine("chloe"))
  })

  it("varie d'un prénom à l'autre : sur 40 prénoms, les 3 ciels et les 2 côtés du soleil sortent", () => {
    // Contrôle de la variété : une graine constante (le défaut le plus probable) ne donnerait qu'un ciel et un côté.
    const prenoms = "Léa Hugo Inès Noah Camille Yanis Chloé Lucas Emma Adam Jade Louis Alice Gabriel Lina Raphaël Rose Arthur Mia Jules Anna Paul Zoé Tom Manon Nathan Sarah Ethan Lou Sacha Juliette Malo Romy Liam Nina Léo Clara Hédi Iris Marius".split(" ")
    const tous = prenoms.map((p) => paysageDuPrenom(p))
    expect(new Set(tous.map((t) => t.ciel))).toEqual(new Set(VERTS))
    expect(new Set(tous.map((t) => t.soleil))).toEqual(new Set(["gauche", "droite"]))
    // Témoin (règle 9) : le même contrôle, appliqué à une graine constante, doit échouer.
    const constant = prenoms.map(() => paysageDuPrenom("léa"))
    expect(new Set(constant.map((t) => t.ciel))).not.toEqual(new Set(VERTS))
  })

  it("sans prénom : ni soleil ni sapin, ciel pâle", () => {
    for (const vide of [null, "", "   "]) expect(paysageDuPrenom(vide)).toEqual({ ciel: "#8dc3a7", soleil: null })
    const { container } = render(<AvatarPaysage prenom={null} className="avatar" />)
    expect(container.querySelector('circle[fill="#F6C445"]')).toBeNull()
    expect(container.querySelectorAll("path").length).toBe(2)
  })

  it("avec prénom : un soleil et un sapin, et rien de lisible par un lecteur d'écran", () => {
    const { container } = render(<AvatarPaysage prenom="Léa" className="avatar" />)
    const span = container.querySelector("span.avatar")!
    expect(span.getAttribute("aria-hidden")).toBe("true")
    expect(span.textContent).toBe("")
    expect(container.querySelectorAll('circle[fill="#F6C445"]').length).toBe(1)
    expect(container.querySelectorAll("path").length).toBe(3)
  })

  it("deux avatars sur la même page ont chacun leur découpe", () => {
    const { container } = render(
      <>
        <AvatarPaysage prenom="Léa" className="avatar" />
        <AvatarPaysage prenom="Hugo" className="avatar" />
      </>,
    )
    const ids = [...container.querySelectorAll("clipPath")].map((c) => c.id)
    expect(new Set(ids).size).toBe(2)
  })
})
