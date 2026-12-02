import { describe, expect, it } from "vitest"

import { CLASSES } from "@/lib/comptes/listes"

import { classeConnue, echeancesDe, packParcoursup, REGLES, regleDe } from "./regle-classe"

describe("Règle par classe, un seul endroit (ordre 2026-12-02-0910, point C8)", () => {
  it("chaque classe de listes.ts a sa règle, et aucune règle ne vise une classe hors de la liste", () => {
    // Une preuve sur zéro classe ne prouve rien : la liste fermée en compte 12 (listes.ts, relevé du 05/11).
    expect(CLASSES.length).toBe(12)
    for (const c of CLASSES) expect(REGLES[c], `classe sans règle : ${c}`).toBeDefined()
    expect(Object.keys(REGLES).sort()).toEqual([...CLASSES].sort())
  })

  it("Échéances : Parcoursup au lycée, Mon Master en Licence 3 et en BUT, aucune campagne ailleurs (Matteo 16250)", () => {
    expect(CLASSES.filter((c) => echeancesDe(c) === "parcoursup")).toEqual(["Seconde", "Première", "Terminale"])
    expect(CLASSES.filter((c) => echeancesDe(c) === "monmaster")).toEqual(["BUT", "Licence 3"])
    expect(CLASSES.filter((c) => echeancesDe(c) === "aucune")).toEqual(["BTS", "Prépa", "Licence 1", "Licence 2", "Master 1", "Master 2", "Autre"])
  })

  it("frise de l'accueil : Parcoursup au lycée, Mon Master en Licence 3 et en BUT (C1, Matteo 16267), aucune ailleurs", () => {
    expect(CLASSES.filter((c) => REGLES[c].frise === "parcoursup")).toEqual(["Seconde", "Première", "Terminale"])
    expect(CLASSES.filter((c) => REGLES[c].frise === "monmaster")).toEqual(["BUT", "Licence 3"])
    // Frise et page Échéances suivent la même règle.
    for (const c of CLASSES) expect(REGLES[c].frise ?? "aucune").toBe(REGLES[c].echeances)
  })

  it("mention des dates reportées : éteinte pour toutes les classes (Matteo 16271, B809)", () => {
    expect(CLASSES.filter((c) => REGLES[c].mention)).toEqual([])
  })

  it("pack : Parcoursup au lycée, Mon Master ailleurs (C5, option B, Matteo 16267)", () => {
    expect(CLASSES.filter((c) => packParcoursup(c))).toEqual(["Seconde", "Première", "Terminale"])
    expect(CLASSES.filter((c) => REGLES[c].pack === "pack_monmaster")).toHaveLength(9)
  })

  it("questions proposées : un profil par classe", () => {
    expect(Object.fromEntries(CLASSES.map((c) => [c, REGLES[c].questions]))).toEqual({
      Seconde: "lycee", Première: "lycee", Terminale: "lycee",
      BTS: "premier_cycle", BUT: "premier_cycle", "Licence 1": "premier_cycle", "Licence 2": "premier_cycle",
      "Licence 3": "licence3", "Master 1": "master", "Master 2": "master", Prépa: "prepa", Autre: "visiteur",
    })
  })

  it("classe inconnue ou absente : aucune règle, chaque écran garde son rendu d'avant", () => {
    expect([regleDe(null), regleDe(undefined), regleDe(""), regleDe("Doctorat")]).toEqual([null, null, null, null])
    expect(echeancesDe(null)).toBeNull()
  })

  it("forme d'adresse : casse, accents et espaces ignorés", () => {
    expect([classeConnue("premiere"), classeConnue("licence2"), classeConnue("MASTER 1"), classeConnue("prepa")]).toEqual(["Première", "Licence 2", "Master 1", "Prépa"])
  })
})
