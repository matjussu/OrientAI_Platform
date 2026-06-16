import { beforeEach, describe, expect, it } from "vitest"

import {
  StoredHistorySchema,
  StoredMessageSchema,
  deriveTitle,
  generateId,
  loadHistory,
  rotateOldest,
  saveHistory,
  type StoredConversation,
} from "./conversations"
import { NARRATIVE_MOCKS } from "@/lib/api/seed/narrative-mock"

const STORAGE_KEY = "orientai_history_v2"

const makeConversation = (id: string, updatedAt: string): StoredConversation => ({
  id,
  title: `Conv ${id}`,
  messages: [],
  createdAt: updatedAt,
  updatedAt,
})

beforeEach(() => {
  window.localStorage.clear()
})

describe("deriveTitle", () => {
  it("strips whitespace and keeps short messages intact", () => {
    expect(deriveTitle("  PASS raté kiné encore possible ?  ")).toBe(
      "PASS raté kiné encore possible ?",
    )
  })

  it("truncates to 60 chars with ellipsis", () => {
    const long = "Comment choisir entre une licence universitaire classique et un BUT informatique pour préparer un master en data science ?"
    const result = deriveTitle(long)
    expect(result.length).toBeLessThanOrEqual(60)
    expect(result.endsWith("…")).toBe(true)
  })
})

describe("generateId", () => {
  it("returns a non-empty string id", () => {
    const id = generateId()
    expect(typeof id).toBe("string")
    expect(id.length).toBeGreaterThan(0)
  })

  it("returns unique ids on consecutive calls", () => {
    const a = generateId()
    const b = generateId()
    expect(a).not.toBe(b)
  })
})

describe("rotateOldest", () => {
  it("returns input unchanged when below limit", () => {
    const list = [
      makeConversation("a", "2026-05-01T10:00:00.000Z"),
      makeConversation("b", "2026-05-01T11:00:00.000Z"),
    ]
    expect(rotateOldest(list)).toEqual(list)
  })

  it("trims to 50 most-recent when above limit", () => {
    const list: StoredConversation[] = Array.from({ length: 55 }, (_, i) =>
      makeConversation(`id-${i}`, new Date(2026, 0, 1, 0, 0, i).toISOString()),
    )
    const result = rotateOldest(list)
    expect(result).toHaveLength(50)
    // les 5 plus anciens sont retirés
    expect(result.every((c) => !["id-0", "id-1", "id-2", "id-3", "id-4"].includes(c.id))).toBe(
      true,
    )
  })
})

describe("loadHistory / saveHistory", () => {
  it("returns empty history when storage is empty", () => {
    expect(loadHistory()).toEqual({ version: 2, conversations: [] })
  })

  it("persists and reloads valid history round-trip", () => {
    const history = {
      version: 2 as const,
      conversations: [makeConversation("x", "2026-05-01T10:00:00.000Z")],
    }
    saveHistory(history)
    expect(loadHistory()).toEqual(history)
  })

  it("falls back to empty when stored data is corrupted JSON", () => {
    window.localStorage.setItem(STORAGE_KEY, "not-json")
    expect(loadHistory()).toEqual({ version: 2, conversations: [] })
  })

  it("falls back to empty when stored schema is invalid", () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 99, conversations: "not-an-array" }),
    )
    expect(loadHistory()).toEqual({ version: 2, conversations: [] })
  })

  it("falls back to empty when an old v1 schema (fiche_id/fiche_nom/score) is found", () => {
    // v1 → v2 migration : les anciennes conv ne sont plus parsables, on retombe
    // sur EMPTY_HISTORY proprement (pas de crash, pas de leak du vieux format).
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        conversations: [
          {
            id: "old",
            title: "Vieille conv",
            messages: [
              {
                id: "m1",
                role: "assistant",
                content: "ancien format",
                sources: [{ fiche_id: "x", fiche_nom: "Y", score: 0.5 }],
                createdAt: "2026-04-01T00:00:00.000Z",
              },
            ],
            createdAt: "2026-04-01T00:00:00.000Z",
            updatedAt: "2026-04-01T00:00:00.000Z",
          },
        ],
      }),
    )
    expect(loadHistory()).toEqual({ version: 2, conversations: [] })
  })
})

describe("StoredHistorySchema", () => {
  it("accepts a valid history object (v2)", () => {
    const input = {
      version: 2,
      conversations: [makeConversation("a", "2026-05-01T00:00:00.000Z")],
    }
    expect(StoredHistorySchema.safeParse(input).success).toBe(true)
  })

  it("rejects history with version != 2 (v1 legacy is rejected)", () => {
    const input = { version: 1, conversations: [] }
    expect(StoredHistorySchema.safeParse(input).success).toBe(false)
  })

  it("rejects history with more than 50 conversations", () => {
    const input = {
      version: 2,
      conversations: Array.from({ length: 51 }, (_, i) =>
        makeConversation(`id-${i}`, "2026-05-01T00:00:00.000Z"),
      ),
    }
    expect(StoredHistorySchema.safeParse(input).success).toBe(false)
  })

  it("accepts a message with raw OrientIA source format (passthrough on extras)", () => {
    const input = {
      version: 2,
      conversations: [
        {
          id: "c1",
          title: "Test",
          messages: [
            {
              id: "m1",
              role: "assistant",
              content: "Réponse",
              sources: [
                {
                  source: "parcoursup",
                  nom: "Licence Test",
                  ville: "Lyon",
                  uai: "0691775E",
                  niveau: "Bac+3",
                  // Champs futurs non listés acceptés via passthrough
                  exotic_future_field: { foo: "bar" },
                },
              ],
              faithfulness_score: 0.92,
              faithfulness_verdict: "FIDELE",
              createdAt: "2026-05-01T00:00:00.000Z",
            },
          ],
          createdAt: "2026-05-01T00:00:00.000Z",
          updatedAt: "2026-05-01T00:00:00.000Z",
        },
      ],
    }
    expect(StoredHistorySchema.safeParse(input).success).toBe(true)
  })
})

describe("StoredMessageSchema — structured (câblage live ordre 1738)", () => {
  it("preserves the structured NarrativeResponse through a save/load roundtrip", () => {
    saveHistory({
      version: 2,
      conversations: [
        {
          id: "c1",
          title: "Récit",
          createdAt: "2026-06-16T00:00:00.000Z",
          updatedAt: "2026-06-16T00:00:00.000Z",
          messages: [
            {
              id: "m1",
              role: "assistant",
              content: "**1. D'où tu pars**...",
              createdAt: "2026-06-16T00:00:00.000Z",
              structured: NARRATIVE_MOCKS.trajectoire,
            },
          ],
        },
      ],
    })
    const loaded = loadHistory()
    expect(loaded.conversations[0]?.messages[0]?.structured?.format).toBe("trajectoire")
  })

  it("accepts a message WITHOUT structured (rétrocompat, pas de bump de version)", () => {
    const parsed = StoredMessageSchema.safeParse({
      id: "m2",
      role: "assistant",
      content: "réponse classique",
      createdAt: "2026-06-16T00:00:00.000Z",
    })
    expect(parsed.success).toBe(true)
  })
})
