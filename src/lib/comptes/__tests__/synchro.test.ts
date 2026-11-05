// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest"

import { effacerTout } from "@/lib/clairiere/effacement"
import type { StoredConversation } from "@/lib/storage/conversations"

import { aEnvoyer, arrivee, CLE_EFFACEMENTS, CLE_LOCALES, CLE_MARQUE, effacerSurLeServeur, envoyerChangements, envoyerConversation, ESSAIS_ATTENTE_MS, fusionner, oublierEffacementsDuCompte, oublierSynchro, viderAvantDeconnexion } from "../synchro"

const conv = (id: string, maj = "2026-11-05T10:00:00.000Z", dernier: "user" | "assistant" = "assistant"): StoredConversation =>
  ({ id, title: "t", createdAt: maj, updatedAt: maj, messages: [{ id: "m", role: dernier, content: "x", createdAt: maj }] }) as StoredConversation
const rep = (statut: number, corps: unknown = {}) => new Response(JSON.stringify(corps), { status: statut })

beforeEach(() => {
  window.localStorage.clear()
  oublierSynchro()
})

describe("écriture", () => {
  it("423 : réessaie, puis réussit", async () => {
    const f = vi.fn().mockResolvedValueOnce(rep(423)).mockResolvedValueOnce(rep(423)).mockResolvedValueOnce(rep(200))
    const attentes: number[] = []
    expect(await envoyerConversation(conv("a"), f as never, async (ms) => void attentes.push(ms))).toBe("ok")
    expect(attentes).toEqual(ESSAIS_ATTENTE_MS.slice(0, 2))
  })

  it("409 : marquée locale, définitivement, sans message", async () => {
    const f = vi.fn().mockResolvedValue(rep(409, { code: "CONVERSATION_SENSIBLE" }))
    expect(await envoyerConversation(conv("a"), f as never)).toBe("locale")
    expect(JSON.parse(window.localStorage.getItem(CLE_LOCALES)!)).toEqual(["a"])
    expect(aEnvoyer([conv("a")])).toEqual([])
  })

  it("réseau coupé : réessaie, puis abandonne sans lever", async () => {
    const f = vi.fn().mockRejectedValue(new Error("réseau"))
    expect(await envoyerConversation(conv("a"), f as never, async () => {})).toBe("abandon")
    expect(f).toHaveBeenCalledTimes(ESSAIS_ATTENTE_MS.length + 1)
  })

  it("400 : pas de nouvel essai", async () => {
    const f = vi.fn().mockResolvedValue(rep(400))
    expect(await envoyerConversation(conv("a"), f as never)).toBe("abandon")
    expect(f).toHaveBeenCalledTimes(1)
  })

  it("une question sans réponse n'est pas envoyée", () => {
    expect(aEnvoyer([conv("a", undefined, "user"), conv("b")]).map((c) => c.id)).toEqual(["b"])
  })

  it("sans compte : aucun appel", () => {
    const f = vi.fn()
    envoyerChangements([conv("a")], f as never)
    expect(f).not.toHaveBeenCalled()
  })

  it("connecté : une écriture par version, pas à chaque rendu", async () => {
    oublierSynchro(true)
    const f = vi.fn().mockResolvedValue(rep(200))
    envoyerChangements([conv("a")], f as never)
    envoyerChangements([conv("a")], f as never)
    expect(f).toHaveBeenCalledTimes(1)
    envoyerChangements([conv("a", "2026-11-05T11:00:00.000Z")], f as never)
    expect(f).toHaveBeenCalledTimes(2)
  })
})

describe("fusion", () => {
  it("dernier écrit gagnant, les deux côtés gardés", () => {
    const r = fusionner([conv("a", "2026-01-02T00:00:00Z"), conv("b", "2026-01-01T00:00:00Z")], [conv("a", "2026-01-01T00:00:00Z"), conv("b", "2026-01-02T00:00:00Z"), conv("c")])
    expect(Object.fromEntries(r.map((c) => [c.id, c.updatedAt]))).toEqual({ a: "2026-01-02T00:00:00Z", b: "2026-01-02T00:00:00Z", c: "2026-11-05T10:00:00.000Z" })
  })
})

describe("arrivée", () => {
  const moteur = (moi: unknown, serveur: StoredConversation[] = [], exclues: string[] = []) =>
    vi.fn(async (u: string) => {
      if (u === "/api/v1/moi") return rep(200, moi)
      if (u === "/api/v1/conversations/import") return rep(200, { importees: [], exclues })
      if (u === "/api/v1/conversations") return rep(200, { conversations: serveur })
      throw new Error(u)
    })

  it("sans compte : rien d'autre que /moi", async () => {
    const f = moteur({ connecte: false })
    await arrivee([conv("a")], vi.fn(), f as never)
    expect(f).toHaveBeenCalledTimes(1)
    expect(window.localStorage.getItem(CLE_MARQUE)).toBeNull()
  })

  it("première connexion : importe par lots de 10, garde les exclues en local, pose la marque, relit", async () => {
    const f = moteur({ connecte: true, appareil_marque: "compte-a" }, [conv("s")], ["c0"])
    const poser = vi.fn()
    await arrivee(Array.from({ length: 23 }, (_, i) => conv(`c${i}`)), poser, f as never)
    const imports = f.mock.calls.filter(([u]) => u === "/api/v1/conversations/import")
    expect(imports).toHaveLength(3)
    expect(window.localStorage.getItem(CLE_MARQUE)).toBe("compte-a")
    expect(JSON.parse(window.localStorage.getItem(CLE_LOCALES)!)).toEqual(["c0"])
    expect(poser).toHaveBeenCalledTimes(1)
  })

  it("seconde visite : pas de nouvel import", async () => {
    window.localStorage.setItem(CLE_MARQUE, "compte-a")
    const f = moteur({ connecte: true, appareil_marque: "compte-a" })
    await arrivee([conv("a")], vi.fn(), f as never)
    expect(f.mock.calls.some(([u]) => u === "/api/v1/conversations/import")).toBe(false)
  })

  it("un autre compte a servi sur l'appareil : ni import ni fusion", async () => {
    window.localStorage.setItem(CLE_MARQUE, "compte-a")
    const f = moteur({ connecte: true, appareil_marque: "compte-b" }, [conv("s")])
    const poser = vi.fn()
    await arrivee([conv("a")], poser, f as never, vi.fn())
    expect(f.mock.calls.map(([u]) => u)).toEqual(["/api/v1/moi"])
    expect(poser).not.toHaveBeenCalled()
  })

  it("panne : rien ne lève, l'appareil garde tout", async () => {
    await expect(arrivee([conv("a")], vi.fn(), vi.fn().mockRejectedValue(new Error("réseau")) as never)).resolves.toBeUndefined()
  })
})

describe("revue à froid du 05/11", () => {
  it("410 : effacée ailleurs, elle ne repart plus", async () => {
    const f = vi.fn().mockResolvedValue(rep(410, { code: "CONVERSATION_EFFACEE" }))
    expect(await envoyerConversation(conv("a"), f as never)).toBe("locale")
    expect(aEnvoyer([conv("a")])).toEqual([])
  })

  it("sans compte : effacer reste local", () => {
    const f = vi.fn()
    effacerSurLeServeur("a", f as never)
    expect(f).not.toHaveBeenCalled()
  })

  it("connecté : effacer atteint le serveur, une conversation ou toutes", async () => {
    oublierSynchro(true)
    const f = vi.fn().mockResolvedValue(rep(200))
    effacerSurLeServeur("a b", f as never)
    await vi.waitFor(() => expect(f).toHaveBeenCalledWith("/api/v1/conversations/a%20b", { method: "DELETE" }))
    effacerSurLeServeur("*", f as never)
    await vi.waitFor(() => expect(f).toHaveBeenCalledWith("/api/v1/conversations", { method: "DELETE" }))
    await vi.waitFor(() => expect(window.localStorage.getItem(CLE_EFFACEMENTS)).toBeNull())
  })

  it("un effacement qui n'est pas passé se rejoue avant de relire, et sans lui rien ne se relit", async () => {
    window.localStorage.setItem(CLE_EFFACEMENTS, JSON.stringify({ "compte-a": ["a"] }))
    window.localStorage.setItem(CLE_MARQUE, "compte-a")
    const appels: string[] = []
    let enPanne = true
    const f = vi.fn(async (u: string, o?: RequestInit) => {
      appels.push(`${o?.method ?? "GET"} ${u}`)
      if (u.endsWith("/moi")) return rep(200, { connecte: true, appareil_marque: "compte-a" })
      if (o?.method === "DELETE") return rep(enPanne ? 500 : 200)
      return rep(200, { conversations: [conv("a")] })
    })
    const poser = vi.fn()
    await arrivee([], poser, f as never)
    expect(appels).not.toContain("GET /api/v1/conversations")
    expect(poser).not.toHaveBeenCalled()
    enPanne = false
    await arrivee([], poser, f as never)
    expect(appels.slice(-2)).toEqual(["DELETE /api/v1/conversations/a", "GET /api/v1/conversations"])
  })

  it("appareil d'un autre compte : ce qui s'y trouve n'est jamais écrit dans celui-ci", async () => {
    window.localStorage.setItem(CLE_MARQUE, "compte-a")
    const f = vi.fn(async (u: string) => (u.endsWith("/moi") ? rep(200, { connecte: true, appareil_marque: "compte-b" }) : rep(200, { conversations: [] })))
    await arrivee([conv("de-a")], vi.fn(), f as never, vi.fn())
    // La page recharge aussitôt (`appareil-partage.test.tsx`) : d'ici là, rien ne part.
    const g = vi.fn().mockResolvedValue(rep(200))
    envoyerChangements([conv("de-a")], g as never)
    expect(g).not.toHaveBeenCalled()
  })
})

describe("un effacement demandé ne se perd pas", () => {
  const file = () => JSON.parse(window.localStorage.getItem(CLE_EFFACEMENTS) ?? "null") as Record<string, string[]> | null
  const panne = () => vi.fn().mockRejectedValue(new Error("réseau")) as never
  const moi = (marque: string, appels: string[] = []) =>
    vi.fn(async (u: string, o?: RequestInit) => {
      appels.push(`${o?.method ?? "GET"} ${u}`)
      if (u.endsWith("/moi")) return rep(200, { connecte: true, appareil_marque: marque })
      return o?.method === "DELETE" ? rep(200) : rep(200, { conversations: [] })
    })

  it("effacer l'appareil garde la file : la conversation ne revient pas au retour du compte", async () => {
    window.localStorage.setItem(CLE_MARQUE, "compte-a")
    oublierSynchro(true, "compte-a")
    effacerSurLeServeur("a", panne())
    await vi.waitFor(() => expect(file()).toEqual({ "compte-a": ["a"] }))
    effacerTout()
    expect(window.localStorage.getItem(CLE_MARQUE)).toBeNull()
    expect(file()).toEqual({ "compte-a": ["a"] })
    // Le retour du compte : rejeu avant toute relecture.
    oublierSynchro()
    const appels: string[] = []
    await arrivee([], vi.fn(), moi("compte-a", appels) as never)
    expect(appels).toContain("DELETE /api/v1/conversations/a")
    expect(appels.indexOf("DELETE /api/v1/conversations/a")).toBeLessThan(appels.indexOf("GET /api/v1/conversations"))
    expect(window.localStorage.getItem(CLE_EFFACEMENTS)).toBeNull()
  })

  it("un `*` en attente du compte A n'efface jamais le compte B qui se connecte ensuite", async () => {
    window.localStorage.setItem(CLE_EFFACEMENTS, JSON.stringify({ "compte-a": ["*"] }))
    const appels: string[] = []
    await arrivee([], vi.fn(), moi("compte-b", appels) as never)
    expect(appels.filter((a) => a.startsWith("DELETE"))).toEqual([])
    expect(file()).toEqual({ "compte-a": ["*"] })
  })

  it("avant la déconnexion, la file passe tant que la session vit ; sinon elle reste", async () => {
    oublierSynchro(true, "compte-a")
    effacerSurLeServeur("a", panne())
    await vi.waitFor(() => expect(file()).toEqual({ "compte-a": ["a"] }))
    expect(await viderAvantDeconnexion(panne())).toBe(false)
    expect(file()).toEqual({ "compte-a": ["a"] })
    const f = vi.fn().mockResolvedValue(rep(200))
    expect(await viderAvantDeconnexion(f as never)).toBe(true)
    expect(f).toHaveBeenCalledWith("/api/v1/conversations/a", { method: "DELETE" })
    expect(window.localStorage.getItem(CLE_EFFACEMENTS)).toBeNull()
  })

  it("session expirée : l'élève efface sur l'appareil, le compte le reçoit à son retour", async () => {
    window.localStorage.setItem(CLE_MARQUE, "compte-a")
    oublierSynchro(false, null)
    const f = vi.fn()
    effacerSurLeServeur("a", f as never)
    expect(f).not.toHaveBeenCalled()
    expect(file()).toEqual({ "compte-a": ["a"] })
  })

  it("deux effacements rapprochés : la fin du premier n'efface pas le second de la file", async () => {
    oublierSynchro(true, "compte-a")
    let liberer: (r: Response) => void = () => {}
    const lent = vi.fn(() => new Promise<Response>((r) => (liberer = r)))
    effacerSurLeServeur("a", lent as never)
    effacerSurLeServeur("b", panne())
    await vi.waitFor(() => expect(file()).toEqual({ "compte-a": ["a", "b"] }))
    liberer(rep(200))
    await vi.waitFor(() => expect(file()).toEqual({ "compte-a": ["b"] }))
  })

  it("le compte supprimé : plus rien à effacer pour lui, les autres gardent les leurs", () => {
    window.localStorage.setItem(CLE_EFFACEMENTS, JSON.stringify({ "compte-a": ["a"], "compte-b": ["b"] }))
    oublierSynchro(true, "compte-a")
    oublierEffacementsDuCompte()
    expect(file()).toEqual({ "compte-b": ["b"] })
  })
})
