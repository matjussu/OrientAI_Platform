import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { act, renderHook } from "@testing-library/react"

import { ProfileProvider, useProfile } from "./profile-context"

const STORAGE_KEY = "orientai_profile_v1"

describe("ProfileProvider", () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  afterEach(() => {
    window.localStorage.clear()
  })

  it("starts with null profile and hydrates after mount", async () => {
    const { result } = renderHook(() => useProfile(), {
      wrapper: ({ children }) => <ProfileProvider>{children}</ProfileProvider>,
    })

    // Après mount + effect hydration, hydrated devient true et profile reste null
    expect(result.current.hydrated).toBe(true)
    expect(result.current.profile).toBeNull()
  })

  it("loads an existing profile from localStorage", () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 1, profile: { firstName: "Léa", audience: "lyceen" } }),
    )

    const { result } = renderHook(() => useProfile(), {
      wrapper: ({ children }) => <ProfileProvider>{children}</ProfileProvider>,
    })

    expect(result.current.profile?.firstName).toBe("Léa")
    expect(result.current.profile?.audience).toBe("lyceen")
  })

  it("setProfile persists to localStorage", () => {
    const { result } = renderHook(() => useProfile(), {
      wrapper: ({ children }) => <ProfileProvider>{children}</ProfileProvider>,
    })

    act(() => {
      result.current.setProfile({ firstName: "Théo", audience: "etudiant" })
    })

    expect(result.current.profile?.firstName).toBe("Théo")
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}")
    expect(stored.profile.firstName).toBe("Théo")
    expect(stored.profile.audience).toBe("etudiant")
  })

  it("setAudience updates only the audience field", () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 1, profile: { firstName: "Léa", audience: "lyceen" } }),
    )

    const { result } = renderHook(() => useProfile(), {
      wrapper: ({ children }) => <ProfileProvider>{children}</ProfileProvider>,
    })

    act(() => {
      result.current.setAudience("salarie")
    })

    expect(result.current.profile?.firstName).toBe("Léa")
    expect(result.current.profile?.audience).toBe("salarie")
  })

  it("clearProfile removes the entry from localStorage", () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 1, profile: { firstName: "Léa", audience: "lyceen" } }),
    )

    const { result } = renderHook(() => useProfile(), {
      wrapper: ({ children }) => <ProfileProvider>{children}</ProfileProvider>,
    })

    act(() => {
      result.current.clearProfile()
    })

    expect(result.current.profile).toBeNull()
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull()
  })

  it("trims firstName and clamps to 60 chars", () => {
    const { result } = renderHook(() => useProfile(), {
      wrapper: ({ children }) => <ProfileProvider>{children}</ProfileProvider>,
    })

    const longName = "  " + "Léa".repeat(40) + "  "
    act(() => {
      result.current.setProfile({ firstName: longName, audience: "lyceen" })
    })

    expect(result.current.profile?.firstName.length).toBeLessThanOrEqual(60)
    expect(result.current.profile?.firstName.startsWith(" ")).toBe(false)
  })

  it("rejects malformed entries (missing audience)", () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 1, profile: { firstName: "Léa" } }),
    )

    const { result } = renderHook(() => useProfile(), {
      wrapper: ({ children }) => <ProfileProvider>{children}</ProfileProvider>,
    })

    expect(result.current.profile).toBeNull()
  })

  it("rejects entries with wrong schema version", () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 99, profile: { firstName: "Léa", audience: "lyceen" } }),
    )

    const { result } = renderHook(() => useProfile(), {
      wrapper: ({ children }) => <ProfileProvider>{children}</ProfileProvider>,
    })

    expect(result.current.profile).toBeNull()
  })
})
