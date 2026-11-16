// @vitest-environment node
/**
 * Relais de la reprise et de l'arrêt (contrat docs/reponse-retrouvee/CONTRACT.md, 6), comptes fermés : le moteur est doublé par `fetch`.
 * Ce qui est vérifié : le billet porte l'usage de la route et le tour_id dérivé de l'identité de l'appel ; les codes du moteur passent ;
 * reprise fermée, rien ne part.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { entreeAdresse, sujetDe, tourIdDe } from "@/lib/comptes/billet"
import * as compteur from "@/lib/comptes/compteur"

import { relaisArret, relaisReprise } from "../relais"

// La règle 6.1 et la note du texte livré sont espionnées : ce fichier vérifie QUAND le relais les appelle (reprise.test.ts vérifie ce qu'elles font).
vi.mock("@/lib/comptes/compteur", async (original) => {
  const vrai = await original<typeof import("@/lib/comptes/compteur")>()
  return { ...vrai, solderIntrouvable: vi.fn(async () => ({ issue: "rien", compte: null })), noterTexteLivre: vi.fn(async () => {}), questionCompte: vi.fn(async () => null) }
})

const CID = "0b6f4c1e-5d2a-4e7b-9f3c-2a1d8e6b7c90"
const CLE = "cleDeReprise0001"
const demande = (corps: unknown, adresse = "203.0.113.7") =>
  new Request("http://site.test/api/v1/ask/reprise", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": adresse }, body: JSON.stringify(corps) })
const charge = (billet: string) => JSON.parse(Buffer.from(billet.split(".")[1], "base64url").toString("utf8"))

let appels: { url: string; entetes: Headers; corps: string }[]
let reponse: () => Response
beforeEach(() => {
  vi.mocked(compteur.solderIntrouvable).mockClear()
  vi.mocked(compteur.noterTexteLivre).mockClear()
  appels = []
  reponse = () => new Response("data: {}\n\n", { status: 200, headers: { "content-type": "text/event-stream" } })
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    appels.push({ url, entetes: new Headers(init.headers), corps: String(init.body) })
    return reponse()
  })
  process.env.NEXT_PUBLIC_CLAIRIERE_REPRISE = "on"
  process.env.NEXT_PUBLIC_CLAIRIERE_COMPTES = "off"
  process.env.ORIENTIA_API_URL = "http://moteur.test"
  process.env.CLAIRIERE_BILLET_SECRET = "secret-billet"
  process.env.CLAIRIERE_SUJET_SECRET = "secret-sujet"
})
afterEach(() => {
  vi.unstubAllGlobals()
  for (const v of ["NEXT_PUBLIC_CLAIRIERE_REPRISE", "NEXT_PUBLIC_CLAIRIERE_COMPTES", "ORIENTIA_API_URL", "CLAIRIERE_BILLET_SECRET", "CLAIRIERE_SUJET_SECRET"]) delete process.env[v]
})

describe("relais de la reprise", () => {
  it("signe un billet `reprise` du tour de CETTE identité, et passe le flux du moteur", async () => {
    const r = await relaisReprise(demande({ conversation_id: CID, tour_cle: CLE }))
    expect(r.status).toBe(200)
    expect(r.headers.get("content-type")).toBe("text/event-stream")
    expect(appels).toHaveLength(1)
    expect(appels[0].url).toBe("http://moteur.test/v2/answer/reprise")
    const c = charge(appels[0].entetes.get("x-clairiere-billet")!)
    const sujet = sujetDe(entreeAdresse(new Headers({ "x-forwarded-for": "203.0.113.7" })), "secret-sujet")
    expect(c.usage).toBe("reprise")
    expect(c.tour_id).toBe(tourIdDe(sujet, CLE, "secret-sujet"))
    expect(c.cid).toBe(CID)
    expect(JSON.parse(appels[0].corps)).toEqual({ conversation_id: CID })
  })

  it("une autre identité, même clé : un autre tour_id (une clé volée ne sert à rien)", async () => {
    await relaisReprise(demande({ conversation_id: CID, tour_cle: CLE }, "198.51.100.9"))
    await relaisReprise(demande({ conversation_id: CID, tour_cle: CLE }))
    const [a, b] = appels.map((x) => charge(x.entetes.get("x-clairiere-billet")!).tour_id)
    expect(a).not.toBe(b)
  })

  it.each(["TOUR_INCONNU", "REPRISE_COUPEE"])("404 %s du moteur : 404 avec le même code", async (code) => {
    reponse = () => new Response(JSON.stringify({ code, error: "x" }), { status: 404 })
    const r = await relaisReprise(demande({ conversation_id: CID, tour_cle: CLE }))
    expect(r.status).toBe(404)
    expect((await r.json()).code).toBe(code)
  })

  it("TOUR_ARRETE du moteur : 404 TOUR_ARRETE, la règle 6.1 n'est jamais appelée (scénario B de la relecture du 16/11)", async () => {
    reponse = () => new Response(JSON.stringify({ code: "TOUR_ARRETE", error: "x" }), { status: 404 })
    const r = await relaisReprise(demande({ conversation_id: CID, tour_cle: CLE }))
    expect(r.status).toBe(404)
    expect((await r.json()).code).toBe("TOUR_ARRETE")
    expect(compteur.solderIntrouvable).not.toHaveBeenCalled()
  })

  it("TOUR_INCONNU : la règle 6.1 est appelée avec LA conversation de la demande", async () => {
    reponse = () => new Response(JSON.stringify({ code: "TOUR_INCONNU", error: "x" }), { status: 404 })
    await relaisReprise(demande({ conversation_id: CID, tour_cle: CLE }))
    expect(compteur.solderIntrouvable).toHaveBeenCalledWith(expect.any(String), CID)
  })

  it("tour encore réservé : 409 TOUR_EN_PREPARATION, à refaire (scénario A)", async () => {
    vi.mocked(compteur.solderIntrouvable).mockResolvedValueOnce({ issue: "en_preparation", compte: null })
    reponse = () => new Response(JSON.stringify({ code: "TOUR_INCONNU", error: "x" }), { status: 404 })
    const r = await relaisReprise(demande({ conversation_id: CID, tour_cle: CLE }))
    expect(r.status).toBe(409)
    expect((await r.json()).code).toBe("TOUR_EN_PREPARATION")
  })

  it("`compte` passe au navigateur : la ligne ne dit « ne compte pas » que si c'est vrai (constat 5)", async () => {
    vi.mocked(compteur.solderIntrouvable).mockResolvedValueOnce({ issue: "rendue", compte: false })
    reponse = () => new Response(JSON.stringify({ code: "TOUR_INCONNU", error: "x" }), { status: 404 })
    expect((await (await relaisReprise(demande({ conversation_id: CID, tour_cle: CLE }))).json()).compte).toBe(false)
  })

  it("billet refusé par le moteur (401) : 404 REPRISE_COUPEE, plus de relance sans fin", async () => {
    reponse = () => new Response(JSON.stringify({ code: "BILLET_INVALIDE", error: "x" }), { status: 401 })
    const r = await relaisReprise(demande({ conversation_id: CID, tour_cle: CLE }))
    expect(r.status).toBe(404)
    expect((await r.json()).code).toBe("REPRISE_COUPEE")
  })

  it("la trame du texte passée par la reprise est notée une fois, même coupée entre deux morceaux (« jamais rendue si lue »)", async () => {
    const morceaux = ['data: {"type": "etape", "texte": "x"}\n\ndata: {"type": "to', 'ken", "content": "Réponse."}\n\n', 'data: {"type": "token", "content": "bis"}\n\ndata: {"type": "done", "latency_ms": 1}\n\n']
    reponse = () => new Response(new ReadableStream({ start(c) { for (const m of morceaux) c.enqueue(new TextEncoder().encode(m)); c.close() } }), { status: 200 })
    const r = await relaisReprise(demande({ conversation_id: CID, tour_cle: CLE }))
    expect(await r.text()).toBe(morceaux.join(""))
    expect(compteur.noterTexteLivre).toHaveBeenCalledTimes(1)
  })

  it("témoin : sans trame de texte, rien n'est noté", async () => {
    reponse = () => new Response('data: {"type": "etape", "texte": "x"}\n\n', { status: 200 })
    await (await relaisReprise(demande({ conversation_id: CID, tour_cle: CLE }))).text()
    expect(compteur.noterTexteLivre).not.toHaveBeenCalled()
  })

  it("moteur injoignable ou en redémarrage : 502, à refaire plus tard", async () => {
    reponse = () => new Response("", { status: 503 })
    const r = await relaisReprise(demande({ conversation_id: CID, tour_cle: CLE }))
    expect(r.status).toBe(502)
    expect((await r.json()).code).toBe("ORIENTIA_UNAVAILABLE")
  })

  it("reprise fermée : 404 REPRISE_COUPEE, rien ne part au moteur", async () => {
    process.env.NEXT_PUBLIC_CLAIRIERE_REPRISE = "off"
    const r = await relaisReprise(demande({ conversation_id: CID, tour_cle: CLE }))
    expect(r.status).toBe(404)
    expect((await r.json()).code).toBe("REPRISE_COUPEE")
    expect(appels).toHaveLength(0)
  })

  it("demande invalide : 400, rien ne part", async () => {
    const r = await relaisReprise(demande({ conversation_id: CID, tour_cle: "clé avec espace" }))
    expect(r.status).toBe(400)
    expect(appels).toHaveLength(0)
  })
})

describe("relais de l'arrêt", () => {
  it("signe un billet `arret` et rend 204, que le moteur réponde ou non", async () => {
    reponse = () => new Response(null, { status: 204 })
    expect((await relaisArret(demande({ conversation_id: CID, tour_cle: CLE }))).status).toBe(204)
    expect(appels[0].url).toBe("http://moteur.test/v2/answer/arret")
    expect(charge(appels[0].entetes.get("x-clairiere-billet")!).usage).toBe("arret")
    reponse = () => new Response("", { status: 500 })
    expect((await relaisArret(demande({ conversation_id: CID, tour_cle: CLE }))).status).toBe(204)
  })
})
