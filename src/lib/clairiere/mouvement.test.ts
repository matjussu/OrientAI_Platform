import { readFileSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, it } from "vitest"

import { CASCADE, COURBES, DUREES } from "./mouvement"

// Jetons de :root du prototype (charte du mouvement), lus dans le fichier, jamais retapés ici.
const prototype = readFileSync(join(__dirname, "../../../docs/refonte-clairiere/prototype/prototype-clairiere.html"), "utf8")
const racine = prototype.match(/:root\{[\s\S]*?\}/)?.[0] ?? ""
const jeton = (nom: string) => racine.match(new RegExp(`--${nom}:([^;]+);`))?.[1].trim()

// Levier de falsification : CLAIRIERE_SABOTAGE=mouvement décale une durée, le test doit rougir.
const sabote = process.env.CLAIRIERE_SABOTAGE === "mouvement"

describe("charte du mouvement", () => {
  it("lit bien les jetons du prototype (garde contre une lecture vide)", () => {
    expect(racine.length).toBeGreaterThan(100)
    expect(jeton("d-ample")).toBeDefined()
  })

  it("reprend les durées du prototype", () => {
    for (const [nom, ms] of Object.entries(DUREES)) {
      expect(jeton(`d-${nom}`), nom).toBe(`calc(${sabote && nom === "ample" ? ms + 1 : ms}ms * var(--lent))`)
    }
    expect(jeton("cascade")).toBe(`calc(${CASCADE}ms * var(--lent))`)
  })

  it("reprend les courbes du prototype", () => {
    for (const [nom, courbe] of Object.entries(COURBES)) expect(jeton(`c-${nom}`), nom).toBe(courbe)
  })
})
