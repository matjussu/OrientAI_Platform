// @vitest-environment jsdom
/**
 * Appareil partagé : un compte ne voit jamais ce que le précédent a laissé (ordre 2026-11-05-0750, recette du 05/11, témoin 2).
 * Deux chemins, indépendants du vidage de base du témoin : la déconnexion (mémoire de la page) et la session morte (stockage).
 */
import { act, render, screen, waitFor } from "@testing-library/react"
import { createElement } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { CompteReel } from "@/components/parcours/CompteReel"
import { MachineCompte } from "@/components/parcours/MachineCompte"
import { apiAvecRelecture } from "@/components/parcours/ParcoursRoute"
import { ConversationsProvider, useConversations } from "@/contexts/conversations-context"
import { effacerTout, lireAuRevoir, quitterAppareil, viderCetAppareil } from "@/lib/clairiere/effacement"
import type { StoredConversation } from "@/lib/storage/conversations"

import { arrivee, envoyerChangements, oublierSynchro } from "../synchro"

const remplacer = vi.fn()
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: remplacer, push: vi.fn() }) }))
vi.mock("@/components/parcours/PageCompte", () => ({ PageCompte: ({ depart }: { depart?: unknown }) => <p>{`page ${JSON.stringify(depart ?? null)}`}</p> }))

const HISTORIQUE = "orientai_history_v2"
const MARQUE = "orientai_compte_marque_v1"
const LOCALES = "orientai_conversations_locales_v1"
const PROFIL = "orientai_profile_v1"
const POSSIBILITES = "orientai_possibilites_v1"
const A11Y = "orientai_a11y_prefs_v1"

const conv = (id: string, maj = "2026-11-05T10:00:00.000Z"): StoredConversation =>
  ({ id, title: "t", createdAt: maj, updatedAt: maj, messages: [{ id: "m", role: "assistant", content: "x", createdAt: maj }] }) as StoredConversation
const rep = (corps: unknown, statut = 200) => new Response(JSON.stringify(corps), { status: statut })
const poserHistorique = (...liste: StoredConversation[]) => localStorage.setItem(HISTORIQUE, JSON.stringify({ version: 2, conversations: liste }))
const ids = () => ((JSON.parse(localStorage.getItem(HISTORIQUE) ?? "null") as { conversations: StoredConversation[] } | null)?.conversations ?? []).map((c) => c.id)

/** Le serveur tel qu'il répond : `moi`, puis des conversations, et la trace de tout ce qui lui est envoyé. */
function serveur(moi: unknown, conversations: StoredConversation[] = []) {
  const appels: string[] = []
  const corpsImport: string[] = []
  const f = vi.fn(async (u: string, o?: RequestInit) => {
    appels.push(`${o?.method ?? "GET"} ${u}`)
    if (u.endsWith("/moi")) return rep(moi)
    if (u.endsWith("/import")) {
      corpsImport.push(String(o?.body))
      return rep({ exclues: [] })
    }
    return rep({ conversations })
  })
  return { f: f as unknown as typeof fetch, appels, corpsImport }
}
const B = { connecte: true, appareil_marque: "compte-b" }
const A = { connecte: true, appareil_marque: "compte-a" }
const VISITEUR = { connecte: false, appareil_marque: null }

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  oublierSynchro()
})
afterEach(() => vi.unstubAllGlobals())

describe("session morte sans déconnexion (expirée à 30 jours, compte supprimé ailleurs, vidage de la base)", () => {
  /** Ce qu'un compte A laisse sur l'appareil quand personne ne s'est déconnecté. */
  function lePrecedentALaisse() {
    poserHistorique(conv("de-a"))
    localStorage.setItem(MARQUE, "compte-a")
    localStorage.setItem(LOCALES, JSON.stringify(["de-a"]))
    localStorage.setItem(PROFIL, JSON.stringify({ prenom: "Alice" }))
    localStorage.setItem(POSSIBILITES, JSON.stringify({ items: ["licence-a"] }))
    localStorage.setItem(A11Y, "reglage-de-l-appareil")
  }

  it("B se connecte : plus rien de A à lire, et la page repart de zéro", async () => {
    lePrecedentALaisse()
    const recharger = vi.fn()
    await arrivee([conv("de-a")], vi.fn(), serveur(B).f, recharger)
    expect(ids()).toEqual([])
    expect(localStorage.getItem(PROFIL)).toBeNull()
    expect(localStorage.getItem(POSSIBILITES)).toBeNull()
    expect(localStorage.getItem(MARQUE)).toBeNull()
    expect(recharger).toHaveBeenCalledTimes(1)
  })

  it("visiteur sur le même navigateur : il ne lit pas non plus les conversations de A", async () => {
    lePrecedentALaisse()
    const recharger = vi.fn()
    await arrivee([conv("de-a")], vi.fn(), serveur(VISITEUR).f, recharger)
    expect(ids()).toEqual([])
    expect(localStorage.getItem(MARQUE)).toBeNull()
    expect(recharger).toHaveBeenCalledTimes(1)
  })

  it("le réglage d'accessibilité reste : il est à l'appareil, pas au compte", async () => {
    lePrecedentALaisse()
    await arrivee([conv("de-a")], vi.fn(), serveur(B).f, vi.fn())
    expect(localStorage.getItem(A11Y)).toBe("reglage-de-l-appareil")
  })

  it("une file d'effacements de B qui échoue ne laisse pas A affiché", async () => {
    lePrecedentALaisse()
    localStorage.setItem("orientai_effacements_en_attente_v1", JSON.stringify({ "compte-b": ["x"] }))
    const f = vi.fn(async (u: string, o?: RequestInit) => {
      if (o?.method === "DELETE") throw new Error("réseau")
      return rep(B)
    }) as unknown as typeof fetch
    await arrivee([conv("de-a")], vi.fn(), f, vi.fn())
    expect(ids()).toEqual([])
  })

  it("pendant le rechargement, rien de A ne part dans le compte B", async () => {
    lePrecedentALaisse()
    await arrivee([conv("de-a")], vi.fn(), serveur(B).f, vi.fn())
    const g = vi.fn().mockResolvedValue(rep({}))
    envoyerChangements([conv("de-a")], g as never)
    expect(g).not.toHaveBeenCalled()
  })

  it("A revient : l'appareil ne lui rend rien, détresse comprise (décision 14331), seul le serveur le fait", async () => {
    lePrecedentALaisse()
    await arrivee([conv("de-a")], vi.fn(), serveur(B).f, vi.fn())
    oublierSynchro()
    const parA = serveur(A, [conv("sur-le-serveur")])
    const recharger = vi.fn()
    const poser = vi.fn()
    await arrivee([], poser, parA.f, recharger)
    expect(ids()).toEqual([])
    expect(localStorage.getItem(LOCALES)).toBeNull()
    expect(localStorage.getItem(PROFIL)).toBeNull()
    expect(localStorage.getItem(MARQUE)).toBe("compte-a")
    expect(parA.corpsImport.join("")).not.toContain("de-a")
    expect(recharger).not.toHaveBeenCalled()
    expect(poser).toHaveBeenCalledTimes(1)
    expect(parA.appels).toContain("GET /api/v1/conversations")
  })

  it("rien de A ne reste lisible sur l'appareil, dans aucune clé", async () => {
    lePrecedentALaisse()
    await arrivee([conv("de-a")], vi.fn(), serveur(VISITEUR).f, vi.fn())
    const reste = Object.keys(localStorage).map((k) => `${k}=${localStorage.getItem(k)}`).join("\n")
    expect(reste).not.toContain("de-a")
    expect(reste).not.toContain("Alice")
    expect(reste).not.toContain("licence-a")
    expect(Object.keys(localStorage).sort()).toEqual([A11Y])
  })

  it("la session de l'onglet part aussi", async () => {
    lePrecedentALaisse()
    sessionStorage.setItem("clairiere_barre:/", "le brouillon de A")
    await arrivee([conv("de-a")], vi.fn(), serveur(B).f, vi.fn())
    expect(sessionStorage.getItem("clairiere_barre:/")).toBeNull()
  })

  describe("un effacement que A a demandé et que le serveur n'a pas reçu", () => {
    const FILE = "orientai_effacements_en_attente_v1"
    const leA = () => {
      lePrecedentALaisse()
      localStorage.setItem(FILE, JSON.stringify({ "compte-a": ["de-a"] }))
    }

    it("survit à la mort de la session, sans aucun texte, et ne touche pas B", async () => {
      leA()
      await arrivee([conv("de-a")], vi.fn(), serveur(B).f, vi.fn())
      expect(JSON.parse(localStorage.getItem(FILE)!)).toEqual({ "compte-a": ["de-a"] })
      oublierSynchro()
      const parB = serveur(B)
      await arrivee([], vi.fn(), parB.f, vi.fn())
      expect(parB.appels.filter((a) => a.startsWith("DELETE"))).toEqual([])
    })

    it("part au retour de A, avant toute relecture : sa conversation ne revient pas du serveur", async () => {
      leA()
      await arrivee([conv("de-a")], vi.fn(), serveur(VISITEUR).f, vi.fn())
      oublierSynchro()
      const parA = serveur(A)
      await arrivee([], vi.fn(), parA.f, vi.fn())
      expect(parA.appels.indexOf("DELETE /api/v1/conversations/de-a")).toBeGreaterThan(-1)
      expect(parA.appels.indexOf("DELETE /api/v1/conversations/de-a")).toBeLessThan(parA.appels.indexOf("GET /api/v1/conversations"))
      expect(localStorage.getItem(FILE)).toBeNull()
    })
  })

  it("une visite après la mort de la session : le compte importe ce que le visiteur a posé, rien de A", async () => {
    lePrecedentALaisse()
    await arrivee([conv("de-a")], vi.fn(), serveur(VISITEUR).f, vi.fn())
    poserHistorique(conv("du-visiteur"))
    oublierSynchro()
    const parA = serveur(A)
    await arrivee([conv("du-visiteur")], vi.fn(), parA.f, vi.fn())
    expect(ids()).toEqual(["du-visiteur"])
    expect(parA.corpsImport.join("")).toContain("du-visiteur")
  })

  it("B ne reçoit jamais ce que A a laissé", async () => {
    lePrecedentALaisse()
    await arrivee([conv("de-a")], vi.fn(), serveur(B).f, vi.fn())
    oublierSynchro()
    const parB = serveur(B)
    await arrivee([], vi.fn(), parB.f, vi.fn())
    expect(ids()).toEqual([])
    expect(parB.corpsImport.join("")).not.toContain("de-a")
    expect(localStorage.getItem(MARQUE)).toBe("compte-b")
  })

  it("témoins : un visiteur sans marque et un compte qui revient sur son appareil ne rechargent rien", async () => {
    poserHistorique(conv("du-visiteur"))
    const recharger = vi.fn()
    await arrivee([conv("du-visiteur")], vi.fn(), serveur(VISITEUR).f, recharger)
    expect(ids()).toEqual(["du-visiteur"])
    localStorage.setItem(MARQUE, "compte-a")
    oublierSynchro()
    await arrivee([conv("du-visiteur")], vi.fn(), serveur(A).f, recharger)
    expect(ids()).toEqual(["du-visiteur"])
    expect(recharger).not.toHaveBeenCalled()
  })

  it("serveur en panne : l'appareil garde tout, personne n'est rangé", async () => {
    lePrecedentALaisse()
    await arrivee([conv("de-a")], vi.fn(), vi.fn(async () => rep({ error: "panne" }, 500)) as unknown as typeof fetch, vi.fn())
    expect(ids()).toEqual(["de-a"])
    await arrivee([conv("de-a")], vi.fn(), vi.fn(async () => rep({ connecte: false }, 503)) as unknown as typeof fetch, vi.fn())
    expect(ids()).toEqual(["de-a"])
    await arrivee([conv("de-a")], vi.fn(), vi.fn().mockRejectedValue(new Error("réseau")) as never, vi.fn())
    expect(ids()).toEqual(["de-a"])
  })
})

describe("la mémoire de la page", () => {
  let contexte: ReturnType<typeof useConversations>
  function Temoin() {
    contexte = useConversations()
    return <ul>{contexte.conversations.map((c) => <li key={c.id}>{c.id}</li>)}</ul>
  }

  it("mesure : effacer le stockage laisse la conversation à l'écran, et le prochain changement la réécrit sans marque", async () => {
    poserHistorique(conv("de-a"))
    localStorage.setItem(MARQUE, "compte-a")
    vi.stubGlobal("fetch", serveur(A).f)
    const { container } = render(<ConversationsProvider><Temoin /></ConversationsProvider>)
    await act(async () => {})
    effacerTout()
    expect(localStorage.getItem(HISTORIQUE)).toBeNull()
    // C'est pourquoi la déconnexion recharge la page : voir `quitterAppareil`.
    expect(container.textContent).toContain("de-a")
    act(() => void contexte.appendUserMessage("une question"))
    expect(ids()).toContain("de-a")
    expect(localStorage.getItem(MARQUE)).toBeNull()
    // Et sans marque, c'est une première connexion : le compte suivant l'importait dans le sien.
    const parB = serveur(B)
    oublierSynchro()
    await arrivee(contexte.conversations, vi.fn(), parB.f, vi.fn())
    expect(parB.corpsImport.join("")).toContain("de-a")
  })

  // Relecture du 16/11, constat 6 : depuis le lot S1 de la reprise, un tour survit à la page qui l'a lancé. Sa réponse, arrivée entre
  // l'effacement et la navigation de `quitterAppareil`, réécrivait l'historique sur l'appareil vidé.
  for (const [nom, levier, attendu] of [
    ["déconnexion pendant un tour : la réponse arrivée après quitterAppareil ne réécrit plus l'appareil vidé", "", false],
    ["levier pas_de_gel : la réponse tardive réécrit l'appareil (le défaut d'avant)", "pas_de_gel", true],
  ] as const) {
    it(nom, async () => {
      process.env.NEXT_PUBLIC_CLAIRIERE_SABOTAGE_REPRISE = levier
      try {
        poserHistorique(conv("de-a"))
        localStorage.setItem(MARQUE, "compte-a")
        vi.stubGlobal("fetch", serveur(A).f)
        render(<ConversationsProvider><Temoin /></ConversationsProvider>)
        await act(async () => {})
        quitterAppareil("hors_ligne", vi.fn())
        expect(localStorage.getItem(HISTORIQUE)).toBeNull()
        act(() => void contexte.ajouterReponse("de-a", { content: "réponse arrivée trop tard" }))
        expect(ids().includes("de-a")).toBe(attendu)
      } finally {
        delete process.env.NEXT_PUBLIC_CLAIRIERE_SABOTAGE_REPRISE
      }
    })
  }

  it("témoin : sans déconnexion, la réponse se range bien sur l'appareil", async () => {
    poserHistorique(conv("de-a"))
    vi.stubGlobal("fetch", serveur(A).f)
    render(<ConversationsProvider><Temoin /></ConversationsProvider>)
    await act(async () => {})
    act(() => void contexte.ajouterReponse("de-a", { content: "réponse" }))
    expect(JSON.parse(localStorage.getItem(HISTORIQUE)!).conversations[0].messages.at(-1).content).toBe("réponse")
  })

  it("après une connexion sans rechargement, le compte est relu : A ne reste pas devant B", async () => {
    poserHistorique(conv("de-a"))
    localStorage.setItem(MARQUE, "compte-a")
    const av = serveur(VISITEUR), ap = serveur(B)
    vi.stubGlobal("fetch", av.f)
    render(<ConversationsProvider><Temoin /></ConversationsProvider>)
    await act(async () => {})
    // Le premier passage a déjà rangé le compte A : on repose l'état d'un appareil où il était encore là.
    poserHistorique(conv("de-a"))
    localStorage.setItem(MARQUE, "compte-a")
    vi.stubGlobal("fetch", ap.f)
    await act(async () => {
      contexte.relireCompte()
    })
    expect(ap.appels).toContain("GET /api/v1/moi")
    expect(ids()).toEqual([])
  })
})

describe("la fin de session", () => {
  it("vide l'appareil, puis un vrai chargement, et l'écran de fin ne se montre qu'une fois", () => {
    poserHistorique(conv("de-a"))
    const aller = vi.fn()
    quitterAppareil("hors_ligne", aller)
    expect(localStorage.getItem(HISTORIQUE)).toBeNull()
    expect(aller).toHaveBeenCalledWith("/compte")
    expect(lireAuRevoir()).toBe("hors_ligne")
    expect(lireAuRevoir()).toBeNull()
  })

  it("sans compte, depuis Réglages : l'appareil se vide, puis un vrai chargement", () => {
    poserHistorique(conv("du-visiteur"))
    const aller = vi.fn()
    viderCetAppareil(aller)
    expect(localStorage.getItem(HISTORIQUE)).toBeNull()
    expect(aller).toHaveBeenCalledWith("/reglages")
  })

  it("au retour, Mon compte dit au revoir sans demander de session ni renvoyer à la connexion", async () => {
    const aller = vi.fn()
    quitterAppareil("efface", aller)
    const f = serveur(VISITEUR)
    vi.stubGlobal("fetch", f.f)
    remplacer.mockClear()
    render(<ConversationsProvider><CompteReel /></ConversationsProvider>)
    expect(await screen.findByText(/"efface":true/)).toBeTruthy()
    await act(async () => {})
    expect(remplacer).not.toHaveBeenCalled()
  })

  it("témoin : sans fin de session, une page sans session mène à la connexion", async () => {
    vi.stubGlobal("fetch", serveur(VISITEUR).f)
    remplacer.mockClear()
    render(<ConversationsProvider><CompteReel /></ConversationsProvider>)
    await waitFor(() => expect(remplacer).toHaveBeenCalledWith("/connexion?retour=%2Fcompte"))
  })
})

describe("la connexion", () => {
  it("un code accepté relit le compte, un code refusé non", async () => {
    const relire = vi.fn()
    vi.stubGlobal("fetch", vi.fn(async () => rep({ code: "CODE_INVALIDE" }, 400)))
    await apiAvecRelecture(relire).verifierCode("b@exemple.fr", "000000")
    expect(relire).not.toHaveBeenCalled()
    vi.stubGlobal("fetch", vi.fn(async () => rep({ ok: true })))
    await apiAvecRelecture(relire).verifierCode("b@exemple.fr", "123456")
    expect(relire).toHaveBeenCalledTimes(1)
  })
})

describe("les gestes de Mon compte", () => {
  type V = { deconnecter: () => void; supprimer: () => void }
  const ouvrir = (reel: unknown) => {
    let v!: V
    const Vue = ({ v: vals }: { v: V }) => {
      v = vals
      return null
    }
    render(createElement(MachineCompte as never, { reel, Vue } as never))
    return () => v
  }
  const reelDouble = () => ({
    moi: { connecte: true, offre: "gratuit" },
    etat: "",
    offres: null,
    rafraichir: vi.fn(),
    quitterAppareil: vi.fn(),
    viderEffacements: vi.fn(async () => true),
    oublierEffacements: vi.fn(),
    api: { seDeconnecter: vi.fn(async () => ({ ok: true })), supprimerCompte: vi.fn(async () => ({ ok: true })) },
  })

  it("se déconnecter recharge la page : la mémoire ne survit pas à la session", async () => {
    const reel = reelDouble()
    const v = ouvrir(reel)
    await act(async () => v().deconnecter())
    expect(reel.api.seDeconnecter).toHaveBeenCalled()
    expect(reel.quitterAppareil).toHaveBeenCalledWith("hors_ligne")
  })

  it("supprimer le compte aussi, la file oubliée avant", async () => {
    const reel = reelDouble()
    const v = ouvrir(reel)
    await act(async () => v().supprimer())
    expect(reel.oublierEffacements).toHaveBeenCalled()
    expect(reel.quitterAppareil).toHaveBeenCalledWith("efface")
  })
})
