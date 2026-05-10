/**
 * Tests des helpers `completions.ts`.
 *
 * Le DOM est jsdom (cf vitest.config.ts), donc `window.localStorage` existe.
 * On reset le storage avant chaque test pour l'isolation.
 */

import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { formatCompletedAt, loadCompletions, saveCompletions } from "./completions"

describe("loadCompletions / saveCompletions", () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  afterEach(() => {
    window.localStorage.clear()
  })

  it("returns empty map when storage is empty", () => {
    expect(loadCompletions()).toEqual({})
  })

  it("round-trip save then load", () => {
    const data = {
      "dse": { completedAt: "2026-05-10T12:00:00Z" },
      "cvec": { completedAt: "2026-05-11T08:30:00Z" },
    }
    saveCompletions(data)
    expect(loadCompletions()).toEqual(data)
  })

  it("returns empty when stored payload has wrong schema version", () => {
    window.localStorage.setItem(
      "orientai_calendar_completions_v1",
      JSON.stringify({ version: 99, completions: { dse: { completedAt: "x" } } }),
    )
    expect(loadCompletions()).toEqual({})
  })

  it("returns empty when stored payload is corrupt JSON", () => {
    window.localStorage.setItem("orientai_calendar_completions_v1", "{not json")
    expect(loadCompletions()).toEqual({})
  })

  it("returns empty when entries fail validation", () => {
    window.localStorage.setItem(
      "orientai_calendar_completions_v1",
      JSON.stringify({ version: 1, completions: { dse: { wrong: "shape" } } }),
    )
    expect(loadCompletions()).toEqual({})
  })

  it("save with empty map clears stored content cleanly", () => {
    saveCompletions({ dse: { completedAt: "2026-05-10T12:00:00Z" } })
    saveCompletions({})
    expect(loadCompletions()).toEqual({})
  })
})

describe("formatCompletedAt", () => {
  it("formats French short date without year", () => {
    expect(formatCompletedAt("2026-05-10T12:00:00Z")).toBe("10 mai")
    expect(formatCompletedAt("2026-01-01T00:00:00Z")).toBe("1 janvier")
  })

  it("returns empty for invalid input", () => {
    expect(formatCompletedAt("not a date")).toBe("")
  })
})
