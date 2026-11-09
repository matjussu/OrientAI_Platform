// @vitest-environment node
/**
 * B368 : les relais des fiches et des signalements envoient un billet au moteur, pour qu'il compte sa limite de débit par
 * élève (sujet du billet) et non plus par la sortie de la fonction Vercel, un compteur pour tous les élèves (mesure du
 * 16/10, docs/refonte-clairiere/limite-de-debit-phase1.md). Côté moteur : OrientIA tests/api/test_debit_par_sujet_fiches.py.
 *
 * Levier (règle 9) : `CLAIRIERE_SABOTAGE_BILLET=non_signe`, le relais n'envoie plus de billet ; les deux tests
 * « deux élèves à deux adresses » rougissent (mesuré le 09/11 : 2 rouges sur 4).
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { GET, POST } from "./route"

const BACK = "http://back.test"
const C3 = JSON.parse(readFileSync(join(__dirname, "../../../../docs/refonte-clairiere/contrats/vecteurs/C3-signalements.json"), "utf8"))
const SIGNALEMENT = C3.vecteurs.find((v: { id: string }) => v.id === "C3-02").requete.corps

const fiches = (adresse: string) =>
  GET(new Request("http://front.test/api/v2/fiches?ids=psup%3A1", { headers: { "x-vercel-forwarded-for": adresse } }))
const signaler = (adresse: string) =>
  POST(new Request("http://front.test/api/v1/signalements", {
    method: "POST",
    headers: { "content-type": "application/json", "x-vercel-forwarded-for": adresse },
    body: JSON.stringify(SIGNALEMENT),
  }))

/** Le sujet porté par le billet envoyé au moteur, ou null sans billet. La signature, elle, est vérifiée par le moteur. */
function sujetEnvoye(init: RequestInit): string | null {
  const billet = (init.headers as Record<string, string>)["x-clairiere-billet"]
  if (!billet) return null
  return JSON.parse(Buffer.from(billet.split(".")[1], "base64url").toString("utf8")).sujet
}

describe("billet des relais de lecture (B368)", () => {
  const appels: RequestInit[] = []

  beforeEach(() => {
    appels.length = 0
    vi.stubEnv("ORIENTIA_API_URL", BACK)
    vi.stubEnv("ORIENTIA_API_KEY", "cle-serveur")
    vi.stubEnv("CLAIRIERE_BILLET_SECRET", "secret-de-test-billet")
    vi.stubEnv("CLAIRIERE_SUJET_SECRET", "secret-de-test-sujet")
    vi.spyOn(console, "info").mockImplementation(() => {})
    vi.spyOn(console, "error").mockImplementation(() => {})
    vi.stubGlobal("fetch", vi.fn(async (_url: string, init: RequestInit) => {
      appels.push(init)
      return new Response(JSON.stringify({ id: "x" }), { status: 200, headers: { "content-type": "application/json" } })
    }))
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it.each([["fiches", fiches], ["signalements", signaler]] as const)(
    "%s : deux élèves à deux adresses partent avec deux sujets, le même élève garde le sien",
    async (_nom, appeler) => {
      await appeler("203.0.113.7")
      await appeler("203.0.113.7")
      await appeler("198.51.100.9")
      const sujets = appels.map(sujetEnvoye)
      expect(sujets.every((s) => typeof s === "string" && s.length >= 8)).toBe(true)
      expect(sujets[0]).toBe(sujets[1])
      expect(sujets[0]).not.toBe(sujets[2])
    },
  )

  it("l'adresse ne part jamais en clair au moteur", async () => {
    await fiches("203.0.113.7")
    await signaler("203.0.113.7")
    for (const init of appels) expect(JSON.stringify(init)).not.toContain("203.0.113.7")
  })

  it("sans secrets, pas de billet : le moteur compte par adresse, comme avant", async () => {
    vi.stubEnv("CLAIRIERE_BILLET_SECRET", "")
    await fiches("203.0.113.7")
    expect(sujetEnvoye(appels[0])).toBeNull()
  })
})
