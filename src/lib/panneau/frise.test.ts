import { readFileSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, it } from "vitest"

import { FichesReponseSchema } from "@/lib/api/fiches-schemas"
import { instantaneDeLaFiche, type Item } from "@/lib/storage/possibilites"

import { couloir, domainesPresents, entrees, repliOrdi, repliTelephone } from "./frise"

const reelles = FichesReponseSchema.parse(
  JSON.parse(readFileSync(join(__dirname, "../api/__fixtures__/fiches_reelles.json"), "utf8")),
).fiches
const item = (k: number): Item => ({
  id: reelles[k].id, ajoute_le: "2026-10-02", maj_le: "2026-10-02", instantane: instantaneDeLaFiche(reelles[k]),
})
const TOUTES = reelles.map((_, k) => item(k))

describe("frise sur les 30 fiches réelles", () => {
  const liste = entrees(TOUTES)

  it("trois domaines, dans l'ordre", () => {
    expect(domainesPresents(liste)).toEqual(["info", "sante", "sci"])
  })

  it("chaque formation est dans exactement un couloir, placée ou sans durée", () => {
    const cs = domainesPresents(liste).map((d) => couloir(liste, d))
    const ids = cs.flatMap((c) => [...c.barres.map((b) => b.entree.item.id), ...c.sansDuree.map((e) => e.item.id)])
    expect(ids.sort()).toEqual(TOUTES.map((i) => i.id).sort())
    expect(cs.flatMap((c) => c.sansDuree).map((e) => e.item.instantane.type)).toEqual(["cupge"])
  })

  it("aucune rangée ne porte deux barres qui se chevauchent", () => {
    for (const d of domainesPresents(liste)) {
      const c = couloir(liste, d)
      for (let r = 0; r < c.nbRangs; r++) {
        const rang = c.barres.filter((b) => b.rang === r).map((b) => b.entree.placement!.annees)
        for (let i = 0; i < rang.length; i++)
          for (let j = i + 1; j < rang.length; j++) expect(rang[i][1] < rang[j][0] || rang[j][1] < rang[i][0]).toBe(true)
      }
    }
  })

  it("repli : Informatique (plus de 6) se replie à 4 rangées sur ordinateur, à 5 lignes sur téléphone", () => {
    const info = couloir(liste, "info")
    expect(info.total).toBeGreaterThan(6)
    const o = repliOrdi(info, false)
    expect(o.replie).toBe(info.nbRangs > 4)
    expect(o.visibles.every((b) => b.rang < 4)).toBe(o.replie)
    expect(o.visibles.length + o.caches).toBe(info.barres.length)
    expect(repliOrdi(info, true).caches).toBe(0)
    const t = repliTelephone(info, false)
    expect(t.visibles).toHaveLength(5)
    expect(t.caches).toBe(info.total - 5)
    expect(repliTelephone(info, true).caches).toBe(0)
  })
})

describe("cas limites", () => {
  it("message d'avant la v1.2 (ni type ni domaine) : couloir « domaine non précisé », sans durée", () => {
    const vieux: Item = { id: "psup:1", ajoute_le: "x", maj_le: "x", instantane: { nom: "BTS", espace: "psup" } }
    const liste = entrees([vieux])
    expect(domainesPresents(liste)).toEqual([null])
    expect(couloir(liste, null).sansDuree).toHaveLength(1)
  })

  it("6 formations : rien ne se replie", () => {
    const six = entrees(TOUTES.slice(0, 6))
    for (const d of domainesPresents(six)) {
      expect(repliOrdi(couloir(six, d), false).replie).toBe(false)
      expect(repliTelephone(couloir(six, d), false).replie).toBe(false)
    }
  })
})
