// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest"

import type { StoredConversation } from "@/lib/storage/conversations"

import { aEnvoyer, arrivee, CLE_LOCALES, CLE_MARQUE, envoyerChangements, envoyerConversation, ESSAIS_ATTENTE_MS, fusionner, oublierSynchro } from "../synchro"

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
    await arrivee([conv("a")], poser, f as never)
    expect(f.mock.calls.map(([u]) => u)).toEqual(["/api/v1/moi"])
    expect(poser).not.toHaveBeenCalled()
  })

  it("panne : rien ne lève, l'appareil garde tout", async () => {
    await expect(arrivee([conv("a")], vi.fn(), vi.fn().mockRejectedValue(new Error("réseau")) as never)).resolves.toBeUndefined()
  })
})
