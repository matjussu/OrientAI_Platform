// @vitest-environment node
/**
 * Relais `GET /api/v2/fiches` (lot du panneau, OrientIA docs/panneau/CONTRAT-panneau.md, section 3.1) : bearer côté
 * serveur, statut et corps du back transmis tels quels, 503 si le back est injoignable ou trop lent.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { GET } from "./route"

const BACK = "http://back.test"

function lireFiches(ids: string) {
  return GET(new Request(`http://front.test/api/v2/fiches?ids=${encodeURIComponent(ids)}`))
}

describe("relais des fiches", () => {
  const appels: { url: string; init: RequestInit }[] = []

  beforeEach(() => {
    appels.length = 0
    vi.stubEnv("ORIENTIA_API_URL", BACK)
    vi.stubEnv("ORIENTIA_API_KEY", "cle-serveur")
    vi.spyOn(console, "info").mockImplementation(() => {})
    vi.spyOn(console, "error").mockImplementation(() => {})
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it("relaie vers /v2/fiches avec le bearer, et rend le corps et le statut du back", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => {
      appels.push({ url, init })
      return new Response(JSON.stringify({ fiches: [], inconnus: ["psup:999999"] }), {
        status: 200, headers: { "content-type": "application/json" },
      })
    }))
    const r = await lireFiches("psup:5482,psup:999999")
    expect(r.status).toBe(200)
    expect(r.headers.get("cache-control")).toBe("no-store")
    expect(await r.json()).toEqual({ fiches: [], inconnus: ["psup:999999"] })
    expect(appels[0].url).toBe(`${BACK}/v2/fiches?ids=psup%3A5482%2Cpsup%3A999999`)
    expect((appels[0].init.headers as Record<string, string>).authorization).toBe("Bearer cle-serveur")
  })

  it("transmet un 400 du back tel quel (ids invalides)", async () => {
    vi.stubGlobal("fetch", vi.fn(async () =>
      new Response(JSON.stringify({ error: "format refusé", code: "IDS_INVALIDES" }), { status: 400 })))
    const r = await lireFiches("pas-un-id")
    expect(r.status).toBe(400)
    expect((await r.json()).code).toBe("IDS_INVALIDES")
  })

  it("back injoignable ou trop lent : 503 ORIENTIA_UNAVAILABLE, sans la clé dans la réponse", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => {
      throw new DOMException("délai dépassé", "TimeoutError")
    }))
    const r = await lireFiches("psup:5482")
    expect(r.status).toBe(503)
    const texte = await r.text()
    expect(JSON.parse(texte).code).toBe("ORIENTIA_UNAVAILABLE")
    expect(texte).not.toContain("cle-serveur")
  })
})
