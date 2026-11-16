// @vitest-environment node
/**
 * Relais de la reprise et de l'arrêt (contrat docs/reponse-retrouvee/CONTRACT.md, 6), comptes fermés : le moteur est doublé par `fetch`.
 * Ce qui est vérifié : le billet porte l'usage de la route et le tour_id dérivé de l'identité de l'appel ; les codes du moteur passent ;
 * reprise fermée, rien ne part.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { entreeAdresse, sujetDe, tourIdDe } from "@/lib/comptes/billet"

import { relaisArret, relaisReprise } from "../relais"

const CID = "0b6f4c1e-5d2a-4e7b-9f3c-2a1d8e6b7c90"
const CLE = "cleDeReprise0001"
const demande = (corps: unknown, adresse = "203.0.113.7") =>
  new Request("http://site.test/api/v1/ask/reprise", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": adresse }, body: JSON.stringify(corps) })
const charge = (billet: string) => JSON.parse(Buffer.from(billet.split(".")[1], "base64url").toString("utf8"))

let appels: { url: string; entetes: Headers; corps: string }[]
let reponse: () => Response
beforeEach(() => {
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
