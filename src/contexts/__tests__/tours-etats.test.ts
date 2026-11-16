/**
 * Relecture du 16/11, constat 7 : une conversation supprimée pendant son tour gardait son point « Nouvelle réponse » (sur le menu du
 * téléphone, qui lit tous les tours) jusqu'au rechargement. Levier : NEXT_PUBLIC_CLAIRIERE_SABOTAGE_REPRISE=etats_orphelins.
 */
import { afterEach, describe, expect, it } from "vitest"

import { etatsVisibles, TOUR_VIDE } from "../tours-context"

const etats = { gardee: { ...TOUR_VIDE, nouvelle: true }, supprimee: { ...TOUR_VIDE, nouvelle: true } }

describe("états des tours visibles", () => {
  afterEach(() => {
    delete process.env.NEXT_PUBLIC_CLAIRIERE_SABOTAGE_REPRISE
  })
  it("une conversation supprimée emporte l'état de son tour", () => {
    expect(Object.keys(etatsVisibles(etats, [{ id: "gardee" }], true))).toEqual(["gardee"])
  })
  it("avant hydratation, rien n'est retiré (les conversations ne sont pas encore lues)", () => {
    expect(Object.keys(etatsVisibles(etats, [], false))).toEqual(["gardee", "supprimee"])
  })
  it("levier etats_orphelins : le point fantôme revient", () => {
    process.env.NEXT_PUBLIC_CLAIRIERE_SABOTAGE_REPRISE = "etats_orphelins"
    expect(Object.keys(etatsVisibles(etats, [{ id: "gardee" }], true))).toContain("supprimee")
  })
})
