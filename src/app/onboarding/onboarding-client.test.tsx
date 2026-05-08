import { beforeEach, describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { axe } from "vitest-axe"

import { ProfileProvider } from "@/contexts/profile-context"

const replaceMock = vi.fn()

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: replaceMock,
    push: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    prefetch: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => "/onboarding",
}))

import { OnboardingClient } from "./onboarding-client"

const wrap = () =>
  render(
    <ProfileProvider>
      <OnboardingClient />
    </ProfileProvider>,
  )

describe("OnboardingClient", () => {
  beforeEach(() => {
    window.localStorage.clear()
    replaceMock.mockReset()
  })

  it("renders heading + name input + 3 profile options", () => {
    wrap()
    expect(
      screen.getByRole("heading", { level: 1, name: /Faisons connaissance/i }),
    ).toBeDefined()
    expect(screen.getByLabelText(/Comment vous appelez-vous/i)).toBeDefined()
    expect(screen.getByRole("radio", { name: /Lycéen/i })).toBeDefined()
    expect(screen.getByRole("radio", { name: /Étudiant/i })).toBeDefined()
    expect(screen.getByRole("radio", { name: /Salarié/i })).toBeDefined()
  })

  it("disables submit until both name and profile are set", async () => {
    const user = userEvent.setup()
    wrap()

    const submit = screen.getByRole("button", { name: /^Commencer$/i }) as HTMLButtonElement
    expect(submit.disabled).toBe(true)

    await user.type(screen.getByLabelText(/Comment vous appelez-vous/i), "Léa")
    expect(submit.disabled).toBe(true)

    await user.click(screen.getByRole("radio", { name: /Lycéen/i }))
    expect(submit.disabled).toBe(false)
  })

  it("persists profile to localStorage and redirects on submit", async () => {
    const user = userEvent.setup()
    wrap()

    await user.type(screen.getByLabelText(/Comment vous appelez-vous/i), "Théo")
    await user.click(screen.getByRole("radio", { name: /Étudiant/i }))
    await user.click(screen.getByRole("button", { name: /^Commencer$/i }))

    const stored = JSON.parse(window.localStorage.getItem("orientai_profile_v1") ?? "{}")
    expect(stored.profile.firstName).toBe("Théo")
    expect(stored.profile.audience).toBe("etudiant")
    expect(replaceMock).toHaveBeenCalledWith("/")
  })

  it("toggling a profile twice deselects it", async () => {
    const user = userEvent.setup()
    wrap()

    const lyceen = screen.getByRole("radio", { name: /Lycéen/i })
    await user.click(lyceen)
    expect(lyceen.getAttribute("aria-checked")).toBe("true")
    await user.click(lyceen)
    expect(lyceen.getAttribute("aria-checked")).toBe("false")
  })

  it("has no a11y violations", async () => {
    const { container } = wrap()
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })
})
