import { describe, expect, it } from "vitest"

import { CLASSES } from "@/lib/comptes/listes"

import { campagneDe, classeConnue } from "./echeances-classe"

describe("Échéances selon la classe (points 4 et 8 de l'ordre 2026-11-05-1915)", () => {
  it("Parcoursup pour les trois classes du lycée, Mon Master pour les neuf autres", () => {
    expect(CLASSES.length).toBe(12)
    expect(CLASSES.filter((c) => campagneDe(c) === "parcoursup")).toEqual(["Seconde", "Première", "Terminale"])
    expect(CLASSES.filter((c) => campagneDe(c) === "monmaster")).toEqual(["BTS", "BUT", "Prépa", "Licence 1", "Licence 2", "Licence 3", "Master 1", "Master 2", "Autre"])
  })

  it("classe inconnue ou absente : aucune campagne, la page de main", () => {
    expect([campagneDe(null), campagneDe(undefined), campagneDe(""), campagneDe("Doctorat")]).toEqual([null, null, null, null])
  })

  it("forme d'adresse : casse, accents et espaces ignorés", () => {
    expect([classeConnue("premiere"), classeConnue("licence2"), classeConnue("MASTER 1"), classeConnue("prepa")]).toEqual(["Première", "Licence 2", "Master 1", "Prépa"])
  })
})
