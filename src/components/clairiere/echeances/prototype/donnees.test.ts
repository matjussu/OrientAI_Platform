import { describe, expect, it } from "vitest"

import { ETAPES } from "@/lib/clairiere/echeances"

import { axe, itemDe, rebours } from "./donnees"

/** PROTOTYPE, à jeter (ordre 2026-11-11-0051) : calculs des directions, sur les étapes de main. */
const e = (id: string) => ETAPES.find((x) => x.id === id)!

describe("statut et compte à rebours", () => {
  it("vœux ouverts le 5 mars : urgents, 6 jours", () => {
    const i = itemDe(e("parcoursup-voeux-2027"), "2027-03-05", null)
    expect(i.statut).toBe("ouverte")
    expect(i.urgente).toBe(true)
    expect(rebours(i)).toBe("Plus que 6 jours")
  })
  it("une ouverture sans source officielle ne s'annonce jamais (confirmation)", () => {
    const i = itemDe(e("parcoursup-confirmation-2027"), "2027-03-05", null)
    expect(i.statut).toBe("a-venir")
    expect(i.avantOuverture).toBeNull()
    expect(rebours(i)).toBeNull()
  })
  it("le logement Crous le 5 mars : lointain, ouvre dans 118 jours", () => {
    const i = itemDe(e("crous-logement-2027"), "2027-03-05", null)
    expect(i.lointaine).toBe(true)
    expect(rebours(i)).toBe("Ouvre dans 118 jours")
  })
  it("faite : ni urgente ni lointaine", () => {
    const i = itemDe(e("parcoursup-voeux-2027"), "2027-03-05", "2027-02-10T18:20:00.000Z")
    expect(i.statut).toBe("faite")
    expect(i.urgente || i.lointaine).toBe(false)
  })
  it("passée non faite", () => {
    expect(itemDe(e("parcoursup-voeux-2027"), "2027-03-12", null).statut).toBe("passee")
  })
})

describe("axe", () => {
  it("les mois se suivent sans trou ni recouvrement, de 0 à 1", () => {
    for (const debut of ["2026-11-11", "2026-12-01", "2027-03-05"]) {
      const a = axe(debut)
      expect(a.mois[0].g).toBe(0)
      expect(a.mois.at(-1)!.d).toBe(1)
      a.mois.slice(1).forEach((m, k) => expect(m.g).toBeCloseTo(a.mois[k].d, 10))
    }
  })
  it("le 5 mars, mars occupe 27 jours sur 210", () => {
    const a = axe("2027-03-05")
    expect(a.total).toBe(210)
    expect(a.mois[0].d).toBeCloseTo(27 / 210, 10)
  })
})
