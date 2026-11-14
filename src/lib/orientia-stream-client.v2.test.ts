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
import { BlocSchema, FormationBlocSchema, type Formations } from "@/lib/api/forme-schemas"
import { StreamEventSchema, type StreamEvent } from "@/lib/api/schemas"

// sha256 de docs/prod/vecteurs_sse_v2.json dans OrientIA (branche feat/memoire-eleve, dfb258ef du 14/11 : version v2w, champ
// `aide` dans `done` ; avant, feat/domaines-m2 du 03/10, contrat d'interface v1.3, V17). La copie avait 5 changements de
// retard (v2r, v2s, v2t, v2v, v2w). Si le back change ses vecteurs, recopier le fichier ET mettre à jour cette valeur :
// une copie qui diverge fait rougir ce test (vu rougir le 14/11 sur l'ancienne valeur).
const SHA_VECTEURS_BACK = "e558fc2c93e0bf08e8166288b6c5d796c841e4e41d69e6f225898fa8cec83781"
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

// ─────────────────────────── Lot B « forme » : contrat d'interface v1.1 ───────────────────────────

function corps(v: Vecteur): Record<string, unknown>[] {
  return (v.flux ?? []).filter((t) => t.startsWith("data: ")).map((t) => JSON.parse(t.slice(6)))
}

describe("vecteurs SSE v1.1 (lot B) : client", () => {
  for (const id of ["V12", "V13", "V14"]) {
    it(`${id} : chaque trame passe le schéma, dans l'ordre du back`, async () => {
      const v = VECTEURS[id]
      const evenements = await collecter(fetchFlux(v.flux ?? []))
      expect(evenements.map((e) => e.type)).toEqual(typesAttendus(v))
    })
  }

  it("V12 : la trame formations porte 1 bloc liste de 3, done porte verification", async () => {
    const evenements = await collecter(fetchFlux(VECTEURS.V12.flux ?? []))
    const f = evenements.find((e) => e.type === "formations")
    expect(f && f.type === "formations" && f.blocs.map((b) => [b.plateforme, b.forme, b.formations.length])).toEqual([
      ["parcoursup", "liste", 3],
    ])
    const fin = evenements.find((e) => e.type === "done")
    expect(fin && fin.type === "done" && fin.verification?.fiches).toBe(3)
  })

  it("V14 : etape_fin dit l'erreur, verification.ouvrir vaut true", async () => {
    const evenements = await collecter(fetchFlux(VECTEURS.V14.flux ?? []))
    const erreur = evenements.find((e) => e.type === "etape_fin" && e.erreur)
    expect(erreur && erreur.type === "etape_fin" && erreur.texte).toBe("recherche refusee, je la reformule")
    const fin = evenements.find((e) => e.type === "done")
    expect(fin && fin.type === "done" && fin.verification?.ouvrir).toBe(true)
  })
})

/** Schéma du front de prod d'AVANT le lot B, reconstruit : sans `etape_fin` ni `formations`, `done` sans `verification`. */
function schemaAvantLotB(doneStrict = false) {
  const garde = StreamEventSchema.options.filter(
    (o) => !["etape_fin", "formations", "done"].includes(o.shape.type.value as string),
  )
  const done = z.object({ type: z.literal("done"), latency_ms: z.number().nonnegative() })
  const options = [...garde, doneStrict ? done.strict() : done]
  return z.discriminatedUnion("type", options as unknown as [typeof options[number], ...typeof options])
}

function acceptees(schema: z.ZodTypeAny, v: Vecteur): string[] {
  return corps(v)
    .filter((p) => schema.safeParse(p).success)
    .map((p) => p.type as string)
}

describe("V15 : le flux v1.1 contre le client de prod inchangé (bascule back réversible)", () => {
  it("le client d'avant saute etape_fin et formations, lit la réponse et finit sur done", () => {
    const ok = acceptees(schemaAvantLotB(), VECTEURS.V15)
    expect(ok).toEqual(["etape", "etape", "sources", "token", "done"])
    const token = corps(VECTEURS.V15).find((p) => p.type === "token") as { content: string }
    expect(token.content.length).toBeGreaterThan(0)
    expect(token.content).not.toContain("[[")
  })

  it("levier schema_done_strict : un done .strict() serait sauté, le flux ne finirait jamais (le test sait rougir)", () => {
    expect(acceptees(schemaAvantLotB(true), VECTEURS.V15)).not.toContain("done")
  })
})

// ─────────────────────────── Lot du panneau : contrat d'interface v1.2 ───────────────────────────

/** Schéma du client de prod du lot B (dpl_7F7x4S81), reconstruit : `FormationBlocSchema` sans les trois clés v1.2,
 * en passthrough comme il l'était. `strict` est le levier de G-P7 (OrientIA docs/panneau/CONTRAT-panneau.md, 7). */
function schemaLotB(strict = false) {
  const bloc = FormationBlocSchema.omit({ type: true, type_libelle: true, domaine: true })
  const formation = strict ? bloc.strict() : bloc
  const formations = z
    .object({
      type: z.literal("formations"),
      blocs: z.array(BlocSchema.extend({ formations: z.array(formation).min(1) })).min(1),
      tableaux_remplaces: z.array(z.number().int().nonnegative()),
    })
    .passthrough()
  const garde = StreamEventSchema.options.filter((o) => o.shape.type.value !== "formations")
  const options = [...garde, formations]
  return z.discriminatedUnion("type", options as unknown as [typeof options[number], ...typeof options])
}

describe("V16 : le flux v1.2 contre le client de prod du lot B (le back du panneau se déploie seul)", () => {
  it("V16 porte bien les clés v1.2 (sinon le test ne prouverait rien)", () => {
    const f = corps(VECTEURS.V16).find((p) => p.type === "formations") as Formations
    expect(f.blocs[0].formations.every((x) => x.type && x.type_libelle && x.domaine)).toBe(true)
  })

  it("le client du lot B lit toutes les trames, formations comprise, et finit sur done", () => {
    const ok = acceptees(schemaLotB(), VECTEURS.V16)
    expect(ok).toEqual(corps(VECTEURS.V16).map((p) => p.type))
    expect(ok).toContain("formations")
    expect(ok.at(-1)).toBe("done")
  })

  it("levier G-P7 : un FormationBlocSchema .strict() sauterait la trame formations (le test sait rougir)", () => {
    expect(acceptees(schemaLotB(true), VECTEURS.V16)).not.toContain("formations")
  })
})

/** Schéma du client de prod du lot du panneau (avant M2) : `FormationBlocSchema` sans le bloc `domaines`, en
 * passthrough comme il l'est. `strict` est le levier de la garantie 17.2 du contrat du panneau. */
function schemaPanneau(strict = false) {
  const bloc = FormationBlocSchema.omit({ domaines: true })
  const formation = strict ? bloc.strict() : bloc
  const formations = z
    .object({
      type: z.literal("formations"),
      blocs: z.array(BlocSchema.extend({ formations: z.array(formation).min(1) })).min(1),
      tableaux_remplaces: z.array(z.number().int().nonnegative()),
    })
    .passthrough()
  const garde = StreamEventSchema.options.filter((o) => o.shape.type.value !== "formations")
  const options = [...garde, formations]
  return z.discriminatedUnion("type", options as unknown as [typeof options[number], ...typeof options])
}

describe("V17 : le flux v1.3 (bloc domaines) contre le client de prod du lot du panneau (le back de M2 se déploie seul)", () => {
  it("V17 porte bien le bloc sur deux formations et l'omet sur la troisième (sinon le test ne prouverait rien)", () => {
    const f = corps(VECTEURS.V17).find((p) => p.type === "formations") as Formations
    expect(f.blocs[0].formations.map((x) => Boolean((x as { domaines?: unknown }).domaines))).toEqual([true, true, false])
  })

  it("le client de prod lit toutes les trames, formations comprise, et finit sur done", () => {
    const ok = acceptees(schemaPanneau(), VECTEURS.V17)
    expect(ok).toEqual(corps(VECTEURS.V17).map((p) => p.type))
    expect(ok).toContain("formations")
    expect(ok.at(-1)).toBe("done")
  })

  it("levier : un FormationBlocSchema .strict() sauterait la trame formations (le test sait rougir)", () => {
    expect(acceptees(schemaPanneau(true), VECTEURS.V17)).not.toContain("formations")
  })
})

describe("trames réelles du palier 0 (v2f, rejouées par la route du back) : schéma du front", () => {
  const tours = readFileSync(join(__dirname, "api/__fixtures__/trames_palier0_v2f.jsonl"), "utf-8")
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l) as { id: string; turn: number; trames: Record<string, unknown>[] })

  it("9 tours, aucune trame rejetée, aucun marqueur dans un token", () => {
    expect(tours).toHaveLength(9)
    for (const t of tours) {
      for (const trame of t.trames) {
        const r = StreamEventSchema.safeParse(trame)
        expect(r.success, `${t.id}.${t.turn} ${String(trame.type)} : ${r.success ? "" : r.error.message}`).toBe(true)
      }
      const token = t.trames.find((x) => x.type === "token") as { content: string }
      expect(token.content).not.toMatch(/\[\[(psup|psup_app|mm):/)
    }
  })

  it("le compte à côté du témoin : 8 trames formations validées, et une trame abîmée est bien rejetée", () => {
    const formations = tours.flatMap((t) => t.trames.filter((x) => x.type === "formations"))
    expect(formations.filter((f) => StreamEventSchema.safeParse(f).success)).toHaveLength(8)
    expect(StreamEventSchema.safeParse({ ...formations[0], blocs: [] }).success).toBe(false)
    expect(StreamEventSchema.safeParse({ ...formations[0], tableaux_remplaces: undefined }).success).toBe(false)
  })
})

