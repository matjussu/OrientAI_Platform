// @vitest-environment jsdom
/**
 * Décision 14333 de Matteo, question 14 : `CLAIRIERE_COMPTES` ferme les comptes par défaut, y compris si la variable est absente. Le code part sur `main` sans rien ouvrir.
 * Ces tests portent la logique. L'écran et le relais comparés à un vrai build de `main` : `verify/comptes-ferme.verif.mjs`.
 */
import { act, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn() }), usePathname: () => "/", notFound: () => { throw new Error("NEXT_NOT_FOUND") } }))

const OUVERT = process.env.NEXT_PUBLIC_CLAIRIERE_COMPTES
const fermer = () => delete process.env.NEXT_PUBLIC_CLAIRIERE_COMPTES

beforeEach(() => {
  vi.resetModules()
  fermer()
})
afterEach(() => {
  vi.unstubAllGlobals()
  delete process.env.CLAIRIERE_COMPTES
  if (OUVERT === undefined) fermer()
  else process.env.NEXT_PUBLIC_CLAIRIERE_COMPTES = OUVERT
})

describe("la variable", () => {
  it.each([[undefined], [""], ["off"], ["true"], ["1"], ["ON"], ["oui"], [" on"]])("%j : fermé", async (v) => {
    if (v === undefined) delete process.env.CLAIRIERE_COMPTES
    else process.env.CLAIRIERE_COMPTES = v
    const { default: config } = await import("../../../../next.config")
    expect(config.env?.NEXT_PUBLIC_CLAIRIERE_COMPTES).toBe("off")
  })

  it("seul « on » ouvre", async () => {
    process.env.CLAIRIERE_COMPTES = "on"
    const { default: config } = await import("../../../../next.config")
    expect(config.env?.NEXT_PUBLIC_CLAIRIERE_COMPTES).toBe("on")
    process.env.NEXT_PUBLIC_CLAIRIERE_COMPTES = "on"
    const { comptesOuverts } = await import("../interrupteur")
    expect(comptesOuverts()).toBe(true)
  })

  it("posée à la main sous son nom public, elle ne contourne pas la règle", async () => {
    process.env.NEXT_PUBLIC_CLAIRIERE_COMPTES = "on"
    const { default: config } = await import("../../../../next.config")
    expect(config.env?.NEXT_PUBLIC_CLAIRIERE_COMPTES).toBe("off")
  })

  it("fermé : les routes du parcours ne portent plus la politique de Stripe ; ouvert, si", async () => {
    const ferme = (await import("../../../../next.config")).default
    const sources = async (c: typeof ferme) => (await c.headers!()).map((h) => h.source)
    expect(await sources(ferme)).not.toContain("/connexion/:etape*")
    expect(await sources(ferme)).not.toContain("/fonts/atkinson-hyperlegible-next/:fichier*")
    vi.resetModules()
    process.env.CLAIRIERE_COMPTES = "on"
    const ouvert = (await import("../../../../next.config")).default
    expect(await sources(ouvert)).toContain("/connexion/:etape*")
  })
})

describe("le relais, fermé", () => {
  const appeler = async (methode: string, chemin: string, corps?: unknown) => {
    const { GET, POST } = await import("@/app/api/[[...route]]/route")
    const r = new Request(`http://front.test/api${chemin}`, { method: methode, headers: { "content-type": "application/json" }, body: corps ? JSON.stringify(corps) : undefined })
    return methode === "GET" ? GET(r) : POST(r)
  }

  it.each([["GET", "/v1/moi"], ["GET", "/auth/get-session"], ["POST", "/v1/moteur/avis"], ["GET", "/v1/taches/quotidienne"], ["GET", "/v1/conversations"], ["POST", "/v1/paiement/session"], ["GET", "/dev/courriels"], ["GET", "/v1/rappels/desinscription"], ["POST", "/v1/rappels/desinscription"]])("%s %s : 404", async (m, c) => {
    expect((await appeler(m, c, m === "POST" ? {} : undefined)).status).toBe(404)
  })

  it("une base posée n'y change rien : billet de L1, et aucun appel à la base", async () => {
    // Un port fermé : le moindre accès à la base mènerait au mode `pause`, pas à `gratuit` en `complet`.
    process.env.DATABASE_URL = "postgres://x:x@localhost:1/rien"
    process.env.CLAIRIERE_BILLET_SECRET = "secret-de-test-billet"
    process.env.CLAIRIERE_SUJET_SECRET = "secret-de-test-sujet"
    const { reserverTour } = await import("../compteur")
    const r = await reserverTour(new Headers({ "x-vercel-forwarded-for": "1.2.3.4" }), "tour-cle-00000001", "conversation-de-test-01")
    expect(r).toMatchObject({ refus: false, classe: "gratuit", mode: "complet", suivi: false, identite: null })
    delete process.env.DATABASE_URL
  })

  it("témoin : ouvert, la même base injoignable mène bien au mode `pause` et la route répond", async () => {
    process.env.NEXT_PUBLIC_CLAIRIERE_COMPTES = "on"
    process.env.DATABASE_URL = "postgres://x:x@localhost:1/rien"
    process.env.CLAIRIERE_BILLET_SECRET = "secret-de-test-billet"
    process.env.CLAIRIERE_SUJET_SECRET = "secret-de-test-sujet"
    process.env.BETTER_AUTH_SECRET = "secret-de-test-better-auth-au-moins-32-octets"
    process.env.BETTER_AUTH_URL = "http://front.test"
    const err = vi.spyOn(console, "error").mockImplementation(() => {})
    const { reserverTour } = await import("../compteur")
    const r = await reserverTour(new Headers({ "x-vercel-forwarded-for": "1.2.3.4" }), "tour-cle-00000002", "conversation-de-test-01")
    expect(r).toMatchObject({ refus: false, mode: "pause", motif: "indisponible" })
    expect((await appeler("POST", "/v1/moteur/avis", {})).status).not.toBe(404)
    err.mockRestore()
    delete process.env.DATABASE_URL
  }, 30_000)
})

describe("le navigateur, fermé", () => {
  it("les droits ne partent pas : aucun appel à /moi", async () => {
    const f = vi.fn(async () => new Response("{}"))
    vi.stubGlobal("fetch", f)
    const { DroitsProvider, useDroits } = await import("@/contexts/droits-context")
    function T() {
      const { moi, rafraichir } = useDroits()
      return <button onClick={rafraichir}>{moi ? "connu" : "inconnu"}</button>
    }
    render(<DroitsProvider><T /></DroitsProvider>)
    await act(async () => {})
    act(() => screen.getByRole("button").click())
    await act(async () => {})
    expect(f).not.toHaveBeenCalled()
    expect(screen.getByRole("button").textContent).toBe("inconnu")
  })

  it("l'historique ne parle pas au serveur, et un appareil marqué n'est pas effacé", async () => {
    const f = vi.fn(async () => new Response(JSON.stringify({ connecte: false })))
    vi.stubGlobal("fetch", f)
    localStorage.setItem("orientai_compte_marque_v1", "compte-a")
    localStorage.setItem("orientai_history_v2", JSON.stringify({ version: 2, conversations: [] }))
    const { ConversationsProvider } = await import("@/contexts/conversations-context")
    render(<ConversationsProvider><i /></ConversationsProvider>)
    await act(async () => {})
    expect(f).not.toHaveBeenCalled()
    expect(localStorage.getItem("orientai_compte_marque_v1")).toBe("compte-a")
    localStorage.clear()
  })

  it("témoin : ouvert, les deux appels partent", async () => {
    process.env.NEXT_PUBLIC_CLAIRIERE_COMPTES = "on"
    const f = vi.fn<(url: string) => Promise<Response>>(async () => new Response(JSON.stringify({ connecte: false })))
    vi.stubGlobal("fetch", f)
    const { DroitsProvider } = await import("@/contexts/droits-context")
    const { ConversationsProvider } = await import("@/contexts/conversations-context")
    render(<ConversationsProvider><DroitsProvider><i /></DroitsProvider></ConversationsProvider>)
    await act(async () => {})
    expect(f.mock.calls.filter(([u]) => String(u).endsWith("/moi")).length).toBe(2)
  })

  it("les pages : fermé, 404 ; /rendez-vous garde sa page", async () => {
    const compte = (await import("@/app/compte/page")).default
    expect(() => compte()).toThrow("NEXT_NOT_FOUND")
    const parcours = (await import("@/app/(parcours)/layout")).default
    expect(() => parcours({ children: null })).toThrow("NEXT_NOT_FOUND")
    const rdv = await import("@/app/rendez-vous/page")
    // La page lit ?style=recent3 (maquette V3, ordre 2026-11-06-1826) : elle est asynchrone ; sans paramètre, la page de main.
    expect(String(((await rdv.default({ searchParams: Promise.resolve({}) })) as { type: { name: string } }).type.name)).toBe("RendezVous")
    expect(rdv.metadata.description).toBe("Vingt minutes en visio avec l'équipe de Clairière.")
  })
})
