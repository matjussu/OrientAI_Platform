import { describe, expect, it } from "vitest"

import type { StoredConversation } from "@/lib/storage/conversations"

import type { DoneClairiere } from "./reponse"

import { TITRE_NEUTRE, titreAJour } from "./titre-conversation"

const t = "2027-01-15T10:00:00.000Z"
const conv = (title: string, reponse?: { content: string; clairiere?: DoneClairiere }): StoredConversation => ({
  id: "c",
  title,
  createdAt: t,
  updatedAt: t,
  messages: [
    { id: "u", role: "user", content: "j'ai envie de mourir en ce moment", createdAt: t },
    ...(reponse ? [{ id: "a", role: "assistant" as const, createdAt: t, ...reponse }] : []),
  ],
})

describe("titre d'une conversation", () => {
  it("reste neutre pendant le premier tour (aucune réponse)", () => {
    expect(titreAJour(conv(TITRE_NEUTRE))).toBeNull()
  })
  it("reste neutre pour une crise (C1), même si un titre a été posé", () => {
    const crise = { content: "x", clairiere: { court_circuit: true, tour_id: "t", crise: { intro: "i", titre: "t", numeros: [{ libelle: "l", numero: "15", detail: "d", tel: "tel:15" }], fin: "f", mention: "m" } } }
    expect(titreAJour(conv(TITRE_NEUTRE, crise))).toBeNull()
    expect(titreAJour(conv("j'ai envie de mourir", crise))).toBe(TITRE_NEUTRE)
  })
  it("reste neutre pour un court-circuit du moteur de prod (repli C1-R1)", () => {
    expect(titreAJour(conv(TITRE_NEUTRE, { content: "x", clairiere: { court_circuit: true } }))).toBeNull()
  })
  it("prend le titre de la question après une vraie réponse", () => {
    expect(titreAJour(conv(TITRE_NEUTRE, { content: "Réponse.", clairiere: { court_circuit: false, tour_id: "t" } }))).toBe("j'ai envie de mourir en ce moment")
  })
  it("un hors sujet servi par M1 (tour_id, pas de crise) prend le titre de la question", () => {
    expect(titreAJour(conv(TITRE_NEUTRE, { content: "Je ne peux pas t'aider.", clairiere: { court_circuit: true, tour_id: "t" } }))).not.toBe(TITRE_NEUTRE)
  })
})
