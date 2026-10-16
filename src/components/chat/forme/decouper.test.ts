/**
 * Découpage autour des tableaux et format des valeurs (OrientIA docs/forme/CONTRAT-forme-lotB.md, section 2). Repris de
 * forme.test.tsx, retiré avec l'ancienne conversation (lot 1b de la refonte Clairière) : decouper.ts reste lu par le
 * panneau de fiche.
 */
import { describe, expect, it } from "vitest"

import { decouper, formaterValeur } from "./decouper"

// ── découpage ──────────────────────────────────────────────────────────────────────────────
describe("decouper : même règle que designation.tableaux() du back", () => {
  it("rangs des tableaux, code ignoré, faux tableau laissé dans le texte", () => {
    const t = "Intro\n\n| A | B |\n|---|---|\n| x | 1 |\n\n```\n| C |\n|---|\n```\n\n| F | T |\n| :-- | --: |\n| y | 2 |\n\n| Faux |\n| pas un séparateur |"
    const s = decouper(t)
    expect(s.filter((x) => x.type === "tableau").map((x) => (x.type === "tableau" ? x.rang : -1))).toEqual([0, 1])
    expect(s.map((x) => x.texte).join("\n")).toBe(t)            // le texte n'est jamais réécrit
  })

  it("valeurs au format français", () => {
    expect(formaterValeur(49, "pct")).toBe("49 %")
    expect(formaterValeur(1187, "effectif")).toBe("1 187")
    expect(formaterValeur(3700, "eur")).toBe("3 700 €")
  })
})
