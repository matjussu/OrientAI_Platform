/**
 * Client du relais des fiches (lot du panneau) : lots de 50 au plus, et `null` sur tout échec, jamais une fiche
 * inventée. Données : la réponse réelle de la route sur la vraie base (`__fixtures__/fiches_reelles.json`).
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, it, vi } from "vitest"

import { chargerFiches, MAX_IDS } from "./fiches"

const REELLE = readFileSync(join(__dirname, "__fixtures__/fiches_reelles.json"), "utf-8")

function repondre(corps: string, status = 200) {
  return vi.fn(async () => new Response(corps, { status, headers: { "content-type": "application/json" } }))
}

describe("chargerFiches", () => {
  it("lit la réponse réelle : 30 fiches, 1 inconnu", async () => {
    const r = await chargerFiches(["psup:5482", "psup:999999"], { fetcher: repondre(REELLE) as unknown as typeof fetch })
    expect(r?.fiches.size).toBe(30)
    expect([...(r?.inconnus ?? [])]).toEqual(["psup:999999"])
    expect(r?.fiches.get("psup:5482")?.rubriques.taux_acces?.valeur).toBe(30)
  })

  it(`découpe en lots de ${MAX_IDS} et dédoublonne`, async () => {
    const f = repondre(JSON.stringify({ fiches: [], inconnus: [] }))
    const ids = Array.from({ length: MAX_IDS + 7 }, (_, k) => `psup:${k}`)
    await chargerFiches([...ids, ...ids], { fetcher: f as unknown as typeof fetch })
    expect(f).toHaveBeenCalledTimes(2)
    const urls = (f.mock.calls as unknown as [string][]).map(([u]) => decodeURIComponent(u.split("ids=")[1]).split(","))
    expect(urls.map((u) => u.length)).toEqual([MAX_IDS, 7])
  })

  it.each([
    ["statut 503", repondre("{}", 503)],
    ["réponse illisible", repondre("pas du json")],
    ["forme inattendue", repondre(JSON.stringify({ fiches: [{ id: "x" }], inconnus: [] }))],
    ["réseau coupé", vi.fn(async () => { throw new TypeError("Failed to fetch") })],
  ])("%s : null, aucune fiche inventée", async (_cas, f) => {
    expect(await chargerFiches(["psup:5482"], { fetcher: f as unknown as typeof fetch })).toBeNull()
  })
})
