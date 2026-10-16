import { readFileSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, it } from "vitest"

import { SYMBOLE_ANIME } from "./symbole-anime"

describe("symbole animé", () => {
  it("est celui de l'atelier, à l'octet", () => {
    const atelier = readFileSync(join(__dirname, "../../../docs/refonte-clairiere/atelier/logos/symbole-anime.svg.txt"), "utf8").trim()
    expect(SYMBOLE_ANIME).toBe(atelier)
    // Garde contre une copie vide ou tronquée : les 81 cercles du symbole.
    expect(SYMBOLE_ANIME.match(/<circle /g)?.length).toBe(81)
  })
})
