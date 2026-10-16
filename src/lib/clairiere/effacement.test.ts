/**
 * Effacement (Réglages, lot 3). Levier de falsification :
 *   CLAIRIERE_SABOTAGE=effacement   effacerTout reçoit une liste privée de sa dernière clé
 */
import { afterEach, describe, expect, it, vi } from "vitest"

import { CLES_STOCKAGE } from "./stockage"

const SABOTAGE = process.env.CLAIRIERE_SABOTAGE

afterEach(() => {
  window.localStorage.clear()
  vi.resetModules()
  vi.doUnmock("./stockage")
})

async function charger() {
  if (SABOTAGE === "effacement") vi.doMock("./stockage", () => ({ CLES_STOCKAGE: CLES_STOCKAGE.slice(0, -1) }))
  return import("./effacement")
}

describe("effacerTout", () => {
  it("retire chaque clé du site et rien d'autre", async () => {
    const { effacerTout } = await charger()
    expect(CLES_STOCKAGE.length).toBeGreaterThan(5) // une liste vide ne prouverait rien
    for (const c of CLES_STOCKAGE) window.localStorage.setItem(c, "x")
    window.localStorage.setItem("autre_site", "garde")
    expect(effacerTout()).toEqual([])
    expect(CLES_STOCKAGE.filter((c) => window.localStorage.getItem(c) !== null)).toEqual([])
    expect(window.localStorage.getItem("autre_site")).toBe("garde")
  })

  it("rend les clés qu'un stockage bloqué n'a pas laissé retirer", async () => {
    const { effacerTout } = await charger()
    const bloque = { removeItem: () => { throw new Error("bloqué") } } as unknown as Storage
    expect(effacerTout(bloque)).toEqual([...CLES_STOCKAGE])
  })
})

describe("phraseEffacement", () => {
  it("la phrase de l'écran 9.2", async () => {
    const { phraseEffacement } = await charger()
    expect(phraseEffacement(9, 4)).toBe("Vos 9 questions, vos 4 possibilités sauvegardées, votre prénom et vos réglages seront effacés. Vous ne pourrez pas les retrouver.")
    expect(phraseEffacement(1, 0)).toBe("Votre question, votre prénom et vos réglages seront effacés. Vous ne pourrez pas les retrouver.")
    expect(phraseEffacement(0, 0)).toBe("Votre prénom et vos réglages seront effacés. Vous ne pourrez pas les retrouver.")
  })
})
