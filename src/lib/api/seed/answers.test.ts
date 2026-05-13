import { describe, expect, it } from "vitest"

import {
  DEMO_SEED_QUESTIONS,
  FALLBACK_ANSWER,
  findSeedForQuestion,
} from "./answers"

describe("findSeedForQuestion", () => {
  it("matches the bac L seed (key narrative INRIA differentiator)", () => {
    const seed = findSeedForQuestion(
      "Je suis en terminale L et tout le monde me dit que ça ne mène à rien",
    )
    expect(seed.answer.toLowerCase()).toContain("bac l")
    expect(seed.answer.toLowerCase()).toContain("2021")
    expect(seed.faithfulness_verdict).toBe("FIDELE")
  })

  it("matches PASS / L.AS seed regardless of accent and case", () => {
    const a = findSeedForQuestion("kine via PASS")
    const b = findSeedForQuestion("L.AS pour KINÉ")
    expect(a.answer).toBe(b.answer)
    expect(a.sources.length).toBeGreaterThanOrEqual(3)
  })

  it("matches reconversion seed on numeric age tokens", () => {
    const seed = findSeedForQuestion("Reconversion à 22 ans, c'est tard ?")
    expect(seed.answer.toLowerCase()).toContain("reprendre des études")
  })

  it("matches BUT informatique seed", () => {
    const seed = findSeedForQuestion("Mon BUT informatique mène où ?")
    expect(seed.answer).toContain("BUT Informatique")
  })

  it("falls back to default seed when no pattern matches", () => {
    const seed = findSeedForQuestion("Une question complètement hors scope orientation")
    expect(seed.answer).toBe(FALLBACK_ANSWER.answer)
  })

  it("exposes 4 demo seed questions (legacy /demo route, kept for preview)", () => {
    expect(DEMO_SEED_QUESTIONS).toHaveLength(4)
  })
})
