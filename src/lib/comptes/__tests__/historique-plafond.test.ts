/**
 * Casse 2 du rapport break-ui du 11/11 : 50 questions sur l'ordinateur, 10 posées depuis le téléphone. La fusion en faisait 60, le chargement
 * suivant jetait tout (sonde : 60, puis 0, puis 50). Ici : 50 à chaque étape, les plus récentes, et une conversation laissée exprès sur
 * l'appareil ne part jamais au plafond. Chaque garantie a son levier (règle 9), joué dans le même fichier.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { loadHistory, MAX_CONVERSATIONS, plafonner, saveHistory, type StoredConversation, type StoredHistory } from "@/lib/storage/conversations"

import type { Sabotage } from "../sabotage"
import { arrivee, CLE_LOCALES, CLE_MARQUE, fusionner, idsLocales, oublierSynchro } from "../synchro"

const CLE = "orientai_history_v2"
const saboter = (s: Sabotage) => (process.env.CLAIRIERE_SABOTAGE_COMPTES = s)

// Une minute d'écart entre deux conversations : la n-ième est la plus récente quand n est grand.
const date = (n: number) => new Date(Date.UTC(2026, 10, 1, 8, n)).toISOString()
const conv = (id: string, n: number): StoredConversation => ({
  id,
  title: `Question ${id}`,
  createdAt: date(n),
  updatedAt: date(n),
  messages: [
    { id: `${id}-q`, role: "user", content: "Quelle licence après un bac STMG ?", createdAt: date(n) },
    { id: `${id}-r`, role: "assistant", content: "Voici des pistes.", createdAt: date(n) },
  ],
})
const serie = (prefixe: string, nombre: number, depuis = 0) => Array.from({ length: nombre }, (_, i) => conv(`${prefixe}${i}`, depuis + i))
const ecrire = (conversations: StoredConversation[]) => window.localStorage.setItem(CLE, JSON.stringify({ version: 2, conversations }))
const ids = (cs: StoredConversation[]) => cs.map((c) => c.id).sort()

beforeEach(() => {
  window.localStorage.clear()
  oublierSynchro()
})
afterEach(() => {
  delete process.env.CLAIRIERE_SABOTAGE_COMPTES
})

describe("chargement au-delà de 50", () => {
  it("60 sur l'appareil : 50 reviennent, les plus récentes, et non 0", () => {
    ecrire(serie("c", 60))
    const h = loadHistory()
    expect(h.conversations).toHaveLength(MAX_CONVERSATIONS)
    expect(ids(h.conversations)).toEqual(ids(serie("c", 60).slice(10)))
  })

  it("témoin : 6 restent 6", () => {
    ecrire(serie("c", 6))
    expect(loadHistory().conversations).toHaveLength(6)
  })

  it("un historique invalide reste rejeté en entier (le plafond ne relâche que le nombre)", () => {
    window.localStorage.setItem(CLE, JSON.stringify({ version: 2, conversations: [...serie("c", 59), { id: 1 }] }))
    expect(loadHistory().conversations).toEqual([])
  })

  it("levier historique_tout_ou_rien : 60 redonnent 0", () => {
    ecrire(serie("c", 60))
    saboter("historique_tout_ou_rien")
    expect(loadHistory().conversations).toHaveLength(0)
  })
})

describe("fusion avec le serveur", () => {
  // L'ordinateur a 50 questions ; le téléphone en a posé 10 plus récentes, que le serveur rend avec les 40 plus récentes de l'ordinateur.
  const ordinateur = serie("o", 50)
  const serveur = [...serie("o", 50).slice(10), ...serie("t", 10, 100)]

  it("50 + 10 du téléphone : 50, dont les 10 du téléphone ; partent les 10 que le serveur a lui aussi laissées partir", () => {
    const r = fusionner(ordinateur, serveur, new Set())
    expect(r).toHaveLength(50)
    expect(ids(r)).toEqual(ids(serveur))
  })

  it("témoin : 6 + 0 restent 6", () => {
    expect(fusionner(serie("o", 6), [], new Set())).toHaveLength(6)
  })

  it("levier fusion_sans_plafond : 60", () => {
    saboter("fusion_sans_plafond")
    expect(fusionner(ordinateur, serveur, new Set())).toHaveLength(60)
  })
})

describe("conversation laissée exprès sur l'appareil (sensible, refusée par le serveur)", () => {
  // La plus ancienne de l'ordinateur, o0, est restée locale : le serveur ne l'a jamais eue et ne la rendra jamais.
  const ordinateur = serie("o", 50)
  const serveur = [...serie("o", 50).slice(10), ...serie("t", 10, 100)]

  it("au plafond, elle reste ; c'est une conversation que le serveur a, la plus ancienne, qui part à sa place", () => {
    const r = fusionner(ordinateur, serveur, new Set(["o0"]))
    expect(r).toHaveLength(50)
    expect(r.some((c) => c.id === "o0")).toBe(true)
    expect(r.some((c) => c.id === "o10")).toBe(false)
  })

  it("la liste des locales est celle de l'appareil par défaut", () => {
    window.localStorage.setItem(CLE_LOCALES, JSON.stringify(["o0"]))
    expect([...idsLocales()]).toEqual(["o0"])
    expect(fusionner(ordinateur, serveur).some((c) => c.id === "o0")).toBe(true)
  })

  it("au chargement aussi", () => {
    ecrire([...serie("o", 50), ...serie("t", 10, 100)])
    expect(loadHistory(new Set(["o0"])).conversations.some((c) => c.id === "o0")).toBe(true)
  })

  it("levier plafond_sans_garder : elle part comme les autres, et rien ne la ramènera", () => {
    saboter("plafond_sans_garder")
    expect(fusionner(ordinateur, serveur, new Set(["o0"])).some((c) => c.id === "o0")).toBe(false)
  })

  it("plus de 50 locales : les 50 plus récentes restent (au-delà, la limite de l'appareil l'emporte)", () => {
    const toutes = serie("l", 55)
    const r = plafonner(toutes, new Set(toutes.map((c) => c.id)))
    expect(ids(r)).toEqual(ids(toutes.slice(5)))
  })
})

describe("le parcours mesuré par la sonde du 11/11, de bout en bout", () => {
  it("arrivée, enregistrement, rechargement : 50, 50, 50 (la sonde rendait 60, 0, 50)", async () => {
    window.localStorage.setItem(CLE_MARQUE, "compte-a")
    const ordinateur = serie("o", 50)
    const serveur = [...serie("o", 50).slice(10), ...serie("t", 10, 100)]
    const f = vi.fn(async (u: string) => {
      if (u === "/api/v1/moi") return new Response(JSON.stringify({ connecte: true, appareil_marque: "compte-a" }))
      if (u === "/api/v1/conversations") return new Response(JSON.stringify({ conversations: serveur }))
      throw new Error(u)
    })
    let h: StoredHistory = { version: 2, conversations: ordinateur }
    await arrivee(ordinateur, (maj) => (h = maj(h)), f as never)
    expect(h.conversations).toHaveLength(50)
    saveHistory(h)
    expect(loadHistory(idsLocales()).conversations).toHaveLength(50)
  })
})
