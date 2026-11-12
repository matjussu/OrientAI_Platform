// @vitest-environment node
/**
 * L'avis v2 par la vraie route, sur un vrai PostgreSQL (amendement F, O2 ; ordre 2026-11-12-1325). Avant ce lot, `v: z.literal(1)` refusait
 * un v2 en 400 : le moteur réessaie, perd l'avis, et le tour est soldé en panne au bout de 10 minutes (mesure de Claudette 2, 12/11). Garanties :
 * un v2 solde exactement comme un v1, ses champs de comptage illisibles n'y changent rien, un v 3 reste refusé. Seul le moteur est doublé.
 */
import { createHmac } from "node:crypto"

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import { oublierAuth } from "../auth"
import { base } from "../base"
import { creerBaseDeTest, monterEnv } from "./base-test"
import { appeler, inscrire } from "./parcours"

let supprimer: () => Promise<void>
let url: string
let suivant = 0
beforeAll(async () => {
  const b = await creerBaseDeTest()
  supprimer = b.supprimer
  url = b.url
}, 60_000)
afterAll(async () => supprimer())

let recus: string[] = []
beforeEach(() => {
  monterEnv(url)
  process.env.ORIENTIA_API_URL = "http://moteur.test"
  delete process.env.ORIENTIA_API_KEY
  recus = []
  vi.spyOn(console, "error").mockImplementation(() => {})
  vi.spyOn(console, "info").mockImplementation(() => {})
  const vrai = globalThis.fetch
  vi.stubGlobal("fetch", vi.fn(async (u: string, init: RequestInit) => {
    if (!String(u).startsWith("http://moteur.test")) return vrai(u, init)
    const billet = (init.headers as Record<string, string>)["x-clairiere-billet"]
    recus.push(JSON.parse(Buffer.from(billet.split(".")[1], "base64url").toString("utf8")).tour_id)
    return new Response('data: {"type":"done"}\n\n', { status: 200, headers: { "content-type": "text/event-stream" } })
  }))
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  oublierAuth()
})

const COMPTAGE = { theme: "choisir", sante_ecartee: false, outils: ["trouver_formation", "lire_fiche"], fiches_lues: 1, rien_trouve: false, reformulation: false }
async function poserQuestion(cookie: string) {
  const r = await appeler("POST", "/v1/ask/stream", { question: "Quelles licences à Lille ?", conversation_id: "conversation-avis-v2-01", tour_cle: `tour-cle-${++suivant}-000` }, cookie)
  await r.brut.text()
  return recus.at(-1)!
}
async function avis(champs: Record<string, unknown>) {
  const corps = JSON.stringify({ sujet: null, fin: "normale", court_circuit: false, erreur: null, secours: "aucun", sensible: false, texte_envoye: true, cout_usd: 0.2, version: "v2v", latence_s: 1, ...champs })
  const t = Math.floor(Date.now() / 1000)
  const sig = createHmac("sha256", "secret-de-test-avis").update(`${t}.${corps}`).digest("hex")
  const { POST } = await import("@/app/api/[[...route]]/route")
  const r = await POST(new Request("http://front.test/api/v1/moteur/avis", { method: "POST", headers: { "content-type": "application/json", "x-clairiere-avis": `t=${t},v1=${sig}` }, body: corps }))
  return { statut: r.status, corps: await r.json() }
}
const etat = async (tourId: string) => (await base().query("SELECT etat, commercial FROM tours WHERE tour_id = $1", [tourId])).rows[0]
const reste = async (cookie: string) => (await appeler("GET", "/v1/moi", undefined, cookie)).corps.reste

describe("avis v2 par la route", () => {
  it("un v1 solde comme avant (témoin)", async () => {
    const c = await inscrire()
    const tour = await poserQuestion(c.cookie)
    expect((await avis({ v: 1, tour_id: tour })).corps).toMatchObject({ ok: true, etat: "solde" })
    expect(await etat(tour)).toMatchObject({ etat: "solde", commercial: 1 })
    expect(await reste(c.cookie)).toBe(4)
  })

  it("un v2 solde exactement comme un v1", async () => {
    const c = await inscrire()
    const tour = await poserQuestion(c.cookie)
    const r = await avis({ v: 2, tour_id: tour, ...COMPTAGE })
    expect(r.statut).toBe(200)
    expect(r.corps).toMatchObject({ ok: true, etat: "solde" })
    expect(await etat(tour)).toMatchObject({ etat: "solde", commercial: 1 })
    expect(await reste(c.cookie)).toBe(4)
  })

  it("un v2 au thème illisible est soldé quand même : le comptage ne touche jamais à la facturation", async () => {
    const c = await inscrire()
    const tour = await poserQuestion(c.cookie)
    expect((await avis({ v: 2, tour_id: tour, ...COMPTAGE, theme: "sante", outils: ["Lire Fiche"] })).statut).toBe(200)
    expect(await etat(tour)).toMatchObject({ etat: "solde" })
  })

  it("un v 3 reste refusé, et le tour n'est pas soldé", async () => {
    const c = await inscrire()
    const tour = await poserQuestion(c.cookie)
    expect((await avis({ v: 3, tour_id: tour, ...COMPTAGE })).statut).toBe(400)
    expect((await etat(tour)).etat).not.toBe("solde")
  })

  it("un v2 sensible anonymise le tour comme un v1", async () => {
    const c = await inscrire()
    const tour = await poserQuestion(c.cookie)
    expect((await avis({ v: 2, tour_id: tour, ...COMPTAGE, sensible: true, theme: "hors_sujet", outils: [], fiches_lues: 0 })).statut).toBe(200)
    const { rows } = await base().query("SELECT compte_id, conversation_hache FROM tours WHERE tour_id = $1", [tour])
    expect(rows[0]).toEqual({ compte_id: null, conversation_hache: null })
  })
})
