/**
 * Pied de réponse sur les 72 tours réels v2f du 01/10 (trames rejouées par la vraie route : OrientIA
 * docs/forme/mesures/trames_rejeu.py --tag 2026-10-01_v2f, le 02/10, dans une copie jetable du dépôt).
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"

import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { FormationsSchema, VerificationSchema } from "@/lib/api/forme-schemas"
import { SourceSchema } from "@/lib/api/schemas"

import { aDesBlocs, piedSources, TextesOfficiels } from "./TextesOfficiels"

const TOURS = readFileSync(join(__dirname, "../../../lib/api/__fixtures__/trames_v2f_72.jsonl"), "utf8")
  .split("\n")
  .filter(Boolean)
  .map((l) => JSON.parse(l) as { id: string; turn: number; trames: { type: string; [k: string]: unknown }[] })

const lire = (t: (typeof TOURS)[number]) => {
  const de = (type: string) => t.trames.find((e) => e.type === type)
  const f = de("formations")
  const s = de("sources")
  const v = (de("done") as { verification?: unknown } | undefined)?.verification
  return {
    formations: f ? FormationsSchema.parse(f) : undefined,
    sources: s ? (s.sources as unknown[]).map((x) => SourceSchema.parse(x)) : undefined,
    verification: v ? VerificationSchema.parse(v) : undefined,
  }
}
const LUS = TOURS.map((t) => ({ t, ...lire(t) }))

describe("pied de réponse, sur les 72 tours réels", () => {
  it("le jeu est celui mesuré au plan : 72 tours, 55 avec bloc", () => {
    expect(LUS).toHaveLength(72)
    expect(LUS.filter((x) => aDesBlocs(x.formations))).toHaveLength(55)
  })

  it("chaque page de procédure citée apparaît dans le pied, avec ou sans bloc (22 tours : 16 avec bloc, 6 sans)", () => {
    let avecProcedure = 0
    for (const x of LUS) {
      const urls = new Set((x.sources ?? []).filter((s) => s.source === "procedure").map((s) => (s as { provenance?: string }).provenance))
      const pied = piedSources(x.sources, aDesBlocs(x.formations))
      if (urls.size) avecProcedure++
      expect(new Set(pied?.procedures.map((p) => p.url) ?? [])).toEqual(urls)
    }
    expect(avecProcedure).toBe(22)
  })

  it("les fiches ne figurent que dans les réponses sans bloc (1 tour sans bloc n'a que des fiches)", () => {
    const seulementFiches = LUS.filter((x) => !aDesBlocs(x.formations) && (x.sources ?? []).length && !(x.sources ?? []).some((s) => s.source === "procedure"))
    expect(seulementFiches).toHaveLength(1)
    expect(piedSources(seulementFiches[0].sources, false)?.fiches.length).toBeGreaterThan(0)
    for (const x of LUS) {
      const pied = piedSources(x.sources, aDesBlocs(x.formations))
      if (aDesBlocs(x.formations)) expect(pied?.fiches ?? []).toEqual([])
    }
  })

  it("aucune source, aucune ligne (11 tours, dont 1 avec bloc)", () => {
    const sansSource = LUS.filter((x) => !(x.sources ?? []).length)
    expect(sansSource).toHaveLength(11)
    for (const x of sansSource) expect(piedSources(x.sources, aDesBlocs(x.formations))).toBeNull()
  })

  it("R6 : 2 tours ouvrent « Vérifié » d'office", () => {
    expect(LUS.filter((x) => x.verification?.ouvrir)).toHaveLength(2)
  })

  it("rendu : liens des textes officiels, en nouvel onglet", () => {
    const x = LUS.find((y) => y.t.id === "F-NINF-15" && y.t.turn === 0)!
    render(<TextesOfficiels pied={piedSources(x.sources, aDesBlocs(x.formations))!} />)
    expect(screen.getByText("Textes officiels :")).toBeTruthy()
    const liens = screen.getAllByRole("link")
    expect(liens.length).toBeGreaterThan(0)
    for (const a of liens) expect(a.getAttribute("target")).toBe("_blank")
  })
})
