/**
 * Signalement côté site (contrat C3) : motifs et bornes contre le vecteur partagé, envoi par le relais (Q11 : tout ce
 * qui n'est pas 200 ou 201 est un échec).
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, it } from "vitest"

import { corpsSignalement, envoyerSignalement, MOTIFS, SignalementSchema, TEXTE_RETIRE } from "./signalement"

const C3 = JSON.parse(readFileSync(join(__dirname, "../../../docs/refonte-clairiere/contrats/vecteurs/C3-signalements.json"), "utf8"))
const corps = (id: string) => C3.vecteurs.find((v: { id: string }) => v.id === id).requete.corps

describe("signalement", () => {
  it("motifs et libellés du contrat, dans l'ordre de l'atelier", () => {
    expect(Object.fromEntries(MOTIFS.map((m) => [m.valeur, m.libelle]))).toEqual(C3.motifs)
    expect(MOTIFS.map((m) => m.valeur)).toEqual(Object.keys(C3.motifs))
  })
  it("C3-02 valide, C3-04 et C3-05 refusés", () => {
    expect(SignalementSchema.safeParse(corps("C3-02")).success).toBe(true)
    expect(SignalementSchema.safeParse(corps("C3-04")).success).toBe(false)
    expect(SignalementSchema.safeParse(corps("C3-05")).success).toBe(false)
  })
  const reponse = (status: number) => (async () => new Response("{}", { status })) as unknown as typeof fetch
  it("200 et 201 : envoyé ; tout autre statut ou un réseau coupé : échec", async () => {
    expect(await envoyerSignalement(corps("C3-02"), reponse(201))).toBe(true)
    expect(await envoyerSignalement(corps("C3-02"), reponse(200))).toBe(true)
    for (const s of [400, 404, 422, 429, 500, 503]) expect(await envoyerSignalement(corps("C3-02"), reponse(s)), String(s)).toBe(false)
    const coupe = (async () => {
      throw new TypeError("Failed to fetch")
    }) as unknown as typeof fetch
    expect(await envoyerSignalement(corps("C3-02"), coupe)).toBe(false)
  })
})

describe("signalement d'une réponse sensible (revue du 05/11)", () => {
  const s = { conversation_id: "c", tour_id: "t", motif: "autre" as const, detail: "je vais mal", question: "je veux en finir", reponse: "numéros", version: "v2v" }

  it.each([[{ crise: {} }], [{ aide: { niveau: "leger" } }], [{ sensible: true }]])("%j : le texte ne part pas, et le corps reste valide", (done) => {
    const c = corpsSignalement(s, done)
    expect(c).toMatchObject({ question: TEXTE_RETIRE, reponse: TEXTE_RETIRE, detail: "", tour_id: "t", motif: "autre" })
    expect(SignalementSchema.safeParse(c).success).toBe(true)
  })

  it("une réponse ordinaire part telle quelle", () => {
    expect(corpsSignalement(s, { sensible: false })).toEqual(s)
    expect(corpsSignalement(s, null)).toEqual(s)
  })
})
