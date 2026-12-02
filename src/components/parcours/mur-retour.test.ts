import { describe, expect, it } from "vitest"

import { phraseRetour } from "./Mur"

describe("Carte du mur : le retour des questions, avec les nombres du serveur (ordre 2026-12-02-0910, point 4)", () => {
  it("texte de Matteo avec le réglage à 5 et le retour du samedi 6 h", () => {
    expect(phraseRetour(5, "2026-12-05T05:00:00.000Z")).toBe("Vos 5 questions gratuites reviennent samedi.")
  })

  it("le nombre et le jour suivent le serveur : rien n'est figé", () => {
    expect(phraseRetour(7, "2026-12-05T05:00:00.000Z")).toBe("Vos 7 questions gratuites reviennent samedi.")
    // Jour lu à Paris : vendredi 23 h 30 UTC est déjà samedi à Paris (heure d'hiver).
    expect(phraseRetour(5, "2026-12-04T23:30:00.000Z")).toBe("Vos 5 questions gratuites reviennent samedi.")
    expect(phraseRetour(5, "2026-12-06T10:00:00.000Z")).toBe("Vos 5 questions gratuites reviennent dimanche.")
  })

  it("un `moi` gardé d'avant le champ : la phrase se passe du nombre plutôt que de le figer", () => {
    expect(phraseRetour(undefined, "2026-12-05T05:00:00.000Z")).toBe("Vos questions gratuites reviennent samedi.")
    expect(phraseRetour(5, null)).toBe("Vos 5 questions gratuites reviennent bientôt.")
  })
})
