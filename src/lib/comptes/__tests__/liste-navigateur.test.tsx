// @vitest-environment jsdom
/**
 * Ma liste sur le compte, côté navigateur (ordre 2026-11-14-1855, lot 2 ; PLAN-SITE v4, section 3) : ce que l'arrivée décide pour la liste de
 * l'appareil, et ce que fait le fournisseur de Mes possibilités. Le serveur est simulé : ses réponses ont la forme de `routes-liste.ts`,
 * tenue par `liste.test.ts` sur la vraie base.
 * La garantie « un appareil marqué par un autre compte ne propose jamais sa liste » est structurelle : l'appareil est vidé avant toute reprise
 * (`effacerLAppareil`, synchro.ts). Elle n'a pas de levier ; le témoin ci-dessous la vérifie sur le stockage lui-même.
 */
import { act, render } from "@testing-library/react"
import { createElement, useEffect } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { PossibilitesProvider, questionReprise, usePossibilites } from "@/contexts/possibilites-context"
import { phraseEffacementCompte } from "@/lib/clairiere/effacement"
import { CLE as CLE_POSSIBILITES, type Item } from "@/lib/storage/possibilites"

import { arrivee, CLE_LISTE_A_REPRENDRE, CLE_LISTE_SYNCHRO, CLE_MARQUE, ecouterListe, oublierSynchro, type EtatListe } from "../synchro"

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }) }))

const item = (id: string, origine?: "eleve" | "claire"): Item => ({
  id, ajoute_le: "2026-11-01T10:00:00.000Z", maj_le: "2026-11-01T10:00:00.000Z", instantane: { nom: `Formation ${id}`, espace: "parcoursup" }, ...(origine ? { origine } : {}),
})
const rep = (statut: number, corps: unknown = {}) => new Response(JSON.stringify(corps), { status: statut })
const poserLocal = (items: Item[]) => window.localStorage.setItem(CLE_POSSIBILITES, JSON.stringify({ version: 1, items }))

/** Le serveur simulé : `/moi`, conversations, et Ma liste dont on garde l'état et les appels. */
function serveur(moi: Record<string, unknown>, liste: Item[] = [], o: { pleine?: boolean } = {}) {
  let items = liste.map((i) => ({ ...i, origine: i.origine ?? "eleve" }))
  const corpsRecus: { url: string; corps: unknown }[] = []
  const f = vi.fn(async (u: string, init?: RequestInit) => {
    const corps = init?.body ? JSON.parse(String(init.body)) : undefined
    corpsRecus.push({ url: u, corps })
    if (u === "/api/v1/moi") return rep(200, moi)
    if (u === "/api/v1/conversations/import") return rep(200, { importees: [], exclues: [] })
    if (u === "/api/v1/conversations") return rep(200, { conversations: [] })
    if (u === "/api/v1/liste") return rep(200, { version: 1, items })
    if (u === "/api/v1/liste/import") {
      const vus = new Set(items.map((i) => i.id))
      items = [...items, ...(corps.items as Item[]).filter((i) => !vus.has(i.id)).map((i) => ({ ...i, origine: "eleve" as const }))]
      return rep(200, { version: 1, items, ajoutees: 0, refusees: 0 })
    }
    if (u === "/api/v1/liste/gestes") {
      if (corps.geste === "ajouter" && o.pleine) return rep(409, { code: "LISTE_PLEINE", version: 1, items })
      if (corps.geste === "ajouter") items = [...items, { ...item(corps.id), instantane: corps.instantane, origine: "eleve" as const }]
      if (corps.geste === "retirer") items = items.filter((i) => i.id !== corps.id)
      return rep(200, { version: 1, items })
    }
    throw new Error(u)
  })
  return { f, corpsRecus, items: () => items }
}

beforeEach(() => {
  window.localStorage.clear()
  oublierSynchro()
})
afterEach(() => vi.unstubAllGlobals())

describe("l'arrivée décide de la reprise", () => {
  const decision = async (moi: Record<string, unknown>) => {
    const vu: EtatListe[] = []
    ecouterListe((e) => vu.push(e))
    await arrivee([], vi.fn(), serveur(moi).f as never, vi.fn())
    return vu
  }

  it("appareil sans marque : la question", async () => {
    expect(await decision({ connecte: true, appareil_marque: "compte-a", liste_compte: true })).toEqual([{ liste_compte: true, reprise: "question", marque: "compte-a" }])
  })
  it("appareil marqué par ce compte, jamais repris : en silence ; déjà repris : rien", async () => {
    window.localStorage.setItem(CLE_MARQUE, "compte-a")
    expect((await decision({ connecte: true, appareil_marque: "compte-a", liste_compte: true }))[0].reprise).toBe("silencieuse")
    oublierSynchro()
    window.localStorage.setItem(CLE_LISTE_SYNCHRO, "compte-a")
    expect((await decision({ connecte: true, appareil_marque: "compte-a", liste_compte: true }))[0].reprise).toBeNull()
  })
  it("liste sur l'appareil seulement (variable absente) : aucune reprise", async () => {
    expect(await decision({ connecte: true, appareil_marque: "compte-a", liste_compte: false })).toEqual([{ liste_compte: false, reprise: null, marque: "compte-a" }])
  })
  it("témoin : un appareil marqué par un autre compte est vidé, sa liste comprise, et rien n'est annoncé", async () => {
    window.localStorage.setItem(CLE_MARQUE, "compte-a")
    poserLocal([item("psup:1")])
    expect(await decision({ connecte: true, appareil_marque: "compte-b", liste_compte: true })).toEqual([])
    expect(window.localStorage.getItem(CLE_POSSIBILITES)).toBeNull()
  })
})

describe("le fournisseur de Mes possibilités, liste sur le compte", () => {
  let ctx: ReturnType<typeof usePossibilites> = null
  function Lecteur() {
    const c = usePossibilites()
    useEffect(() => {
      ctx = c
    })
    return null
  }
  async function monter(s: ReturnType<typeof serveur>) {
    vi.stubGlobal("fetch", s.f)
    render(createElement(PossibilitesProvider, null, createElement(Lecteur)))
    await act(async () => {
      await arrivee([], vi.fn(), s.f as never, vi.fn())
    })
    await act(async () => {})
  }
  const idsVus = () => ctx!.donnees.items.map((i) => i.id)

  it("première connexion : la liste du compte s'affiche, celle de l'appareil attend le oui, puis se reprend", async () => {
    poserLocal([item("psup:1"), item("psup:2")])
    const s = serveur({ connecte: true, appareil_marque: "compte-a", liste_compte: true }, [item("psup:1")])
    await monter(s)
    expect(idsVus()).toEqual(["psup:1"])
    expect(ctx!.aReprendre).toBe(1)
    expect(JSON.parse(window.localStorage.getItem(CLE_LISTE_A_REPRENDRE)!).items.map((i: Item) => i.id)).toEqual(["psup:2"])
    expect(s.corpsRecus.some((x) => x.url === "/api/v1/liste/import")).toBe(false)
    await act(async () => ctx!.repondreReprise(true))
    expect(s.corpsRecus.find((x) => x.url === "/api/v1/liste/import")!.corps).toEqual({ items: [item("psup:2")] })
    expect(idsVus()).toEqual(["psup:1", "psup:2"])
    expect([ctx!.aReprendre, window.localStorage.getItem(CLE_LISTE_A_REPRENDRE)]).toEqual([0, null])
    expect(ctx!.listeCompte).toBe(true)
  })

  it("« Ignorer » : rien n'est repris, la question ne revient pas", async () => {
    poserLocal([item("psup:2")])
    const s = serveur({ connecte: true, appareil_marque: "compte-a", liste_compte: true })
    await monter(s)
    await act(async () => ctx!.repondreReprise(false))
    expect([idsVus(), ctx!.aReprendre, window.localStorage.getItem(CLE_LISTE_A_REPRENDRE)]).toEqual([[], 0, null])
    expect(s.corpsRecus.some((x) => x.url === "/api/v1/liste/import")).toBe(false)
  })

  it("appareil déjà marqué par ce compte : sa liste est reprise sans question, la liste vide du serveur ne l'écrase pas", async () => {
    window.localStorage.setItem(CLE_MARQUE, "compte-a")
    poserLocal([item("psup:1"), item("psup:2")])
    const s = serveur({ connecte: true, appareil_marque: "compte-a", liste_compte: true })
    await monter(s)
    expect(idsVus()).toEqual(["psup:1", "psup:2"])
    expect(s.items().map((i) => i.id)).toEqual(["psup:1", "psup:2"])
    expect(ctx!.aReprendre).toBe(0)
  })

  it("les gestes partent au serveur, sa réponse fait foi ; « Ajoutée par Claire » vient de l'origine", async () => {
    const s = serveur({ connecte: true, appareil_marque: "compte-a", liste_compte: true }, [item("psup:9", "claire")])
    await monter(s)
    expect(ctx!.donnees.items[0].origine).toBe("claire")
    await act(async () => ctx!.basculer("psup:3", { nom: "BTS SIO", espace: "parcoursup" }))
    await act(async () => {})
    expect(s.corpsRecus.filter((x) => x.url === "/api/v1/liste/gestes").map((x) => x.corps)).toEqual([{ geste: "ajouter", id: "psup:3", instantane: { nom: "BTS SIO", espace: "parcoursup" } }])
    await act(async () => void ctx!.retirer("psup:9"))
    await act(async () => {})
    expect(s.items().map((i) => i.id)).toEqual(["psup:3"])
    expect(idsVus()).toEqual(["psup:3"])
  })

  it("liste pleine (409 LISTE_PLEINE) : « Votre liste a atteint 200 formations. Impossible d'ajouter {formation}. » (ordre 2026-11-15-1330)", async () => {
    const s = serveur({ connecte: true, appareil_marque: "compte-a", liste_compte: true }, [], { pleine: true })
    await monter(s)
    await act(async () => ctx!.basculer("psup:3", { nom: "BTS SIO", espace: "parcoursup" }))
    await act(async () => {})
    expect(document.body.textContent).toContain("Votre liste a atteint 200 formations. Impossible d'ajouter BTS SIO.")
    expect(document.body.textContent).not.toContain("est pleine")
  })

  it("la question de la reprise (QS-8) : pluriel, et l'accord au singulier", () => {
    expect(questionReprise(3)).toBe("3 formations sont enregistrées sur cet appareil. Les ajouter à votre liste ?")
    expect(questionReprise(1)).toBe("1 formation est enregistrée sur cet appareil. L'ajouter à votre liste ?")
  })

  it("liste locale (variable absente) : aucun appel à Ma liste", async () => {
    poserLocal([item("psup:1")])
    const s = serveur({ connecte: true, appareil_marque: "compte-a", liste_compte: false })
    await monter(s)
    await act(async () => ctx!.basculer("psup:3", { nom: "BTS SIO", espace: "parcoursup" }))
    expect(s.corpsRecus.some((x) => x.url.startsWith("/api/v1/liste"))).toBe(false)
    expect(idsVus()).toEqual(["psup:1", "psup:3"])
  })
})

describe("la phrase de déconnexion", () => {
  it("liste sur le compte : elle reste, rien de « vous ne pourrez pas les retrouver »", () => {
    expect(phraseEffacementCompte(4, true)).toBe("Vos réglages seront effacés de cet appareil. Vos questions, votre prénom et votre liste restent sur votre compte.")
    expect(phraseEffacementCompte(4)).toContain("Vos 4 possibilités sauvegardées et vos réglages seront effacés de cet appareil. Vous ne pourrez pas les retrouver.")
  })
})
