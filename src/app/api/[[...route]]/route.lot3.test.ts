// @vitest-environment node
/**
 * Lot 3 (OrientIA, ordre 2026-10-01-1412) : le relais ne sert plus que le v2.
 * - POST /api/v1/ask (ancienne route synchrone du v1) rend 410 avec le message du backend ;
 * - POST /api/v1/ask/stream relaie toujours /v2/answer/stream, quelle que soit ORIENTIA_BACKEND_VERSION
 *   (la variable n'est plus lue), et annonce `x-orientia-backend: v2`.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { POST } from "./route"

const BACK = "http://back.test"
const MESSAGE_410 = "Le v1 est retiré depuis le 01/10/2026 ; la plateforme utilise /v2/answer/stream."

function poster(chemin: string, corps: unknown) {
  return POST(
    new Request(`http://front.test/api${chemin}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(corps),
    }),
  )
}

describe("relais du front après le retrait du v1", () => {
  const appels: { url: string; corps: unknown }[] = []

  beforeEach(() => {
    appels.length = 0
    vi.stubEnv("ORIENTIA_API_URL", BACK)
    vi.stubEnv("ORIENTIA_API_KEY", "")
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init: RequestInit) => {
        appels.push({ url, corps: JSON.parse(String(init.body)) })
        return new Response('data: {"type":"done"}\n\n', { status: 200, headers: { "content-type": "text/event-stream" } })
      }),
    )
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it("/api/v1/ask rend 410 avec le message du backend, sans appeler l'amont", async () => {
    for (const corps of [{ question: "Quelles licences à Lille ?" }, {}]) {
      const r = await poster("/v1/ask", corps)
      expect(r.status).toBe(410)
      const json = await r.json()
      expect(json.code).toBe("GONE")
      expect(json.error).toBe(MESSAGE_410)
    }
    expect(appels).toHaveLength(0)
  })

  it.each(["v1", "v2", ""])("/api/v1/ask/stream relaie /v2/answer/stream (ORIENTIA_BACKEND_VERSION=%j)", async (v) => {
    vi.stubEnv("ORIENTIA_BACKEND_VERSION", v)
    const r = await poster("/v1/ask/stream", { question: "Quelles licences à Lille ?", conversation_id: "conv-lot3-0001" })
    expect(r.status).toBe(200)
    expect(r.headers.get("x-orientia-backend")).toBe("v2")
    expect(appels.map((a) => a.url)).toEqual([`${BACK}/v2/answer/stream`])
    expect(appels[0].corps).toMatchObject({ question: "Quelles licences à Lille ?", conversation_id: "conv-lot3-0001" })
  })

  it("/api/v1/ask/stream sans identifiant de conversation : 400, sans appeler l'amont", async () => {
    const r = await poster("/v1/ask/stream", { question: "Quelles licences à Lille ?" })
    expect(r.status).toBe(400)
    expect((await r.json()).code).toBe("VALIDATION_ERROR")
    expect(appels).toHaveLength(0)
  })
})
