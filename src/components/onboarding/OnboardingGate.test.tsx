import { beforeEach, describe, expect, it, vi } from "vitest"
import { render, waitFor } from "@testing-library/react"

import { ProfileProvider, type UserProfile } from "@/contexts/profile-context"

const replaceMock = vi.fn()
let currentPathname = "/"

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: replaceMock,
    push: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    prefetch: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => currentPathname,
}))

import { OnboardingGate } from "./OnboardingGate"

const STORAGE_KEY = "orientai_profile_v1"

function seedProfile(profile: UserProfile) {
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ version: 1, profile }),
  )
}

const wrap = () =>
  render(
    <ProfileProvider>
      <OnboardingGate />
    </ProfileProvider>,
  )

// Laisse le temps à ProfileProvider d'hydrater (`hydrated = true`) puis au
// useEffect de OnboardingGate de tourner — sans appel `router.replace`.
async function flushHydrationEffects() {
  await new Promise((r) => setTimeout(r, 0))
  await new Promise((r) => setTimeout(r, 0))
}

describe("OnboardingGate", () => {
  beforeEach(() => {
    window.localStorage.clear()
    replaceMock.mockReset()
    currentPathname = "/"
  })

  it("redirige vers /onboarding quand aucun profil et pathname non-exempt", async () => {
    currentPathname = "/"
    wrap()
    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith("/onboarding")
    })
  })

  it("ne redirige pas quand pathname = /onboarding (évite redirect loop)", async () => {
    currentPathname = "/onboarding"
    wrap()
    await flushHydrationEffects()
    expect(replaceMock).not.toHaveBeenCalled()
  })

  it("ne redirige pas sur /ai-grand-challenge-2026 même sans profil (deep link public campagne votes INRIA)", async () => {
    currentPathname = "/ai-grand-challenge-2026"
    wrap()
    await flushHydrationEffects()
    expect(replaceMock).not.toHaveBeenCalled()
  })

  it("ne redirige pas quand un profil existe (flow utilisateur onboardé)", async () => {
    seedProfile({ firstName: "Léa", audience: "lyceen" })
    currentPathname = "/"
    wrap()
    await flushHydrationEffects()
    expect(replaceMock).not.toHaveBeenCalled()
  })
})
