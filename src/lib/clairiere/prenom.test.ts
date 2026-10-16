import { describe, expect, it } from "vitest"

import { prenomAffiche } from "./prenom"

describe("prenomAffiche", () => {
  it("met l'initiale en majuscule (retour de Matteo du 16/10 : « Bonjour matteo. »)", () => {
    expect(prenomAffiche("matteo")).toBe("Matteo")
  })

  it("chaque partie d'un prénom composé, avec trait d'union, espace ou apostrophe", () => {
    expect(prenomAffiche("jean-pierre")).toBe("Jean-Pierre")
    expect(prenomAffiche("marie claire")).toBe("Marie Claire")
    expect(prenomAffiche("o'neil")).toBe("O'Neil")
  })

  it("lettres accentuées", () => {
    expect(prenomAffiche("éloïse")).toBe("Éloïse")
  })

  it("garde le reste tel que l'élève l'a tapé", () => {
    expect(prenomAffiche("Matteo")).toBe("Matteo")
    expect(prenomAffiche("MATTEO")).toBe("MATTEO")
    expect(prenomAffiche("mcDonald")).toBe("McDonald")
  })
})
