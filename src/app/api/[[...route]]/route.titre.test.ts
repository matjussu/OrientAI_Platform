// @vitest-environment node
/**
 * Relais POST /api/v1/titre (Q17, décision de Matteo 12739) : par le moteur (docs/comptes/CONTRACT.md, section 5), une requête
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
    vi.stubEnv("ORIENTIA_API_URL", "http://moteur.test")
    vi.stubEnv("CLAIRIERE_BILLET_SECRET", "secret-de-test")
    vi.stubEnv("CLAIRIERE_SUJET_SECRET", "secret-sujet-de-test")
    vi.spyOn(console, "info").mockImplementation(() => {})
    vi.spyOn(console, "error").mockImplementation(() => {})
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })
  const moteur = (contenu: string, statut = 200) =>
    vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => {
      appels.push({ url, init })
      return new Response(JSON.stringify({ texte: contenu, modele: "mistral-small-2603", cout_usd: 0.0005 }), { status: statut })
    }))
  const TOUR = { tour_cle: "cle-du-tour-0001", conversation_id: "conversation-0001" }

  it("passe par le moteur, billet du tour compris, et rend le titre nettoyé", async () => {
    moteur("« Licence, BUT ou INSA à Toulouse ? »")
    const r = await poser({ question: "Je suis en terminale à Toulouse, licence info, BUT info ou INSA ?", ...TOUR })
    expect(r.status).toBe(200)
    expect(await r.json()).toEqual({ titre: "Licence, BUT ou INSA à Toulouse ?", model: "mistral-small-2603" })
    expect(appels[0].url).toBe("http://moteur.test/v2/court")
    const corps = JSON.parse(String(appels[0].init.body))
    expect(corps.usage).toBe("titre")
    expect(corps.texte).toBe("Je suis en terminale à Toulouse, licence info, BUT info ou INSA ?")
    expect((appels[0].init.headers as Record<string, string>)["x-clairiere-billet"]).toMatch(/^v1\./)
    // Exemples de la consigne : les titres de l'atelier (extraits par script), tous présents.
    for (const t of titresAtelier) expect(corps.systeme).toContain(`- ${t}`)
  })

  it("refuse un titre sans clé de tour (400, aucun appel)", async () => {
    moteur("x")
    expect((await poser({ question: "Coût d'une licence ?" })).status).toBe(400)
    expect(appels).toHaveLength(0)
  })

  it("refuse une question vide (400, aucun appel)", async () => {
    moteur("x")
    expect((await poser({ question: " ", ...TOUR })).status).toBe(400)
    expect(appels).toHaveLength(0)
  })

  it("rend 502 si le moteur refuse, tour inconnu ou budget atteint, et 500 sans moteur", async () => {
    moteur("", 403)
    expect((await poser({ question: "Coût d'une licence ?", ...TOUR })).status).toBe(502)
    moteur("", 429)
    expect((await poser({ question: "Coût d'une licence ?", ...TOUR })).status).toBe(502)
    vi.stubEnv("ORIENTIA_API_URL", "")
    expect((await poser({ question: "Coût d'une licence ?", ...TOUR })).status).toBe(500)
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

describe("relais du résumé", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })
  const resumer = () =>
    POST(new Request("http://front.test/api/v1/summarize", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ messages: [{ role: "user", content: "Je cherche une licence d'informatique à Lille." }] }),
    }))

  it("passe par le moteur et rend le résumé", async () => {
    vi.stubEnv("ORIENTIA_API_URL", "http://moteur.test")
    vi.spyOn(console, "info").mockImplementation(() => {})
    const appels: { url: string; init: RequestInit }[] = []
    vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => {
      appels.push({ url, init })
      return new Response(JSON.stringify({ texte: "L'élève cherche une licence d'informatique à Lille.", modele: "mistral-small-2603" }), { status: 200 })
    }))
    const r = await resumer()
    expect(r.status).toBe(200)
    expect((await r.json()).model).toBe("mistral-small-2603")
    expect(appels[0].url).toBe("http://moteur.test/v2/court")
    expect(JSON.parse(String(appels[0].init.body)).usage).toBe("resume")
  })

  it("plafond atteint au moteur : l'élève garde le repli écrit, 502", async () => {
    vi.stubEnv("ORIENTIA_API_URL", "http://moteur.test")
    vi.spyOn(console, "error").mockImplementation(() => {})
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 429 })))
    expect((await resumer()).status).toBe(502)
  })
})
