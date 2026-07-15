import { beforeEach, describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"

import { ConversationContextPicker } from "./ConversationContextPicker"

const generateMock = vi.fn().mockResolvedValue(null)
const resetMock = vi.fn()

vi.mock("@/hooks/use-summarize", () => ({
  useSummarize: () => ({
    status: "idle",
    summary: null,
    error: null,
    generate: generateMock,
    reset: resetMock,
  }),
}))

vi.mock("@/contexts/conversations-context", () => ({
  useConversations: () => ({
    hydrated: true,
    conversations: [
      {
        id: "conv-1",
        title: "Prépa ou BUT info ?",
        createdAt: "2026-07-10T10:00:00.000Z",
        updatedAt: "2026-07-10T10:05:00.000Z",
        messages: [
          { role: "user", content: "Je suis en terminale, prépa ou BUT info ?" },
          { role: "assistant", content: "Les deux voies mènent à..." },
        ],
      },
    ],
  }),
}))

describe("ConversationContextPicker - consentement résumé (RGPD)", () => {
  beforeEach(() => {
    generateMock.mockClear()
    resetMock.mockClear()
  })

  it("ne génère RIEN automatiquement à la sélection d'une conversation", () => {
    render(
      <ConversationContextPicker
        value={{
          type: "conversation",
          conversationId: "conv-1",
          conversationTitle: "Prépa ou BUT info ?",
          summary: "",
        }}
        onChange={() => {}}
      />,
    )
    expect(generateMock).not.toHaveBeenCalled()
  })

  it("affiche le gate de consentement quand une conversation est choisie sans résumé", () => {
    render(
      <ConversationContextPicker
        value={{
          type: "conversation",
          conversationId: "conv-1",
          conversationTitle: "Prépa ou BUT info ?",
          summary: "",
        }}
        onChange={() => {}}
      />,
    )
    expect(screen.getByText(/rien n'est transmis sans votre accord/i)).toBeDefined()
    expect(
      screen.getByRole("button", { name: /j'accepte, générer le résumé/i }),
    ).toBeDefined()
  })

  it("ne déclenche la génération qu'au clic sur le bouton de consentement", () => {
    render(
      <ConversationContextPicker
        value={{
          type: "conversation",
          conversationId: "conv-1",
          conversationTitle: "Prépa ou BUT info ?",
          summary: "",
        }}
        onChange={() => {}}
      />,
    )
    fireEvent.click(
      screen.getByRole("button", { name: /j'accepte, générer le résumé/i }),
    )
    expect(generateMock).toHaveBeenCalledTimes(1)
    expect(generateMock).toHaveBeenCalledWith(
      expect.objectContaining({ audience: "counselor" }),
    )
  })

  it("n'affiche pas le gate quand un résumé existe déjà (restauration)", () => {
    render(
      <ConversationContextPicker
        value={{
          type: "conversation",
          conversationId: "conv-1",
          conversationTitle: "Prépa ou BUT info ?",
          summary: "Résumé déjà généré et édité.",
        }}
        onChange={() => {}}
      />,
    )
    expect(screen.queryByRole("button", { name: /j'accepte/i })).toBeNull()
    expect(generateMock).not.toHaveBeenCalled()
  })
})
