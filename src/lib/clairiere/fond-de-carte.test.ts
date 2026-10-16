import { readFileSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, it } from "vitest"

import { MAPLIBRE_DOSSIER, MAPLIBRE_FICHIERS, MAPLIBRE_VERSION, echelle, styleFondDeCarte } from "./fond-de-carte"

const racine = process.cwd()
// Levier de falsification : CLAIRIERE_SABOTAGE=maplibre compare la copie servie à un autre fichier du paquet.
const sabote = process.env.CLAIRIERE_SABOTAGE === "maplibre"

describe("fond de carte (F3)", () => {
  it("MapLibre servi par public/ est la copie à l'octet de node_modules, à la version installée", () => {
    const paquet = JSON.parse(readFileSync(join(racine, "node_modules/maplibre-gl/package.json"), "utf8"))
    expect(paquet.version).toBe(MAPLIBRE_VERSION)
    expect(MAPLIBRE_FICHIERS.length).toBe(5)
    for (const nom of MAPLIBRE_FICHIERS) {
      const source = nom === "LICENSE.txt" ? "LICENSE.txt" : `dist/${sabote && nom === "maplibre-gl.mjs" ? "maplibre-gl-dev.mjs" : nom}`
      const servi = readFileSync(join(racine, "public", MAPLIBRE_DOSSIER, nom))
      expect(servi.length, nom).toBeGreaterThan(0)
      expect(servi.equals(readFileSync(join(racine, "node_modules/maplibre-gl", source))), nom).toBe(true)
    }
  })

  it("style sans couche de texte ni d'icône : aucune police ni image à servir", () => {
    const s = styleFondDeCarte("https://exemple.test/f.pmtiles")
    expect(s.glyphs).toBeUndefined()
    expect(s.sprite).toBeUndefined()
    expect(s.layers.length).toBeGreaterThan(0)
    expect(s.layers.filter((l) => l.type === "symbol")).toEqual([])
    expect((s.sources.fond as { url: string }).url).toBe("pmtiles://https://exemple.test/f.pmtiles")
  })

  it("la couche water n'est remplie que sur ses surfaces : ses rivières sont des lignes", () => {
    const eau = styleFondDeCarte("https://exemple.test/f.pmtiles").layers.filter((l) => "source-layer" in l && l["source-layer"] === "water")
    expect(eau.map((l) => [l.type, JSON.stringify((l as { filter?: unknown }).filter)])).toEqual([
      ["fill", '["==",["geometry-type"],"Polygon"]'],
      ["line", '["==",["geometry-type"],"LineString"]'],
    ])
  })

  it("échelle : trait de 120 px au plus, distance de la liste", () => {
    // Zooms atteints par les trois niveaux : France cadrée vers 4,3 (scène de 400 px), au plus +5,1 (rapport 34).
    for (let z = 3; z <= 12; z += 0.5) {
      const e = echelle(43.6, z)
      expect(e.px).toBeLessThanOrEqual(120)
      expect([1, 2, 5, 10, 20, 50, 100, 200]).toContain(e.km)
    }
    // Toulouse au zoom 10 : 55,3 m par pixel, donc 10 km = 181 px (trop long), 5 km = 90 px.
    expect(echelle(43.6, 10)).toEqual({ km: 5, px: 90 })
  })
})
