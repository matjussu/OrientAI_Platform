/**
 * Tests des helpers `completions.ts`.
 *
 * Le DOM est jsdom (cf vitest.config.ts), donc `window.localStorage` existe.
 * On reset le storage avant chaque test pour l'isolation.
 */

import { afterEach, beforeEach, describe, expect, it } from "vitest"

import {
  computeHiddenIds,
  formatCompletedAt,
  loadCompletions,
  saveCompletions,
} from "./completions"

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

describe("computeHiddenIds", () => {
  const events = [
    { id: "dse", supersedes: ["dse-tardif"] },
    { id: "dse-tardif" },
    { id: "cvec" },
    { id: "parcoursup-voeux" },
  ]

  it("returns empty set when nothing is completed", () => {
    expect(computeHiddenIds(events, () => false)).toEqual(new Set())
  })

  it("hides explicitly completed events", () => {
    const isCompleted = (id: string) => id === "cvec"
    const hidden = computeHiddenIds(events, isCompleted)
    expect(hidden).toEqual(new Set(["cvec"]))
  })

  it("hides events superseded by a completed one", () => {
    const isCompleted = (id: string) => id === "dse"
    const hidden = computeHiddenIds(events, isCompleted)
    // DSE complété → DSE et dse-tardif sont cachés
    expect(hidden).toEqual(new Set(["dse", "dse-tardif"]))
  })

  it("does not hide superseded ids when the parent is not completed", () => {
    const isCompleted = () => false
    expect(computeHiddenIds(events, isCompleted)).toEqual(new Set())
  })

  it("combines explicit completions and supersedes correctly", () => {
    const completedSet = new Set(["dse", "cvec"])
    const isCompleted = (id: string) => completedSet.has(id)
    const hidden = computeHiddenIds(events, isCompleted)
    expect(hidden).toEqual(new Set(["dse", "dse-tardif", "cvec"]))
  })

  it("ignores supersedes on uncompleted events", () => {
    // dse-tardif n'a pas de supersedes ; même s'il en avait, il n'est pas
    // completé donc on ne suit pas la chaîne.
    const eventsChain = [
      { id: "a", supersedes: ["b"] },
      { id: "b", supersedes: ["c"] },
      { id: "c" },
    ]
    const isCompleted = (id: string) => id === "b"
    expect(computeHiddenIds(eventsChain, isCompleted)).toEqual(new Set(["b", "c"]))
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
