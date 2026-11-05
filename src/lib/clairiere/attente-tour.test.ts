/**
 * B365 : arrêter puis renvoyer. Le 409 ne doit jamais atteindre l'élève avant le plafond.
 *
 * Levier de falsification : CLAIRIERE_SABOTAGE=reprise fait attendre un autre code que celui du moteur (le 409 redevient une
 * erreur sèche) ; les tests marqués doivent rougir.
 */
import { describe, expect, it, vi } from "vitest"

import type { StreamEvent } from "@/lib/api/schemas"

import { CODE_OCCUPEE, fluxAvecReprise, pause, REPRISE_PAS_MS, REPRISE_PLAFOND_MS } from "./attente-tour"

const code = process.env.CLAIRIERE_SABOTAGE === "reprise" ? "AUTRE_CODE" : undefined

const occupee: StreamEvent = { type: "error", error: "occupée", code: CODE_OCCUPEE, request_id: "r" }
const tour: StreamEvent[] = [
  { type: "etape", texte: "je cherche", n: 1 },
  { type: "token", content: "Réponse." },
]

/** Doublure du flux : chaque appel rejoue le scénario suivant ; le dernier se répète. */
function scenario(...flux: StreamEvent[][]) {
  let i = 0
  const lancer = vi.fn(async function* () {
    yield* flux[Math.min(i++, flux.length - 1)]
  })
  return lancer
}

async function jouer(lancer: () => AsyncIterable<StreamEvent>, extra: { plafondMs?: number; pasMs?: number } = {}) {
  let t = 0
  const reprises: boolean[] = []
  const pauses: number[] = []
  const recu: StreamEvent[] = []
  for await (const e of fluxAvecReprise(lancer, {
    surReprise: (v) => reprises.push(v),
    maintenant: () => t,
    attendre: async (ms) => {
      pauses.push(ms)
      t += ms
    },
    code,
    ...extra,
  }))
    recu.push(e)
  return { recu, reprises, pauses, duree: t }
}

describe("fluxAvecReprise", () => {
  it("sans verrou : le tour passe tel quel, aucune attente", async () => {
    const lancer = scenario(tour)
    const { recu, reprises, pauses } = await jouer(lancer)
    expect(recu).toEqual(tour)
    expect(lancer).toHaveBeenCalledTimes(1)
    expect(reprises).toEqual([])
    expect(pauses).toEqual([])
  })

  it("levier : 409 puis verrou libéré, le tour part seul et l'élève ne voit pas le 409", async () => {
    const lancer = scenario([occupee], [occupee], tour)
    const { recu, reprises, pauses } = await jouer(lancer)
    expect(recu).toEqual(tour)
    expect(lancer).toHaveBeenCalledTimes(3)
    expect(reprises).toEqual([true, false])
    expect(pauses).toEqual([REPRISE_PAS_MS, REPRISE_PAS_MS])
  })

  it("levier : au plafond, le 409 ressort une seule fois comme une erreur ordinaire, et les tentatives s'arrêtent", async () => {
    const lancer = scenario([occupee])
    const { recu, reprises, duree } = await jouer(lancer)
    expect(recu).toEqual([occupee])
    expect(reprises).toEqual([true, false])
    expect(duree).toBeGreaterThanOrEqual(REPRISE_PLAFOND_MS)
    expect(lancer).toHaveBeenCalledTimes(Math.ceil(REPRISE_PLAFOND_MS / REPRISE_PAS_MS) + 1)
  })

  it("levier : les tentatives respectent le quota du moteur (10 par minute, server.py)", async () => {
    const parMinute = 60_000 / REPRISE_PAS_MS
    expect(parMinute).toBeLessThanOrEqual(5)
    const lancer = scenario([occupee], tour)
    const { pauses } = await jouer(lancer)
    expect(pauses).toEqual([REPRISE_PAS_MS])
  })

  it("une autre erreur du moteur n'est jamais retentée", async () => {
    const panne: StreamEvent = { type: "error", error: "panne", code: "MODELE_EN_PANNE" }
    const lancer = scenario([panne])
    const { recu, pauses } = await jouer(lancer)
    expect(recu).toEqual([panne])
    expect(lancer).toHaveBeenCalledTimes(1)
    expect(pauses).toEqual([])
  })

  it("l'élève arrête pendant l'attente : AbortError, et aucune nouvelle tentative", async () => {
    const lancer = scenario([occupee], tour)
    const c = new AbortController()
    const reprises: boolean[] = []
    const jeu = (async () => {
      const recu: StreamEvent[] = []
      for await (const e of fluxAvecReprise(lancer, { signal: c.signal, surReprise: (v) => reprises.push(v), pasMs: 60_000, code: CODE_OCCUPEE })) recu.push(e)
      return recu
    })()
    await vi.waitFor(() => expect(reprises).toEqual([true]))
    c.abort()
    await expect(jeu).rejects.toMatchObject({ name: "AbortError" })
    expect(lancer).toHaveBeenCalledTimes(1)
  })
})

describe("pause", () => {
  it("déjà arrêtée : rejette tout de suite", async () => {
    const c = new AbortController()
    c.abort()
    await expect(pause(60_000, c.signal)).rejects.toMatchObject({ name: "AbortError" })
  })
})

describe("verrou de compte (docs/comptes/CONTRACT.md, 2.3)", () => {
  it("COMPTE_OCCUPE attend et relance comme CONVERSATION_OCCUPEE", async () => {
    const done: StreamEvent = { type: "done", latency_ms: 1 }
    const reponses: StreamEvent[][] = [[{ type: "error", error: "occupé", code: "COMPTE_OCCUPE" }], [done]]
    let appels = 0
    const recu: StreamEvent[] = []
    for await (const e of fluxAvecReprise(
      async function* () {
        yield* reponses[appels++]
      },
      { surReprise: () => {}, attendre: async () => {} },
    )) recu.push(e)
    expect(appels).toBe(2)
    expect(recu).toEqual([done])
  })
})
