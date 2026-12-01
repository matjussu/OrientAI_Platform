/**
 * Cartes de formation (2.3, 3.4, 4.1) sur les trames réelles du moteur (src/lib/api/__fixtures__/trames_v2f_72.jsonl) :
 * chiffres affichés, note, sources des pastilles d'un secours, carte compacte.
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, it } from "vitest"

import type { Formations } from "@/lib/api/forme-schemas"

import { compacte, faits, noteChiffres, sourcesDesCartes } from "./cartes"

const trames: Formations[] = readFileSync(join(__dirname, "../api/__fixtures__/trames_v2f_72.jsonl"), "utf8")
  .split("\n")
  .filter(Boolean)
  .flatMap((l) => (JSON.parse(l).trames as { type: string }[]).filter((t) => t.type === "formations") as unknown as Formations[])
const toutes = trames.flatMap((t) => t.blocs.flatMap((b) => b.formations))

describe("chiffres d'une carte", () => {
  it("places, candidats, proposition, dans cet ordre, chacun s'il est dans la trame", () => {
    for (const f of toutes) {
      const attendus = ["places", "candidats_ont_postule", "taux_acces"].filter((c) => f.chiffres.some((x) => x.champ === c))
      expect(faits(f).map((x) => x.champ)).toEqual(attendus)
    }
    // Les trois formes rencontrées existent bien dans les trames réelles (sinon le test ne prouverait rien).
    const formes = new Set(toutes.map((f) => faits(f).map((x) => x.champ).join("+")))
    expect(formes).toContain("places+candidats_ont_postule+taux_acces")
    expect(formes).toContain("places+taux_acces")
  })
  it("milliers en groupes de trois, pourcentage avec espace insécable", () => {
    const f = { ...toutes[0], chiffres: [
      { champ: "candidats_ont_postule", libelle: "", session: "2025", valeur: 9891, unite: "", source: { id: "s", libelle: "S", url: null } },
      { champ: "taux_acces", libelle: "", session: "2025", valeur: 15, unite: "pct", source: { id: "s", libelle: "S", url: null } },
    ] }
    expect(faits(f).map((x) => x.valeur)).toEqual(["9 891", "15 %"])
  })
})

describe("note sous les cartes", () => {
  const bloc = (chiffres: string[]): Formations => ({
    blocs: [{ plateforme: "parcoursup", forme: "liste", formations: [{ ...toutes[0], chiffres: chiffres.map((champ) => ({ champ, libelle: "", session: "2025", valeur: 1, unite: "", source: { id: "parcoursup_2025", libelle: "Parcoursup 2025 (MESR)", url: null } })) }] }],
    tableaux_remplaces: [],
  }) as unknown as Formations
  it("suit les chiffres affichés (2.3, 4.1 ; 3.4)", () => {
    expect(noteChiffres(bloc(["places", "taux_acces"]))).toBe("Places et taux d'accès : Parcoursup 2025.")
    expect(noteChiffres(bloc(["places", "candidats_ont_postule", "taux_acces"]))).toBe("Places, candidats et taux d'accès : Parcoursup 2025.")
    expect(noteChiffres(bloc(["taux_acces"]))).toBe("Taux d'accès : Parcoursup 2025.")
    expect(noteChiffres(bloc([]))).toBeNull()
  })
})

describe("sources des pastilles d'un secours", () => {
  it("une par source distincte des chiffres affichés, libellé sans parenthèse, lien de la trame", () => {
    const s = trames.flatMap((t) => sourcesDesCartes(t))
    expect(s.length).toBeGreaterThan(0)
    for (const x of s) expect(x.nom).not.toMatch(/\(/)
    const t = trames.find((t) => sourcesDesCartes(t).some((x) => x.nom === "Parcoursup 2025"))!
    expect(t).toBeDefined()
    const noms = sourcesDesCartes(t).map((x) => x.nom)
    expect(new Set(noms).size).toBe(noms.length)
  })
  it("aucune source dans la trame : aucune pastille", () => {
    const f = { ...toutes[0], chiffres: [] }
    expect(sourcesDesCartes({ blocs: [{ plateforme: "parcoursup", forme: "fiche", formations: [f] }], tableaux_remplaces: [] } as unknown as Formations)).toEqual([])
  })
})

describe("carte compacte", () => {
  it("2 cartes ou moins (3.4 : 2, 4.1 : 1) ; 3 ou plus, carte large (2.3 : 4)", () => {
    expect([1, 2, 3, 4].map(compacte)).toEqual([true, true, false, false])
  })
})
