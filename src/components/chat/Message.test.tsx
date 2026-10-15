import { describe, expect, it } from "vitest"
import { render, screen } from "@testing-library/react"
import { axe } from "vitest-axe"

import { Message, type MessageData } from "./Message"

const userMsg: MessageData = {
  id: "u1",
  role: "user",
  content: "J'hésite entre PASS et L.AS pour kiné",
  createdAt: "2026-05-01T00:00:00.000Z",
}

const assistantMsg: MessageData = {
  id: "a1",
  role: "assistant",
  content: "PASS et L.AS sont deux voies d'accès aux études de santé.",
  sources: [
    {
      source: "parcoursup",
      nom: "PASS",
      etablissement: "Université Paris Cité",
      ville: "Paris",
      region: "Île-de-France",
      uai: "0751723M",
      niveau: "Bac+1",
      type_diplome: "PASS",
      statut: "Public",
      labels: [],
    },
    {
      source: "parcoursup",
      nom: "L.AS Biologie",
      etablissement: "Université Lyon 1",
      ville: "Lyon",
      uai: "0691774D",
      niveau: "Bac+1",
      type_diplome: "L.AS",
      statut: "Public",
      labels: [],
    },
  ],
  faithfulness_score: 0.91,
  faithfulness_verdict: "FIDELE",
  createdAt: "2026-05-01T00:00:01.000Z",
}

describe("Message", () => {
  it("renders user message aligned right with content", () => {
    render(<Message message={userMsg} />)
    expect(
      screen.getByText(/J'hésite entre PASS et L\.AS pour kiné/),
    ).toBeDefined()
    expect(screen.getByLabelText(/Votre question/i)).toBeDefined()
  })

  it("renders assistant message without the Sources list (ordre 2026-10-02-1541) and no warning when faithful", () => {
    render(<Message message={assistantMsg} />)
    expect(screen.getByLabelText(/Réponse de Claire/i)).toBeDefined()
    // La liste à puces « Sources » est retirée ; ces sources du v1 (ni procédure, ni fiche identifiée) n'ont pas de
    // ligne de pied.
    expect(screen.queryByText((content, element) => element?.tagName === "P" && /^Sources$/i.test(content.trim()))).toBeNull()
    expect(screen.queryByTestId("pied-sources")).toBeNull()
    // Pas de warning faithful (score 0.91)
    expect(screen.queryByRole("note")).toBeNull()
  })

  it("renders FaithfulnessWarning when score < 0.30", () => {
    render(
      <Message
        message={{
          ...assistantMsg,
          faithfulness_score: 0.18,
          faithfulness_verdict: "INFIDELE",
        }}
      />,
    )
    expect(screen.getByRole("note")).toBeDefined()
    expect(screen.getByText(/éléments à vérifier/i)).toBeDefined()
  })

  it("has no a11y violations (user message)", async () => {
    const { container } = render(<Message message={userMsg} />)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  it("has no a11y violations (assistant + sources)", async () => {
    const { container } = render(<Message message={assistantMsg} />)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })
})
