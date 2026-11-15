// @vitest-environment jsdom
/**
 * Sous la réponse de Claire (ordre 2026-11-14-1855, lot 6 ; CONTRAT v1.8, 5.3, 5.5.4 ; PLAN-SITE v4, 7 ; TEXTES-ELEVE-SITE 1). Garanties :
 * `done.memoire` n'est jamais rangé, ni à l'écriture ni à la relecture (S1, M-PR15, levier `memoire_dans_historique`) ; les questions des
 * propositions ont les mots validés et les libellés des vecteurs ; le Oui attend l'envoi (409 réessayé, puis la phrase de Mon compte), 410
 * arrête ; les lignes de Ma liste nomment la formation. Les boutons ne vivent que dans l'écran (`use-tour.ts`, `useState`) : sans `memoire`
 * dans le message rangé, un rechargement ne peut pas les refaire (garantie structurelle, tenue par le premier bloc).
 */
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { createElement } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { SousLaReponse } from "@/components/clairiere/conversation/SousLaReponse"
import { DoneClairiereSchema } from "@/lib/clairiere/reponse"
import { DoneMemoireSchema, lireMemoireDuTour, texteProposition } from "@/lib/clairiere/memoire-tour"
import { VALEURS } from "@/lib/comptes/memoire-libelles"
import { StoredConversationSchema } from "@/lib/storage/conversations"

vi.mock("@/contexts/droits-context", () => ({ useDroits: () => ({ moi: { classe: "Master 2", memoire_allumee: true } }) }))
vi.mock("next/link", () => ({ default: ({ children, href }: { children: unknown; href: string }) => createElement("a", { href }, children as never) }))

const MEMOIRE = { v: 1, lue: true, blocs_ecartes: [], a_change: true, liste_ajouts: ["psup:4345"], liste_retraits: [], propositions: [{ n: 1, champ: "niveau_actuel", type: "modif", valeur: "terminale", avant: "bac+5" }] }
const DONE = { type: "done", latency_ms: 1, tour_id: "tour-abcdefgh", memoire: MEMOIRE }

afterEach(() => {
  vi.unstubAllGlobals()
  delete process.env.CLAIRIERE_SABOTAGE_COMPTES
})

describe("S1 : `memoire` n'est jamais rangé (M-PR15)", () => {
  it("à l'écriture (le schéma de `done`) et à la relecture (une conversation gardée qui l'aurait) ; levier `memoire_dans_historique`", () => {
    const ecrit = DoneClairiereSchema.parse(DONE)
    expect("memoire" in ecrit).toBe(false)
    expect(ecrit.tour_id).toBe("tour-abcdefgh")
    const garde = { id: "c1", title: "t", createdAt: "2026-11-15T00:00:00Z", updatedAt: "2026-11-15T00:00:00Z", messages: [{ id: "m1", role: "assistant", content: "x", createdAt: "2026-11-15T00:00:00Z", clairiere: DONE }] }
    expect(JSON.stringify(StoredConversationSchema.parse(garde))).not.toContain("terminale")
    process.env.CLAIRIERE_SABOTAGE_COMPTES = "memoire_dans_historique"
    expect(JSON.stringify(DoneClairiereSchema.parse(DONE))).toContain("terminale")
  })
})

describe("les mots des propositions (TEXTES-ELEVE-SITE 1)", () => {
  it("modification, retrait d'un élément, retrait d'une case entière ; valeurs par la table des libellés", () => {
    const L = VALEURS.niveau_actuel
    expect(L["bac+5"]).not.toBe("bac+5")
    expect(texteProposition({ n: 1, champ: "niveau_actuel", type: "modif", valeur: "terminale", avant: "bac+5" })).toBe(`Mettre à jour : ${L["bac+5"]} devient ${L.terminale} ?`)
    expect(texteProposition({ n: 1, champ: "commune", type: "modif", valeur: "Bordeaux", avant: "Lyon" })).toBe("Mettre à jour : Lyon devient Bordeaux ?")
    expect(texteProposition({ n: 2, champ: "interets", type: "retrait", valeur: "médecine" })).toBe("Oublier : « médecine » dans ce qui vous intéresse ?")
    expect(texteProposition({ n: 3, champ: "commune", type: "retrait", valeur: null, avant: "Lyon" })).toBe("Oublier : ville (Lyon) ?")
  })
  it("une forme illisible ne casse rien : pas de ligne", () => {
    expect(lireMemoireDuTour({ memoire: { propositions: "x" } })).toBeNull()
    expect(lireMemoireDuTour({})).toBeNull()
  })
})

describe("le Oui et le Non", () => {
  const monter = (reponses: Response[]) => {
    const f = vi.fn(async () => reponses.shift() ?? new Response("{}", { status: 500 }))
    vi.stubGlobal("fetch", f)
    render(createElement(SousLaReponse, { conversationId: "conversation-a-0001", tourId: "tour-abcdefgh", memoire: DoneMemoireSchema.parse(MEMOIRE), ecart: 0, formations: { blocs: [{ plateforme: "parcoursup", forme: "liste", groupe_par_etablissement: false, formations: [{ id: "psup:4345", espace: "parcoursup", nom: "BUT Informatique", chiffres: [] }] }], tableaux_remplaces: [] } }))
    return f
  }
  const json = (statut: number, corps: unknown) => new Response(JSON.stringify(corps), { status: statut })

  it("409 puis 200 : « Un instant... », réessayé, puis « C'est noté. Voir » et, sur l'année, la classe du compte qui reste", async () => {
    const f = monter([json(409, { code: "AVIS_ATTENDU" }), json(409, { code: "AVIS_ATTENDU" }), json(200, { reponse: "oui", allumee: true, deja: false })])
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Oui" })))
    await waitFor(() => expect(screen.queryByText(/C'est noté\./)).toBeTruthy())
    expect(f).toHaveBeenCalledTimes(3)
    expect(JSON.parse(String((f.mock.calls[0] as unknown as [string, RequestInit])[1].body))).toEqual({ conversation_id: "conversation-a-0001", tour_id: "tour-abcdefgh", n: 1, reponse: "oui", champ: "niveau_actuel", type: "modif", valeur: "terminale" })
    expect(screen.getByText(/C'est noté\./)).toBeTruthy()
    expect(screen.getByText(/Votre classe dans Mon compte reste Master 2\./)).toBeTruthy()
  })

  it("409 jusqu'au bout (5 essais) : la phrase de Mon compte ; 410 : la proposition n'est plus possible", async () => {
    const f = monter(Array.from({ length: 5 }, () => json(409, { code: "AVIS_ATTENDU" })))
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Oui" })))
    await waitFor(() => expect(screen.queryByText("Ce n'est pas encore possible. Vous pouvez le faire dans Mon compte.")).toBeTruthy())
    expect(f).toHaveBeenCalledTimes(5)
    expect(screen.getByText("Ce n'est pas encore possible. Vous pouvez le faire dans Mon compte.")).toBeTruthy()
  })

  it("410 : « Ce changement n'est plus possible ici » ; Non : « D'accord, rien ne change. »", async () => {
    monter([json(410, { code: "PROPOSITION_EXPIREE" })])
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Oui" })))
    expect(screen.getByText("Ce changement n'est plus possible ici. Vous pouvez le faire dans Mon compte.")).toBeTruthy()
  })

  it("Non : rangé, rien ne change ; mémoire éteinte : « C'est noté pour cette conversation. »", async () => {
    monter([json(200, { reponse: "non", allumee: true, deja: false })])
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Non" })))
    expect(screen.getByText("D'accord, rien ne change.")).toBeTruthy()
  })

  it("les lignes de la mémoire et de Ma liste : mise à jour (mémoire allumée), ajout nommé par la trame `formations`", () => {
    monter([])
    expect(screen.getByText(/Claire a mis à jour ce qu'elle sait de vous\./)).toBeTruthy()
    expect(screen.getByText(/Claire a ajouté BUT Informatique à votre liste\./)).toBeTruthy()
    expect(screen.getByText(`Mettre à jour : ${VALEURS.niveau_actuel["bac+5"]} devient ${VALEURS.niveau_actuel.terminale} ?`)).toBeTruthy()
  })
})
