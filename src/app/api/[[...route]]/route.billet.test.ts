// @vitest-environment node
/**
 * Le relais signe chaque tour (docs/comptes/CONTRACT.md, section 2) : tour et sujet stables à la reprise, adresse jamais en clair,
 * codes du moteur transmis. Levier : CLAIRIERE_SABOTAGE_BILLET=non_signe.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { POST } from "./route"

const SECRET = "secret-de-test"
const CID = "0b6f4c1e-5d2a-4e7b-9f3c-2a1d8e6b7c90"
const appels: { url: string; entetes: Record<string, string>; corps: Record<string, unknown> }[] = []
const lire = (billet: string) => JSON.parse(Buffer.from(billet.split(".")[1], "base64url").toString("utf8"))

function poster(extra: Record<string, unknown> = {}, adresse = "203.0.113.9") {
  return POST(new Request("http://front.test/api/v1/ask/stream", {
    method: "POST",
    headers: { "content-type": "application/json", "x-vercel-forwarded-for": adresse },
    body: JSON.stringify({ question: "Quelles licences à Lille ?", conversation_id: CID, tour_cle: "cle-du-tour-0001", ...extra }),
  }))
}

describe("relais signé", () => {
  let reponse: () => Response
  beforeEach(() => {
    appels.length = 0
    vi.stubEnv("ORIENTIA_API_URL", "http://moteur.test")
    vi.stubEnv("ORIENTIA_API_KEY", "")
    vi.stubEnv("CLAIRIERE_BILLET_SECRET", SECRET)
    vi.stubEnv("CLAIRIERE_SUJET_SECRET", "secret-sujet")
    vi.spyOn(console, "info").mockImplementation(() => {})
    vi.spyOn(console, "error").mockImplementation(() => {})
    reponse = () => new Response('data: {"type":"done"}\n\n', { status: 200, headers: { "content-type": "text/event-stream" } })
    vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => {
      appels.push({ url, entetes: init.headers as Record<string, string>, corps: JSON.parse(String(init.body)) })
      return reponse()
    }))
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it("envoie un billet, et le tour sert aussi d'identifiant de requête", async () => {
    expect((await poster()).status).toBe(200)
    const c = lire(appels[0].entetes["x-clairiere-billet"])
    expect(c).toMatchObject({ v: 1, cid: CID, classe: "gratuit", mode: "complet" })
    expect(c.exp - c.iat).toBe(300)
    expect(appels[0].entetes["x-request-id"]).toBe(c.tour_id)
  })

  it("la reprise garde le même tour, une autre question en a un autre", async () => {
    await poster()
    await poster()
    await poster({ tour_cle: "cle-du-tour-0002" })
    const tours = appels.map((a) => lire(a.entetes["x-clairiere-billet"]).tour_id)
    expect(tours[0]).toBe(tours[1])
    expect(tours[2]).not.toBe(tours[0])
  })

  it("le sujet est opaque et suit l'adresse", async () => {
    await poster({}, "203.0.113.9")
    await poster({}, "203.0.113.10")
    const brut = Buffer.from(appels[0].entetes["x-clairiere-billet"].split(".")[1], "base64url").toString("utf8")
    expect(brut).not.toContain("203.0.113")
    expect(lire(appels[0].entetes["x-clairiere-billet"]).sujet).not.toBe(lire(appels[1].entetes["x-clairiere-billet"]).sujet)
  })

  it("ne transmet ni la clé du tour ni l'adresse dans le corps", async () => {
    await poster()
    expect(Object.keys(appels[0].corps).sort()).toEqual(["conversation_id", "question"])
  })

  it("transmet les 409 du verrou avec leur code", async () => {
    for (const code of ["COMPTE_OCCUPE", "CONVERSATION_OCCUPEE", "BILLET_DEJA_UTILISE"]) {
      reponse = () => new Response(JSON.stringify({ error: "x", code }), { status: 409 })
      const r = await poster()
      expect(r.status).toBe(409)
      expect((await r.json()).code).toBe(code)
    }
  })

  it("levier non_signe : le relais n'envoie plus de billet (la garantie sait échouer)", async () => {
    vi.stubEnv("CLAIRIERE_SABOTAGE_BILLET", "non_signe")
    await poster()
    expect(appels[0].entetes["x-clairiere-billet"]).toBeUndefined()
  })

  it("un refus du moteur n'écrit jamais le texte de l'élève au journal (revue du 05/11)", async () => {
    const espion = vi.spyOn(console, "error").mockImplementation(() => {})
    const texte = "PHRASE-DE-DETRESSE-DANS-LE-JOURNAL"
    for (const statut of [422, 500]) {
      vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ detail: [{ type: "string_too_long", input: texte }] }), { status: statut })))
      await poster()
    }
    expect(espion).toHaveBeenCalled()
    expect(JSON.stringify(espion.mock.calls)).not.toContain(texte)
  })

  it("une clé mal formée est refusée sans appeler le moteur", async () => {
    expect((await poster({ tour_cle: "a b" })).status).toBe(400)
    expect(appels).toHaveLength(0)
  })
})
