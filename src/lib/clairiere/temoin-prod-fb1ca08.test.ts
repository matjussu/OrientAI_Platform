/**
 * Témoin du moteur M1 (contrats Clairière C1 à C4) : le client de flux de la prod lit pareil un flux enrichi.
 *
 * Le client (src/lib/orientia-stream-client.ts) et forme-schemas.ts sont ceux de fb1ca08 : `git diff fb1ca08 -- <ces
 * fichiers>` ne change qu'un message d'erreur de délai (15/10). Le schéma `done` de schemas.ts a changé au lot 1
 * (passthrough) : le témoin repasse donc chaque `done` par le schéma de fb1ca08, recopié ci-dessous
 * (`git show fb1ca08:src/lib/api/schemas.ts`, l. 153-157), ce qui rend exactement ce que la prod garde. Chaque vecteur
 * SSE existant est rejoué deux fois, tel quel puis avec les clés que le moteur M1 ajoute à `done` (valeurs prises dans
 * les vecteurs des contrats, que le test du moteur rejoue de son côté) : les événements rendus doivent être égaux, une
 * fois retirées les trois listes de `verification`. Mesure du 15/10 : le schéma `verification` de la prod est en
 * `passthrough`, il garde ces listes dans l'événement (et donc dans l'historique local) ; aucun code de fb1ca08 ne lit
 * `fiches_lues`, `pages` ni `recherches_vides` (`git grep` vide). Toute autre différence fait rougir.
 *
 * Leviers : CLAIRIERE_SABOTAGE=temoin_existant (un champ existant modifié) doit rougir les vecteurs. Contrôle positif :
 * avec un schéma `done` strict (levier `strict`), le flux enrichi perd son `done` ; le témoin
 * saurait donc voir un client qui refuse les clés ajoutées.
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, it } from "vitest"
import { z } from "zod"

import { askOrientiaStream } from "@/lib/orientia-stream-client"
import { StreamEventSchema, type StreamEvent } from "@/lib/api/schemas"

const racine = join(__dirname, "../../..")
const lire = (chemin: string) => JSON.parse(readFileSync(join(racine, chemin), "utf8"))
const SSE = lire("src/lib/api/__fixtures__/vecteurs_sse_v2.json").vecteurs as { id: string; flux?: string[] }[]
const contrat = (nom: string) =>
  Object.fromEntries((lire(`docs/refonte-clairiere/contrats/vecteurs/${nom}`).vecteurs as { id: string }[]).map((v) => [v.id, v])) as unknown as Record<string, { trame: { done: Record<string, unknown> } }>

type Json = Record<string, unknown>
const CRISE = contrat("C1-crise.json")["C1-01"].trame.done.crise as Json
const AIDE = contrat("C2-aide.json")["C2-01"].trame.done.aide as Json
const VERIF = contrat("C4-verifie.json")["C4-02"].trame.done.verification as Json
const TOUR = contrat("C3-signalements.json")["C3-01"].trame.done.tour_id as string

/** Les clés de M1, toutes à la fois, sur chaque trame `done` (le pire cas pour un client qui refuserait l'inconnu). */
function enrichir(trame: string): string {
  if (!trame.startsWith("data: ")) return trame
  const t = JSON.parse(trame.slice(6))
  if (t.type !== "done") return trame
  // Levier CLAIRIERE_SABOTAGE=temoin_existant : l'enrichissement touche aussi un champ existant que le client LIT
  // (`verification.fiches`) ; le témoin doit rougir. (Mesure du 15/10 : un champ que le client ne garde pas, comme
  // `secours`, laisse le témoin vert : le schéma `done` de la prod ne retient que `latency_ms` et `verification`.)
  const fiches = process.env.CLAIRIERE_SABOTAGE === "temoin_existant" && t.verification ? { fiches: t.verification.fiches + 1 } : {}
  const verification = t.verification
    ? { ...t.verification, ...fiches, fiches_lues: VERIF.fiches_lues, pages: VERIF.pages, recherches_vides: VERIF.recherches_vides }
    : undefined
  const aide = t.aide ? { ...t.aide, titre: AIDE.titre, intro: AIDE.intro, numeros: AIDE.numeros, autour: AIDE.autour } : t.aide
  return `data: ${JSON.stringify({ ...t, ...(verification ? { verification } : {}), aide, tour_id: TOUR, crise: CRISE })}`
}

function fetchFlux(trames: string[]): typeof fetch {
  const corps = trames.map((t) => `${t}\n\n`).join("")
  return (async () => new Response(new TextEncoder().encode(corps), { status: 200, headers: { "content-type": "text/event-stream" } })) as typeof fetch
}

import { VerificationSchema } from "@/lib/api/forme-schemas"

const DONE_FB1CA08 = z.object({
  type: z.literal("done"),
  latency_ms: z.number().nonnegative(),
  verification: VerificationSchema.optional(),
})

async function evenements(trames: string[]): Promise<StreamEvent[]> {
  const out: StreamEvent[] = []
  for await (const e of askOrientiaStream(
    { question: "Quelles licences a Lille ?", conversation_id: "0b6f4c1e-5d2a-4e7b-9f3c-2a1d8e6b7c90" },
    { endpointUrl: "/api/v1/ask/stream", fetchImpl: fetchFlux(trames) },
  )) {
    // latency_ms : mesurée par le client à la réception, elle varie d'un passage à l'autre.
    out.push(e.type === "done" ? ({ ...DONE_FB1CA08.parse(e), latency_ms: 0 } as StreamEvent) : e)
  }
  return out
}

/** Retire les seules listes que garde le passthrough de `verification` (voir l'en-tête). */
function sansListes(e: StreamEvent): StreamEvent {
  if (e.type !== "done" || !e.verification) return e
  const reste: Record<string, unknown> = { ...e.verification }
  for (const k of ["fiches_lues", "pages", "recherches_vides"]) delete reste[k]
  return { ...e, verification: reste as typeof e.verification }
}

const flux = SSE.filter((v) => v.flux?.some((t) => t.includes('"type": "done"')))

describe("témoin M1 : le client de la prod (fb1ca08) lit pareil un done enrichi", () => {
  it("rejoue au moins les vecteurs qui ont un done (une preuve sur zéro vecteur échoue)", () => {
    expect(flux.length).toBeGreaterThanOrEqual(5)
  })

  for (const v of flux) {
    it(`${v.id} : mêmes événements, enrichi ou non`, async () => {
      const brut = await evenements(v.flux!)
      const enrichi = await evenements(v.flux!.map(enrichir))
      expect(v.flux!.map(enrichir)).not.toEqual(v.flux)
      expect(brut.some((e) => e.type === "done")).toBe(true)
      expect(enrichi.map(sansListes)).toEqual(brut)
    })
  }

  it("contrôle positif : un schéma done strict perd le done enrichi", () => {
    const strict = StreamEventSchema.options.map((o) => (o.shape.type.value === "done" ? (o as z.ZodObject).strict() : o))
    const schema = z.discriminatedUnion("type", strict as unknown as [z.ZodObject, ...z.ZodObject[]])
    const v = flux[0]
    const types = (trames: string[]) =>
      trames.filter((t) => t.startsWith("data: ")).map((t) => schema.safeParse(JSON.parse(t.slice(6)))).filter((r) => r.success).map((r) => (r.data as { type: string }).type)
    expect(types(v.flux!.map(enrichir))).not.toContain("done")
  })
})
