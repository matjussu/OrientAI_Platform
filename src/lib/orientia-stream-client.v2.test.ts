/**
 * Client SSE contre les vecteurs du backend v2 (OrientIA docs/prod/vecteurs_sse_v2.json, copiés dans
 * `src/lib/api/__fixtures__/`). Le même fichier est rejoué côté back (OrientIA tests/api/test_v2_route.py).
 * Ordre 2026-09-28-1525, lot 2.
 */
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, it } from "vitest"
import { z } from "zod"

import { askOrientiaStream } from "./orientia-stream-client"
import { StreamEventSchema, type StreamEvent } from "@/lib/api/schemas"

// sha256 de docs/prod/vecteurs_sse_v2.json dans OrientIA (branche feat/prod-v2-route, 28/09). Si le back change ses
// vecteurs, recopier le fichier ET mettre à jour cette valeur : une copie qui diverge fait rougir ce test.
const SHA_VECTEURS_BACK = "e048dfb36997d0f3ca0d65b38acc89967a8c5b91d214e4519149b576abc829bc"
const CHEMIN = join(__dirname, "api/__fixtures__/vecteurs_sse_v2.json")
const BRUT = readFileSync(CHEMIN)

interface Vecteur {
  id: string
  flux?: string[]
  http?: { statut: number; corps: unknown }
}
const VECTEURS: Record<string, Vecteur> = Object.fromEntries(
  (JSON.parse(BRUT.toString("utf-8")) as { vecteurs: Vecteur[] }).vecteurs.map((v) => [v.id, v]),
)

function fetchFlux(trames: string[]): typeof fetch {
  const corps = trames.map((t) => `${t}\n\n`).join("")
  return (async () =>
    new Response(new TextEncoder().encode(corps), {
      status: 200,
      headers: { "content-type": "text/event-stream" },
    })) as typeof fetch
}

function fetchHttp(statut: number, corps: unknown): typeof fetch {
  return (async () =>
    new Response(JSON.stringify(corps), {
      status: statut,
      headers: { "content-type": "application/json" },
    })) as typeof fetch
}

async function collecter(fetchImpl: typeof fetch, options: { timeoutMs?: number; signal?: AbortSignal } = {}) {
  const evenements: StreamEvent[] = []
  for await (const e of askOrientiaStream(
    { question: "Quelles licences a Lille ?", conversation_id: "0b6f4c1e-5d2a-4e7b-9f3c-2a1d8e6b7c90" },
    { endpointUrl: "/api/v1/ask/stream", fetchImpl, ...options },
  )) {
    evenements.push(e)
  }
  return evenements
}

function typesAttendus(v: Vecteur): string[] {
  return (v.flux ?? [])
    .filter((t) => t.startsWith("data: "))
    .map((t) => (JSON.parse(t.slice(6)) as { type: string }).type)
}

describe("vecteurs SSE v2 : copie fidèle", () => {
  it("la copie est celle du back (sha256)", () => {
    expect(createHash("sha256").update(BRUT).digest("hex")).toBe(SHA_VECTEURS_BACK)
  })
})

describe("vecteurs SSE v2 : client", () => {
  for (const id of ["V1", "V2", "V3", "V4", "V5", "V6", "V7"]) {
    it(`${id} : types et ordre des événements, keepalive ignorés`, async () => {
      const v = VECTEURS[id]
      const evenements = await collecter(fetchFlux(v.flux ?? []))
      expect(evenements.map((e) => e.type)).toEqual(typesAttendus(v))
    })
  }

  it("V4 : le texte du secours vide arrive intact", async () => {
    const v = VECTEURS.V4
    const evenements = await collecter(fetchFlux(v.flux ?? []))
    const token = evenements.find((e) => e.type === "token")
    expect(token && token.type === "token" && token.content).toBe(
      "Je n'ai pas pu terminer ma réponse à temps. Repose-moi la question, ou précise-la (une formation, une ville), et je reprends.",
    )
  })

  it("V11 : un type inconnu est ignoré, le reste passe", async () => {
    const evenements = await collecter(fetchFlux(VECTEURS.V11.flux ?? []))
    expect(evenements.map((e) => e.type)).toEqual(["sources", "token", "done"])
  })

  for (const [id, code] of [
    ["V8", "CONVERSATION_OCCUPEE"],
    ["V9", "V2_INDISPONIBLE"],
  ] as const) {
    it(`${id} : réponse HTTP ${code} convertie en événement error`, async () => {
      const v = VECTEURS[id]
      const evenements = await collecter(fetchHttp(v.http!.statut, v.http!.corps))
      expect(evenements).toHaveLength(1)
      expect(evenements[0]).toMatchObject({ type: "error", code })
    })
  }
})

describe("client v2 : délai", () => {
  const fetchQuiAttend = ((_url: string, init: RequestInit) =>
    new Promise<Response>((_, reject) => {
      init.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")))
    })) as unknown as typeof fetch

  it("à l'expiration, un événement ORIENTIA_TIMEOUT (et non un arrêt silencieux)", async () => {
    const evenements = await collecter(fetchQuiAttend, { timeoutMs: 30 })
    expect(evenements).toEqual([expect.objectContaining({ type: "error", code: "ORIENTIA_TIMEOUT" })])
  })

  it("un Stop de l'élève reste un arrêt (AbortError), pas une erreur affichée", async () => {
    const stop = new AbortController()
    setTimeout(() => stop.abort(), 10)
    await expect(collecter(fetchQuiAttend, { timeoutMs: 5_000, signal: stop.signal })).rejects.toMatchObject({
      name: "AbortError",
    })
  })
})

describe("réversibilité : un client sans `etape` lit quand même la v2", () => {
  it("V1 : seules les trames etape sont rejetées par l'ancien schéma, les autres passent", () => {
    // Schéma de prod d'avant ce lot, reconstruit en retirant `etape` : le client ignore une trame qui ne passe pas.
    const options = StreamEventSchema.options.filter((o) => o.shape.type.value !== "etape")
    const ancien = z.discriminatedUnion("type", options as unknown as [typeof options[number], ...typeof options])
    const resultats = (VECTEURS.V1.flux ?? [])
      .filter((t) => t.startsWith("data: "))
      .map((t) => JSON.parse(t.slice(6)) as { type: string })
      .map((p) => ({ type: p.type, ok: ancien.safeParse(p).success }))
    expect(resultats.filter((r) => !r.ok).map((r) => r.type)).toEqual(["etape", "etape"])
    expect(resultats.filter((r) => r.ok).map((r) => r.type)).toEqual(["sources", "token", "done"])
  })
})
