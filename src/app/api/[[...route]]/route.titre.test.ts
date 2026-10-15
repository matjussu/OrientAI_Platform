// @vitest-environment node
/**
 * Relais POST /api/v1/titre (Q17, décision de Matteo 12739) : Mistral Small sur son point d'accès UE, une requête
 * courte, titre nettoyé ; jamais d'appel réel ici (fetch simulé).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import titresAtelier from "@/lib/clairiere/titres-atelier.json"
import { nettoyerTitre } from "@/lib/clairiere/titre-conversation"

import { POST } from "./route"

const poser = (corps: unknown) =>
  POST(new Request("http://front.test/api/v1/titre", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps) }))

describe("relais du titre", () => {
  const appels: { url: string; init: RequestInit }[] = []
  beforeEach(() => {
    appels.length = 0
    vi.stubEnv("MISTRAL_API_KEY", "cle-test")
    vi.spyOn(console, "info").mockImplementation(() => {})
    vi.spyOn(console, "error").mockImplementation(() => {})
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })
  const mistral = (contenu: string, statut = 200) =>
    vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => {
      appels.push({ url, init })
      return new Response(JSON.stringify({ choices: [{ message: { content: contenu } }], usage: { total_tokens: 321 } }), { status: statut })
    }))

  it("appelle Mistral Small sur le point d'accès UE et rend le titre nettoyé", async () => {
    mistral("« Licence, BUT ou INSA à Toulouse ? »")
    const r = await poser({ question: "Je suis en terminale à Toulouse, licence info, BUT info ou INSA ?" })
    expect(r.status).toBe(200)
    expect(await r.json()).toEqual({ titre: "Licence, BUT ou INSA à Toulouse ?", model: "mistral-small-2603", tokens_used: 321 })
    expect(appels[0].url).toBe("https://api.eu.mistral.ai/v1/chat/completions")
    const corps = JSON.parse(String(appels[0].init.body))
    expect(corps.model).toBe("mistral-small-2603")
    expect(corps.messages[1].content).toBe("Je suis en terminale à Toulouse, licence info, BUT info ou INSA ?")
    // Exemples de la consigne : les titres de l'atelier (extraits par script), tous présents.
    for (const t of titresAtelier) expect(corps.messages[0].content).toContain(`- ${t}`)
  })

  it("refuse une question vide (400, aucun appel)", async () => {
    mistral("x")
    expect((await poser({ question: " " })).status).toBe(400)
    expect(appels).toHaveLength(0)
  })

  it("rend 502 si Mistral répond en erreur, 500 sans clé", async () => {
    mistral("", 500)
    expect((await poser({ question: "Coût d'une licence ?" })).status).toBe(502)
    vi.stubEnv("MISTRAL_API_KEY", "")
    expect((await poser({ question: "Coût d'une licence ?" })).status).toBe(500)
  })
})

describe("nettoyerTitre", () => {
  it("retire guillemets, point final, lignes en trop ; coupe à 45 caractères ; garde le « ? » ; refuse le vide", () => {
    expect(nettoyerTitre('"Coût d\'une année de licence."')).toBe("Coût d'une année de licence")
    expect(nettoyerTitre("Devenir kiné : le parcours\nAutre ligne")).toBe("Devenir kiné : le parcours")
    expect(nettoyerTitre("x".repeat(80))).toHaveLength(45)
    // Cas mesuré le 15/10 (5 appels réels) : coupe à la virgule, ce qui redonne le titre de l'atelier.
    expect(nettoyerTitre("Prépa MPSI avec 14 de moyenne, j'ai mes chances ?")).toBe("Prépa MPSI avec 14 de moyenne")
    expect(nettoyerTitre("Les formations en informatique près de Toulouse et Blagnac")).toBe("Les formations en informatique près de…")
    expect(nettoyerTitre("PASS ou LAS à Lille ?")).toBe("PASS ou LAS à Lille ?")
    expect(nettoyerTitre("  ")).toBeNull()
  })
})
