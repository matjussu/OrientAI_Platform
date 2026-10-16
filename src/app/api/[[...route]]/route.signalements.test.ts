// @vitest-environment node
/**
 * Relais `POST /api/v1/signalements` (refonte Clairière, contrat C3, sous-lot 1c) : corps validé aux bornes du moteur,
 * transmis tel quel avec le bearer du serveur ; statut et corps du moteur rendus tels quels ; 503 si le moteur est
 * injoignable. Les corps viennent du vecteur C3 (docs/refonte-clairiere/contrats/vecteurs/C3-signalements.json).
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { POST } from "./route"

const BACK = "http://back.test"
const C3 = JSON.parse(readFileSync(join(__dirname, "../../../../docs/refonte-clairiere/contrats/vecteurs/C3-signalements.json"), "utf8"))
const corps = (id: string) => C3.vecteurs.find((v: { id: string }) => v.id === id).requete.corps

const signaler = (c: unknown) =>
  POST(new Request("http://front.test/api/v1/signalements", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(c) }))

describe("relais des signalements", () => {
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

  const moteur = (statut: number, reponse: unknown) =>
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init: RequestInit) => {
        appels.push({ url, init })
        return new Response(JSON.stringify(reponse), { status: statut, headers: { "content-type": "application/json" } })
      }),
    )

  it("C3-02 : transmet le corps à l'identique avec le bearer, rend 201 {id}", async () => {
    moteur(201, { id: "s-1" })
    const r = await signaler(corps("C3-02"))
    expect(r.status).toBe(201)
    expect(await r.json()).toEqual({ id: "s-1" })
    expect(appels[0].url).toBe(`${BACK}/v2/signalements`)
    expect(appels[0].init.method).toBe("POST")
    expect((appels[0].init.headers as Record<string, string>).authorization).toBe("Bearer cle-serveur")
    expect(JSON.parse(appels[0].init.body as string)).toEqual(corps("C3-02"))
  })

  it("C3-03 : un tour déjà signalé rend le 200 du moteur", async () => {
    moteur(200, { id: "s-1" })
    expect((await signaler(corps("C3-02"))).status).toBe(200)
  })

  it("moteur sans M2 : son 404 passe tel quel (le site montre l'échec d'envoi, Q11)", async () => {
    moteur(404, { detail: "Not Found" })
    expect((await signaler(corps("C3-02"))).status).toBe(404)
  })

  for (const id of ["C3-04", "C3-05"]) {
    it(`${id} : refusé ici, sans appel au moteur`, async () => {
      moteur(201, { id: "jamais" })
      const r = await signaler(corps(id))
      expect(r.status).toBe(400)
      expect(appels).toHaveLength(0)
    })
  }

  it("clé hors contrat : refusée, sans appel (rien d'autre que les sept champs ne part)", async () => {
    moteur(201, { id: "jamais" })
    const r = await signaler({ ...corps("C3-02"), adresse: "1.2.3.4" })
    expect(r.status).toBe(400)
    expect(appels).toHaveLength(0)
  })

  it("moteur injoignable : 503 ORIENTIA_UNAVAILABLE, sans la clé dans la réponse", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => {
      throw new TypeError("fetch failed")
    }))
    const r = await signaler(corps("C3-02"))
    expect(r.status).toBe(503)
    const t = await r.text()
    expect(JSON.parse(t).code).toBe("ORIENTIA_UNAVAILABLE")
    expect(t).not.toContain("cle-serveur")
  })
})
