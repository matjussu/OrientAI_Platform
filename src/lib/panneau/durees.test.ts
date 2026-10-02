import { readFileSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, it } from "vitest"

import { FichesReponseSchema } from "@/lib/api/fiches-schemas"

import { placer, TABLE_DUREES, texteDuree, type TableDurees } from "./durees"
import { poursuites } from "./poursuites"

const reelles = FichesReponseSchema.parse(
  JSON.parse(readFileSync(join(__dirname, "../api/__fixtures__/fiches_reelles.json"), "utf8")),
).fiches

describe("G-P10 : aucune barre sans durée sourcée", () => {
  it("chaque ligne de la table porte une source texte ou une déduction déclarée, sauf la CUPGE (11155)", () => {
    const lignes = [...Object.entries(TABLE_DUREES.parType), ...Object.entries(TABLE_DUREES.parLibelleSante)]
    expect(lignes.length).toBe(18)
    const sansSource = lignes.filter(([, l]) => !l.source).map(([k]) => k)
    expect(sansSource).toEqual(["cupge"])
    for (const [, l] of lignes) {
      if (!l.source) continue
      expect(["texte", "deduction"]).toContain(l.source.genre)
      expect(l.source.reference.length).toBeGreaterThan(0)
      if (l.source.genre === "deduction") expect(l.source.mention).toBe("déduit de 180 crédits")
    }
  })

  it("levier : une ligne privée de sa source envoie ses formations en « durée non précisée »", () => {
    const saboteur: TableDurees = {
      ...TABLE_DUREES,
      parType: { ...TABLE_DUREES.parType, licence: { annees: [1, 3], source: null } },
    }
    expect(placer({ type: "licence" })).not.toBeNull()
    expect(placer({ type: "licence" }, saboteur)).toBeNull()
  })

  it("sur les 30 fiches réelles : 29 placées, la CUPGE non précisée, chaque placement sourcé", () => {
    expect(reelles.length).toBe(30)
    const places = reelles.map((f) => ({ f, p: placer(f) }))
    expect(places.filter((x) => !x.p).map((x) => x.f.type)).toEqual(["cupge"])
    for (const { p } of places) if (p) expect(p.source).toBeTruthy()
  })

  it("règles par libellé : école d'ingénieurs et paramédical", () => {
    const bachelor = "Bachelor d'une école d'ingénieurs, recrutement post-bac (bac + 3)"
    const cycle = "Formation d'ingénieur en école d'ingénieurs, recrutement post-bac (bac + 5)"
    expect(placer({ type: "ecole_ingenieur", type_libelle: bachelor })?.annees).toEqual([1, 3])
    expect(placer({ type: "ecole_ingenieur", type_libelle: cycle })?.annees).toEqual([1, 5])
    expect(placer({ type: "ecole_ingenieur", type_libelle: "École d'ingénieurs" })).toBeNull()
    expect(placer({ type: "diplome_sante", type_libelle: "Certificat de capacité d'Orthophoniste" })?.annees).toEqual([1, 5])
    expect(placer({ type: "diplome_sante", type_libelle: "D.E Pédicure-Podologue" })?.source.genre).toBe("deduction")
    expect(placer({ type: "diplome_sante", type_libelle: "libellé inconnu" })).toBeNull()
  })

  it("sans type (message d'avant la v1.2), titre pro et autre : non précisée", () => {
    expect(placer({})).toBeNull()
    expect(placer({ type: "titre_pro" })).toBeNull()
    expect(placer({ type: "autre" })).toBeNull()
  })

  it("texte de durée", () => {
    expect(texteDuree(placer({ type: "pass" })!)).toBe("1 an")
    expect(texteDuree(placer({ type: "bts" })!)).toBe("2 ans")
    expect(texteDuree(placer({ type: "master" })!)).toBe("bac+4 à bac+5")
  })
})

describe("poursuites (règle VERS_MASTER)", () => {
  const f = (id: string, type: string, domaine: string, type_libelle?: string) => ({ id, type, domaine, type_libelle })

  it("licence vers les masters du même domaine affiché, et retour", () => {
    const L = [f("l", "licence", "informatique"), f("m1", "master", "cyber"), f("m2", "master", "sante"), f("b", "bts", "informatique")]
    expect(poursuites(L[0], L)).toEqual({ sens: "vers", liees: [L[1]] })
    expect(poursuites(L[1], L)).toEqual({ sens: "depuis", liees: [L[0]] })
    expect(poursuites(L[3], L)).toBeNull()
  })

  it("le cycle d'ingénieur ne mène pas au master, le bachelor oui", () => {
    const L = [
      f("c", "ecole_ingenieur", "informatique", "Formation d'ingénieur en école d'ingénieurs, recrutement post-bac (bac + 5)"),
      f("b", "ecole_ingenieur", "informatique", "Bachelor d'une école d'ingénieurs, recrutement post-bac (bac + 3)"),
      f("m", "master", "informatique"),
    ]
    expect(poursuites(L[0], L)).toBeNull()
    expect(poursuites(L[2], L)?.liees.map((x) => x.id)).toEqual(["b"])
  })

  it("8 liens au plus", () => {
    const L = [f("l", "licence", "informatique"), ...Array.from({ length: 12 }, (_, k) => f(`m${k}`, "master", "informatique"))]
    expect(poursuites(L[0], L)?.liees).toHaveLength(8)
  })
})
