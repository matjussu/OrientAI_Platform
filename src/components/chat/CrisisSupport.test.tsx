import { describe, expect, it } from "vitest"
import { render, screen } from "@testing-library/react"
import { axe } from "vitest-axe"

import { CrisisSupport } from "./CrisisSupport"

const URGENT_RESPONSE = `Je perçois dans ton message une **détresse importante**.

**Numéros d'écoute gratuits et anonymes** :

- **3114** — Numéro national de **prévention du suicide** (24h/24)
- **3018** — Harcèlement scolaire et cyberharcèlement (7j/7, 9h-23h)
- **09 72 39 40 50** — SOS Amitié, écoute généraliste (24h/24)`

describe("CrisisSupport", () => {
  it("rend un encart distinct avec le label soutien immédiat", () => {
    render(<CrisisSupport content={URGENT_RESPONSE} />)
    expect(
      screen.getByRole("note", { name: /soutien immédiat/i }),
    ).toBeDefined()
    expect(screen.getByText(/soutien immédiat/i)).toBeDefined()
  })

  it("rend les numéros en liens tel: cliquables", () => {
    render(<CrisisSupport content={URGENT_RESPONSE} />)
    const link3114 = screen.getByRole("link", { name: /3114/ }) as HTMLAnchorElement
    expect(link3114.href).toBe("tel:3114")
    const linkSos = screen.getByRole("link", {
      name: /09 72 39 40 50/,
    }) as HTMLAnchorElement
    expect(linkSos.href).toBe("tel:0972394050")
  })

  it("garde le texte backend comme source de vérité", () => {
    render(<CrisisSupport content={URGENT_RESPONSE} />)
    expect(screen.getByText(/détresse importante/)).toBeDefined()
    expect(screen.getByText(/prévention du suicide/)).toBeDefined()
  })

  it("has no a11y violations", async () => {
    const { container } = render(<CrisisSupport content={URGENT_RESPONSE} />)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })
})
