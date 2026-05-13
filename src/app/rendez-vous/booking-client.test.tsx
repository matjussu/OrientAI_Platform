import { describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { axe } from "vitest-axe"

import { ConversationsProvider } from "@/contexts/conversations-context"
import { ProfileProvider } from "@/contexts/profile-context"

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/rendez-vous",
}))

import { BookingClient } from "./booking-client"

const wrap = () =>
  render(
    <ProfileProvider>
      <ConversationsProvider>
        <BookingClient />
      </ConversationsProvider>
    </ProfileProvider>,
  )

describe("BookingClient", () => {
  it("renders title and counselor list (7 conseillers)", () => {
    wrap()
    expect(
      screen.getByRole("heading", { level: 1, name: /Prendre rendez-vous/i }),
    ).toBeDefined()
    const counselorGroup = screen.getByRole("radiogroup", {
      name: /Choix du conseiller/i,
    })
    const counselors = counselorGroup.querySelectorAll('[role="radio"]')
    expect(counselors.length).toBe(7)
  })

  it("recap is hidden until a counselor is selected", () => {
    wrap()
    expect(screen.queryByLabelText(/Récapitulatif du rendez-vous/i)).toBeNull()
  })

  it("recap appears after counselor selection and counselor toggles off", async () => {
    const user = userEvent.setup()
    wrap()

    const firstCounselor = screen.getAllByRole("radio").find((el) =>
      /Claire Lefèvre/i.test(el.textContent ?? ""),
    )
    expect(firstCounselor).toBeDefined()

    await user.click(firstCounselor!)
    expect(screen.getByLabelText(/Récapitulatif du rendez-vous/i)).toBeDefined()

    await user.click(firstCounselor!)
    expect(screen.queryByLabelText(/Récapitulatif du rendez-vous/i)).toBeNull()
  })

  it("confirm button stays disabled in demo mode (page is a maquette)", async () => {
    const user = userEvent.setup()
    wrap()

    const counselorClaire = screen.getAllByRole("radio").find((el) =>
      /Claire Lefèvre/i.test(el.textContent ?? ""),
    )
    await user.click(counselorClaire!)

    // Démo : le label change pour signaler l'état non-réservable.
    const confirm = screen.getByRole("button", {
      name: /Démonstration — non réservable/i,
    }) as HTMLButtonElement
    expect(confirm.disabled).toBe(true)
    expect(confirm.getAttribute("aria-disabled")).toBe("true")
  })

  it("renders the demo banner explaining the page is a maquette", () => {
    wrap()
    const banner = screen.getByRole("note", { name: /Information démonstration/i })
    expect(banner).toBeDefined()
    expect(banner.textContent).toMatch(/Démonstration\.?/)
    expect(banner.textContent).toMatch(/fictifs/i)
  })

  it("has no a11y violations on initial state", async () => {
    const { container } = wrap()
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })
})
