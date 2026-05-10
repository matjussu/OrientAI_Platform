import { describe, expect, it } from "vitest"

import {
  activeCrossFlowWarnings,
  bucketize,
  daysBetween,
  filterByAudience,
  formatAbsoluteFr,
  formatRelativeFr,
  formatStatusLine,
  getDaysUntilEnd,
  getDaysUntilStart,
  getNextEvent,
  isActive,
} from "./buckets"
import type { CalendarEvent, CrossFlowWarning } from "./timeline"

const today = new Date(Date.UTC(2026, 4, 10)) // 10 mai 2026 (mois index 4 = mai)

const ev = (overrides: Partial<CalendarEvent>): CalendarEvent => ({
  id: "test",
  title: "Test event",
  portal: "parcoursup",
  audiences: ["lyceen"],
  start: "2026-05-15",
  end: "2026-05-20",
  criticality: "important",
  action: "Faire le test",
  detailUrl: "https://example.com",
  ...overrides,
})

describe("daysBetween", () => {
  it("returns 0 when same day", () => {
    expect(daysBetween(today, new Date(Date.UTC(2026, 4, 10)))).toBe(0)
  })
  it("returns positive for future date", () => {
    expect(daysBetween(today, new Date(Date.UTC(2026, 4, 15)))).toBe(5)
  })
  it("returns negative for past date", () => {
    expect(daysBetween(today, new Date(Date.UTC(2026, 4, 5)))).toBe(-5)
  })
  it("crosses month boundary correctly", () => {
    expect(daysBetween(today, new Date(Date.UTC(2026, 5, 9)))).toBe(30) // 30 jours jusqu'au 9 juin
  })
})

describe("getDaysUntilEnd / getDaysUntilStart", () => {
  it("computes end delta", () => {
    expect(getDaysUntilEnd(ev({ end: "2026-05-20" }), today)).toBe(10)
  })
  it("computes start delta", () => {
    expect(getDaysUntilStart(ev({ start: "2026-05-15" }), today)).toBe(5)
  })
  it("returns 0 when end is today", () => {
    expect(getDaysUntilEnd(ev({ end: "2026-05-10" }), today)).toBe(0)
  })
  it("returns negative for past event", () => {
    expect(getDaysUntilEnd(ev({ end: "2026-04-01" }), today)).toBe(-39)
  })
})

describe("isActive", () => {
  it("active when today is between start and end", () => {
    expect(isActive(ev({ start: "2026-05-01", end: "2026-05-31" }), today)).toBe(true)
  })
  it("active when today equals start", () => {
    expect(isActive(ev({ start: "2026-05-10", end: "2026-05-31" }), today)).toBe(true)
  })
  it("active when today equals end", () => {
    expect(isActive(ev({ start: "2026-05-01", end: "2026-05-10" }), today)).toBe(true)
  })
  it("not active when upcoming", () => {
    expect(isActive(ev({ start: "2026-06-01", end: "2026-06-15" }), today)).toBe(false)
  })
  it("not active when past", () => {
    expect(isActive(ev({ start: "2026-04-01", end: "2026-04-15" }), today)).toBe(false)
  })
})

describe("filterByAudience", () => {
  const events: CalendarEvent[] = [
    ev({ id: "lyceen-only", audiences: ["lyceen"] }),
    ev({ id: "both", audiences: ["lyceen", "etudiant"] }),
    ev({ id: "etudiant-m1", audiences: ["etudiant"], etudiantSubcase: ["m1"] }),
    ev({ id: "etudiant-renouv", audiences: ["etudiant"], etudiantSubcase: ["renouvellement"] }),
    ev({ id: "etudiant-universal", audiences: ["etudiant"] }), // pas d'etudiantSubcase = universel
  ]

  it("filters lyceen audience strictly", () => {
    const result = filterByAudience(events, "lyceen")
    expect(result.map((e) => e.id)).toEqual(["lyceen-only", "both"])
  })

  it("filters etudiant + m1 sub-case", () => {
    const result = filterByAudience(events, "etudiant", "m1")
    expect(result.map((e) => e.id)).toEqual(["both", "etudiant-m1", "etudiant-universal"])
  })

  it("filters etudiant + renouvellement sub-case", () => {
    const result = filterByAudience(events, "etudiant", "renouvellement")
    expect(result.map((e) => e.id)).toEqual(["both", "etudiant-renouv", "etudiant-universal"])
  })

  it("etudiant without sub-case returns all etudiant events", () => {
    const result = filterByAudience(events, "etudiant")
    expect(result.map((e) => e.id)).toEqual([
      "both",
      "etudiant-m1",
      "etudiant-renouv",
      "etudiant-universal",
    ])
  })
})

describe("bucketize", () => {
  it("places past events in done bucket", () => {
    const events = [ev({ id: "past", start: "2026-04-01", end: "2026-04-30" })]
    const buckets = bucketize(events, "lyceen", today)
    expect(buckets.done.map((e) => e.id)).toEqual(["past"])
    expect(buckets.thisWeek).toEqual([])
    expect(buckets.thisMonth).toEqual([])
    expect(buckets.later).toEqual([])
  })

  it("places event ending today in thisWeek (not done)", () => {
    const events = [ev({ id: "today-deadline", start: "2026-04-01", end: "2026-05-10" })]
    const buckets = bucketize(events, "lyceen", today)
    expect(buckets.thisWeek.map((e) => e.id)).toEqual(["today-deadline"])
    expect(buckets.done).toEqual([])
  })

  it("places upcoming within 7 days in thisWeek", () => {
    const events = [ev({ id: "j+5", start: "2026-05-15", end: "2026-05-20" })]
    const buckets = bucketize(events, "lyceen", today)
    expect(buckets.thisWeek.map((e) => e.id)).toEqual(["j+5"])
  })

  it("places upcoming between 8 and 31 days in thisMonth", () => {
    const events = [
      ev({ id: "j+12", start: "2026-05-22", end: "2026-05-25" }),
      ev({ id: "j+20", start: "2026-05-30", end: "2026-06-04" }),
    ]
    const buckets = bucketize(events, "lyceen", today)
    expect(buckets.thisMonth.map((e) => e.id).sort()).toEqual(["j+12", "j+20"])
  })

  it("places far future in later", () => {
    const events = [ev({ id: "j+60", start: "2026-07-09", end: "2026-07-15" })]
    const buckets = bucketize(events, "lyceen", today)
    expect(buckets.later.map((e) => e.id)).toEqual(["j+60"])
  })

  it("active long-running event uses days-until-end as reference", () => {
    // start 2026-04-01, end 2026-05-31 → end - today = 21 → thisMonth
    const events = [ev({ id: "long-active", start: "2026-04-01", end: "2026-05-31" })]
    const buckets = bucketize(events, "lyceen", today)
    expect(buckets.thisMonth.map((e) => e.id)).toEqual(["long-active"])
  })

  it("sorts each bucket by ascending end date", () => {
    const events = [
      ev({ id: "later-end", start: "2026-05-12", end: "2026-05-18" }),
      ev({ id: "earlier-end", start: "2026-05-12", end: "2026-05-13" }),
    ]
    const buckets = bucketize(events, "lyceen", today)
    expect(buckets.thisWeek.map((e) => e.id)).toEqual(["earlier-end", "later-end"])
  })

  it("respects audience + sub-case filtering", () => {
    const events = [
      ev({ id: "lyceen-only", audiences: ["lyceen"] }),
      ev({ id: "m1-only", audiences: ["etudiant"], etudiantSubcase: ["m1"] }),
    ]
    const buckets = bucketize(events, "etudiant", today, "m1")
    expect(buckets.thisWeek.map((e) => e.id)).toEqual(["m1-only"])
  })
})

describe("getNextEvent", () => {
  it("returns null for empty filtered list", () => {
    expect(getNextEvent([], "lyceen", today)).toBeNull()
  })

  it("returns null when all events are past", () => {
    const events = [ev({ id: "past", start: "2026-01-01", end: "2026-04-01" })]
    expect(getNextEvent(events, "lyceen", today)).toBeNull()
  })

  it("prioritises active blocking event over upcoming non-blocking", () => {
    const events = [
      ev({
        id: "soon-recommended",
        start: "2026-05-12",
        end: "2026-05-13",
        criticality: "recommended",
      }),
      ev({
        id: "active-blocking",
        start: "2026-04-01",
        end: "2026-05-31",
        criticality: "blocking",
      }),
    ]
    const next = getNextEvent(events, "lyceen", today)
    expect(next?.id).toBe("active-blocking")
  })

  it("falls back to nearest upcoming when no blocking active", () => {
    const events = [
      ev({ id: "j+5", start: "2026-05-15", end: "2026-05-20", criticality: "important" }),
      ev({ id: "j+20", start: "2026-05-30", end: "2026-06-05", criticality: "important" }),
    ]
    const next = getNextEvent(events, "lyceen", today)
    expect(next?.id).toBe("j+5")
  })

  it("respects audience filter", () => {
    const events = [
      ev({ id: "lyceen-only", audiences: ["lyceen"], start: "2026-05-15", end: "2026-05-20" }),
      ev({
        id: "etudiant-only",
        audiences: ["etudiant"],
        etudiantSubcase: ["m1"],
        start: "2026-05-12",
        end: "2026-05-13",
      }),
    ]
    expect(getNextEvent(events, "lyceen", today)?.id).toBe("lyceen-only")
    expect(getNextEvent(events, "etudiant", today, "m1")?.id).toBe("etudiant-only")
  })
})

describe("activeCrossFlowWarnings", () => {
  const warnings: CrossFlowWarning[] = [
    {
      id: "active-now",
      audiences: ["lyceen", "etudiant"],
      start: "2026-05-01",
      end: "2026-05-31",
      title: "Active",
      body: "x",
    },
    {
      id: "future",
      audiences: ["lyceen"],
      start: "2026-06-01",
      end: "2026-06-30",
      title: "Future",
      body: "x",
    },
    {
      id: "past",
      audiences: ["lyceen"],
      start: "2026-03-01",
      end: "2026-04-01",
      title: "Past",
      body: "x",
    },
    {
      id: "etudiant-only-active",
      audiences: ["etudiant"],
      start: "2026-05-01",
      end: "2026-05-31",
      title: "Etu",
      body: "x",
    },
  ]

  it("returns only events overlapping today for matching audience", () => {
    const result = activeCrossFlowWarnings(warnings, "lyceen", today)
    expect(result.map((w) => w.id)).toEqual(["active-now"])
  })

  it("filters etudiant audience", () => {
    const result = activeCrossFlowWarnings(warnings, "etudiant", today)
    expect(result.map((w) => w.id).sort()).toEqual(["active-now", "etudiant-only-active"])
  })
})

describe("formatRelativeFr", () => {
  it("formats today/tomorrow/yesterday", () => {
    expect(formatRelativeFr(0)).toBe("Aujourd'hui")
    expect(formatRelativeFr(1)).toBe("Demain")
    expect(formatRelativeFr(-1)).toBe("Hier")
  })
  it("formats short range", () => {
    expect(formatRelativeFr(3)).toBe("Dans 3 jours")
    expect(formatRelativeFr(-3)).toBe("Il y a 3 jours")
  })
  it("falls back to absolute date for far dates", () => {
    expect(formatRelativeFr(21, "2026-05-31")).toBe("Le 31 mai")
    expect(formatRelativeFr(50, "2026-06-29")).toBe("Le 29 juin")
  })
  it("returns relative if no isoDate provided for far date", () => {
    expect(formatRelativeFr(15)).toBe("Dans 15 jours")
  })
})

describe("formatAbsoluteFr", () => {
  it("formats long absolute date", () => {
    expect(formatAbsoluteFr("2026-05-31")).toBe("31 mai 2026")
    expect(formatAbsoluteFr("2026-01-01")).toBe("1 janvier 2026")
  })
})

describe("formatStatusLine", () => {
  it("active event closing today", () => {
    const e = ev({ start: "2026-04-01", end: "2026-05-10" })
    expect(formatStatusLine(e, today)).toBe("Clôture aujourd'hui")
  })

  it("active event closing tomorrow", () => {
    const e = ev({ start: "2026-04-01", end: "2026-05-11" })
    expect(formatStatusLine(e, today)).toBe("Clôture demain")
  })

  it("active event within 7 days uses fused format", () => {
    const e = ev({ start: "2026-04-01", end: "2026-05-15" })
    expect(formatStatusLine(e, today)).toBe("Clôture dans 5 jours · 15 mai")
  })

  it("active event with far deadline shows just open-until", () => {
    const e = ev({ start: "2026-04-01", end: "2026-06-15" })
    expect(formatStatusLine(e, today)).toBe("Ouvert jusqu'au 15 juin")
  })

  it("event starting today with far end is active = open-until phrasing", () => {
    const e = ev({ start: "2026-05-10", end: "2026-05-20" })
    expect(formatStatusLine(e, today)).toBe("Ouvert jusqu'au 20 mai")
  })

  it("upcoming event opening tomorrow", () => {
    const e = ev({ start: "2026-05-11", end: "2026-05-15" })
    expect(formatStatusLine(e, today)).toBe("S'ouvre demain")
  })

  it("upcoming event opening within 7 days uses fused format", () => {
    const e = ev({ start: "2026-05-15", end: "2026-05-20" })
    expect(formatStatusLine(e, today)).toBe("S'ouvre dans 5 jours · 15 mai")
  })

  it("upcoming event opening far away", () => {
    const e = ev({ start: "2026-06-02", end: "2026-07-11" })
    expect(formatStatusLine(e, today)).toBe("S'ouvre le 2 juin")
  })
})
